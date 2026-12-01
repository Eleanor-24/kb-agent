import { ChatOpenAI } from "@langchain/openai";
import { OpenAIEmbeddings } from "@langchain/openai";
import { env } from "../env.js";

// 统一从 env 构造模型实例：
// - ChatOpenAI 兼容所有 OpenAI 协议端点（火山方舟/智谱/OpenAI 等）
// - withConfig({ runName }) 给每次调用起名——SSE 路由靠 runName 区分流出来的 token 属于哪个环节

export const intentModel = new ChatOpenAI({
  model: env.CHAT_MODEL,
  apiKey: env.LLM_API_KEY,
  configuration: { baseURL: env.LLM_BASE_URL },
  temperature: 0,
}).withConfig({ runName: "IntentLLM" });

// 回答模型：流式输出 + 上报 usage（最后一个 chunk 会带 usage_metadata）
export const answerModel = new ChatOpenAI({
  model: env.CHAT_MODEL,
  apiKey: env.LLM_API_KEY,
  configuration: { baseURL: env.LLM_BASE_URL },
  temperature: 0.3,
  streamUsage: true,
}).withConfig({ runName: "AnswerLLM" });

export const embeddings = new OpenAIEmbeddings({
  model: env.EMBEDDING_MODEL,
  apiKey: env.EMBEDDING_API_KEY ?? env.LLM_API_KEY,
  configuration: { baseURL: env.EMBEDDING_BASE_URL ?? env.LLM_BASE_URL },
  stripNewLines: false,
});
