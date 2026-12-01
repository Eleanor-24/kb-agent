# AI Agent 应用开发

## Q：Function Calling 的执行链路怎么走？

按一次提问的生命周期：① 工具抽象——把高频业务问题抽象成带 JSON Schema 描述的函数，告诉模型"我是干什么的、需要哪些参数"；② 模型决策——问题连同工具定义发给模型，模型返回该调哪个工具、参数是什么（tool_calls）；③ 工具执行——解析参数、调真正的业务接口（在 BFF 侧做，前端只管发问题收结果）；④ 结果回填——工具结果包成 tool 角色的消息回填给模型再发起第二轮；⑤ 流式输出——模型认为信息够了开始流式输出最终回答。多轮递归要设深度上限防模型来回打转。

## Q：tool_calls 的分片累积是什么？

模型流式返回时，如果决定调工具，tool_calls 里的 arguments 不是一次性给全的，是一个 delta 一个 delta 传的，同一轮还可能并发多个工具调用靠 index 区分归属。BFF 里按 index 维护字符串缓冲，每来一个 delta append 到对应缓冲，直到流的 finish_reason 是 tool_calls 才对完整字符串 JSON.parse。中途绝对不能 parse——半截 JSON 直接语法错误。解析失败兜底：错误提示回给模型让它重试。

## Q：req.on('close') 和 res.on('close') 的坑？

Node 里判断"客户端是否断开"必须监听 res 而不是 req：req 的 close 在请求体读完后、请求正常结束时也会触发——等于自己写了自杀开关，流式响应到一半请求体早读完了，req 一 close 就把好端端的流误判成客户端中断，主动掐流。改用 res.on('close') 才真正代表响应连接关闭。连带的另一个问题：Nginx 默认缓冲代理响应，流被攒成一坨才放出去，前端看到的不是打字机——配 proxy_buffering off 解决。

## Q：MCP 协议是什么？解决什么问题？

Model Context Protocol，把"模型怎么发现工具、调工具"标准化的开放协议。三角色：Host（模型宿主：Cursor、Claude Desktop、你的 Agent BFF）、Client（宿主里的协议客户端）、Server（能力提供方）。解决 m×n 困境：m 个模型宿主 × n 个工具原本要 m×n 份适配代码（GPT 的 Function Calling、Claude 的 Tool Use 各写各的），统一协议后变成 m + n。手写过 Function Calling 的人理解 MCP 是降维——知道它把"工具定义、发现、调用"的格式统一了。

## Q：RAG 是什么？核心环节有哪些？

Retrieval-Augmented Generation：先检索知识库相关片段、拼进 prompt、再让模型生成回答——解决模型不懂私有知识的问题。环节：文档解析 → 切块（chunking）→ embedding 向量化入库 → 检索（向量相似度 top-k）→ 可选 rerank 重排 → 拼 prompt 生成。面试高频追问：chunk 切多大、为什么要有重叠（跨边界的语义不丢）；为什么混合检索（向量管语义、关键词管专有名词和编号，RRF 融合两路排名）；rerank 干什么（粗排保召回速度、精排保准确性）。

## Q：LangGraph 和手搓 Agent 循环怎么取舍？

手搓：while 循环里"调模型→看 tool_calls→执行工具→回填→再调"，灵活但流程逻辑散在函数体里、没有全局视图、中间状态难恢复。LangGraph：把流程变成显式的状态图——节点是纯函数（state 进、state 出）可单测可替换，条件边做路由声明式表达，整条链路是可视化资产。会一个编排框架即可，重点是能讲"我手搓过循环、所以我懂框架解决的是流程显式化"。

## Q：AI 应用的可观测性怎么做？

三个抓手：token 记账（每次调用的输入输出 token 落库，按用户/按天聚合——token 就是钱）、链路追踪（一轮 Agent 执行的 trace：意图→检索→生成各段耗时与结果，traceId 串联）、工具命中质量（模型选工具选对没有、检索召回效果）。前端监控思路直接平移：B 端监控盯报错指纹与性能，AI 应用盯 token 成本与链路健康；监控自身的失败绝不能影响主流程。

> AI生成
