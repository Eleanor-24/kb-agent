import { StateGraph, START, END } from "@langchain/langgraph";
import { AgentState } from "./state.js";
import { classifyNode, retrieveNode, generateNode, chitchatNode } from "./nodes.js";

// LangGraph 编排图：
//   START → classify →(kb)→ retrieve → generate → END
//                  └→(chitchat)→ chitchat → END
//
// 这就是"手搓递归循环"的框架化表达：条件边路由替代 if 分支，
// 每个节点是纯函数（state 进、state 出），可单测可替换。
// 面试对比：手搓循环灵活但逻辑散在函数里；状态图把"流程"本身变成显式资产。
export const graph = new StateGraph(AgentState)
  .addNode("classify", classifyNode)
  .addNode("retrieve", retrieveNode)
  .addNode("generate", generateNode)
  .addNode("chitchat", chitchatNode)
  .addEdge(START, "classify")
  .addConditionalEdges("classify", (s) => s.intent, {
    kb: "retrieve",
    chitchat: "chitchat",
  })
  .addEdge("retrieve", "generate")
  .addEdge("generate", END)
  .addEdge("chitchat", END)
  .compile();
