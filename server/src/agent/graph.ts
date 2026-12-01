/** 编排层 */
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
export const graph = new StateGraph(AgentState) // 建一条空流水线
  .addNode("classify", classifyNode) // 添加节点
  .addNode("retrieve", retrieveNode) // 添加节点
  .addNode("generate", generateNode) // 添加节点
  .addNode("chitchat", chitchatNode) // 添加节点
  .addEdge(START, "classify") // 	用传送带把工位连起来，规定先后顺序，先做意图分类，再决定后面怎么走
  // 根据 state.intent 的值决定走哪条路
  .addConditionalEdges("classify", (s) => s.intent, {
    kb: "retrieve",
    chitchat: "chitchat",
  })
  .addEdge("retrieve", "generate") // 检索完之后总是去生成（generate）
  .addEdge("generate", END) // generate 做完到 END
  .addEdge("chitchat", END) // chitchat 做完也到 END
  .compile(); // 把上面画好的"图纸"编译成一个可执行的对象，赋值给 graph 导出。之后 chat.ts 就能调用 graph.streamEvents(...) 来执行它
