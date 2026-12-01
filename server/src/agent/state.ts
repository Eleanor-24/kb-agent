/** 数据层 */
import { Annotation } from "@langchain/langgraph";
import type { BaseMessage } from "@langchain/core/messages";
import type { RetrievedChunk } from "../rag/retriever.js";

export interface Citation {
  index: number;
  documentId: string;
  title: string;
  score: number;
  snippet: string;
}

// LangGraph 状态定义：整个图共享的数据结构（Annotation.Root）
// 面试考点：为什么用状态图而不是 while 循环——路径显式可见、节点可单独测试与恢复、条件路由声明式表达
export const AgentState = Annotation.Root({
  question: Annotation<string>({ reducer: (_p, n) => n, default: () => "" }),
  history: Annotation<BaseMessage[]>({ reducer: (_p, n) => n, default: () => [] }),
  traceId: Annotation<string>({ reducer: (_p, n) => n, default: () => "" }),
  intent: Annotation<"kb" | "chitchat">({ reducer: (_p, n) => n, default: () => "kb" }),
  context: Annotation<RetrievedChunk[]>({ reducer: (_p, n) => n, default: () => [] }),
  citations: Annotation<Citation[]>({ reducer: (_p, n) => n, default: () => [] }),
  answer: Annotation<string>({ reducer: (_p, n) => n, default: () => "" }),
});

export type AgentStateType = typeof AgentState.State;
