/** 执行层 */
import { logUsage } from "../observability/usage.js";
import { env } from "../env.js";
import { hybridRetrieve } from "../rag/retriever.js";
import { answerModel, intentModel } from "../llm/provider.js";
import type { AgentStateType, Citation } from "./state.js";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { z } from "zod";

// ============ 节点 1：意图分类（入口路由） ============
// 面试考点：意图分类为什么单独做节点而不是塞进 prompt——
// 分类结果驱动条件边路由，是"编排"二字的具象化。
export async function classifyNode(state: AgentStateType) {
  const t0 = Date.now();
  let intent: "kb" | "chitchat" = "kb";
  try {
    const classifier = intentModel.withStructuredOutput(
      z.object({ intent: z.enum(["kb", "chitchat"]) })
    ); // 用 withStructuredOutput + zod schema 强制模型输出 kb 或 chitchat 的枚举值。
    // 用 invoke 而不是 stream——只要最终分类结果，不需要 token（这也是为什么 chat.ts 要过滤它的输出
    const res = await classifier.invoke([
      new SystemMessage(
        "你是意图分类器。用户要查前端知识/面试题/概念解释时输出 kb；打招呼、闲聊、无信息量的问题输出 chitchat。只输出枚举值。"
      ),
      new HumanMessage(state.question),
    ]);
    intent = res.intent;
  } catch {
    intent = "kb"; // 结构化输出不可用时的兜底：默认走知识库（本项目主路径）
  }
  // 记录 stage: "intent" 的用量日志（token 数为 0，只记耗时
  await logUsage({
    traceId: state.traceId,
    stage: "intent",
    model: env.CHAT_MODEL,
    promptTokens: 0,
    completionTokens: 0,
    latencyMs: Date.now() - t0,
  });
  return { intent };
}

// ============ 节点 2：检索（RAG 上下文准备） ============
export async function retrieveNode(state: AgentStateType) {
  const t0 = Date.now();
  // hybridRetrieve 做混合检索（向量 + 关键词)
  const chunks = await hybridRetrieve(state.question, env.TOP_K); 
  const citations: Citation[] = chunks.map((c, i) => ({
    index: i + 1,
    documentId: c.documentId,
    title: c.title,
    score: c.score,
    snippet: c.content.slice(0, 120),
  }));
  await logUsage({
    traceId: state.traceId,
    stage: "retrieve",
    model: env.EMBEDDING_MODEL,
    promptTokens: 0,
    completionTokens: 0,
    latencyMs: Date.now() - t0,
  });
  // 同时返回 context 和 citations：前者喂给模型，后者给前端展示引用
  return { context: chunks, citations };
}

// ============ 节点 3A：基于知识库生成（带引用） ============
// 注意：这里逐 token 累积 answer——token 实时透出是 SSE 路由通过
// graph.streamEvents(on_llm_stream) 拿的，节点本身只管写回最终状态。
export async function generateNode(state: AgentStateType) {
  const t0 = Date.now();
  const contextBlock = state.context
    .map((c, i) => `[${i + 1}] 《${c.title}》\n${c.content}`)
    .join("\n\n");
// 把检索到的文档片段拼成 [1] 《标题》\n内容 的格式塞进 system prompt，要求模型按角标引用
  const system = `你是"前端面试知识库"助手，基于提供的资料片段回答前端技术问题。
规则：
1. 优先使用资料内容作答，资料未覆盖的部分靠你自己的知识补充，但要标注"（资料外补充）"。
2. 回答中引用了哪条资料，在对应句末标注角标，如 [1] [2]。
3. 语言风格：口语化、先结论后展开，像面试现场直接说出来的话。
4. 资料明显不足时，先说明"知识库暂未覆盖这个主题"，再给出通用答案。

资料片段：
${contextBlock || "（检索为空——知识库可能未覆盖该主题）"}`;

  const messages = [new SystemMessage(system), ...state.history, new HumanMessage(state.question)];
  const stream = await answerModel.stream(messages);

  let answer = "";
  let promptTokens = 0;
  let completionTokens = 0;
  for await (const chunk of stream) {
    if (typeof chunk.content === "string") answer += chunk.content;
    if (chunk.usage_metadata) {
      // 记录真实的 promptTokens / completionTokens（从最后一个 chunk 的 usage_metadata 取
      promptTokens = chunk.usage_metadata.input_tokens ?? 0;
      completionTokens = chunk.usage_metadata.output_tokens ?? 0;
    }
  }
  await logUsage({
    traceId: state.traceId,
    stage: "generate",
    model: env.CHAT_MODEL,
    promptTokens,
    completionTokens,
    latencyMs: Date.now() - t0,
  });
  return { answer };
}

// ============ 节点 3B：闲聊直答（不走 RAG） ============
export async function chitchatNode(state: AgentStateType) {
  const messages = [
    new SystemMessage("你是前端面试知识库的看门助手，友好简短地回应闲聊，一两句话即可。"),
    ...state.history,
    new HumanMessage(state.question),
  ];
  const stream = await answerModel.stream(messages);
  let answer = "";
  for await (const chunk of stream) {
    if (typeof chunk.content === "string") answer += chunk.content;
  }
  return { answer };
}
