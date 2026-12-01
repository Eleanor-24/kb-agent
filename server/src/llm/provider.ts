import { ChatOpenAI } from "@langchain/openai";
import { OpenAIEmbeddings } from "@langchain/openai";
import { env } from "../env.js";

// 统一从 env 构造模型实例：
// - ChatOpenAI 兼容所有 OpenAI 协议端点（火山方舟/智谱/OpenAI 等）
// - withConfig({ runName }) 给每次调用起名——SSE 路由靠 runName 区分流出来的 token 属于哪个环节
// 意图分类,实际调用在 nodes.ts:17-26：intentModel.withStructuredOutput
export const intentModel = new ChatOpenAI({
  model: env.CHAT_MODEL,
  apiKey: env.LLM_API_KEY,
  configuration: { baseURL: env.LLM_BASE_URL },
  temperature: 0, // 分类任务要确定性输出，同一个问题不能被随机判成不同意图，否则路由不稳定
}).withConfig({ runName: "IntentLLM" });

// 回答模型：流式输出 + 上报 usage（最后一个 chunk 会带 usage_metadata）
// 流式生成回答
export const answerModel = new ChatOpenAI({
  model: env.CHAT_MODEL,
  apiKey: env.LLM_API_KEY,
  configuration: { baseURL: env.LLM_BASE_URL },
  temperature: 0.3, // 比分类稍高，保留一点点表达灵活性（面试口语化风格），但又不高到胡编乱造。RAG 场景下不能给模型太大自由度，否则它会脱离检索到的资料。
  streamUsage: true, // 让流式响应在最后一个 chunk 里携带 usage_metadata（含 input_tokens / output_tokens）。generateNode 在消费流时读到它，写入 UsageLog 做真实 token 计费
}).withConfig({ runName: "AnswerLLM" });

// 文本向量化
export const embeddings = new OpenAIEmbeddings({
  model: env.EMBEDDING_MODEL,
  apiKey: env.EMBEDDING_API_KEY ?? env.LLM_API_KEY,
  configuration: { baseURL: env.EMBEDDING_BASE_URL ?? env.LLM_BASE_URL },
  stripNewLines: false, // 不剥离文本中的换行符。chunk 内容有 【章节名】\n正文 的结构，保留换行让 embedding 看到完整的格式信息；也保证灌库和查询时的文本处理一致
});
