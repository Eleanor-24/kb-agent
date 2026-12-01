# KB-Agent · 前端面试知识库智能助手

> 个人实战项目：把"调工具查数据"的旧 AI 助手经验，升级为**懂私有知识 + 标准化工具 + 有编排 + 可观测**的完整 AI 应用。
> 技术栈：Vue3 + TS / Node / **LangGraph.js** / **PostgreSQL + pgvector（RAG）** / **MCP** / Redis / Docker Compose。

## 架构

```
┌───────────────────────── web (Vue3 + TS + Pinia) ─────────────────────────┐
│  SSE 流式对话（fetch + ReadableStream）│ 会话管理 │ 知识库入库 │ 用量面板   │
└──────────────────────────────────┬────────────────────────────────────────┘
                                   │ POST /api/chat (SSE)
┌────────────────────── server (Node + Express + LangGraph.js) ─────────────┐
│  意图分类 → 检索(RAG) → 生成    ← 状态图编排（条件边路由）                 │
│  RAG：Markdown 切块 → embedding → pgvector 向量检索 + 关键词 → RRF 融合    │
│  可观测：token 记账 + traceId 链路追踪（UsageLog）                          │
│  限流：Redis 每用户 QPS │ 鉴权 │ Prisma（业务表）+ $queryRaw（向量）       │
└──────────┬──────────────────┬───────────────────────────────────────────┘
           │                  │
   ┌───────┴───────┐   ┌──────┴─────────────┐
   │ PostgreSQL    │   │ mcp-server (MCP)    │
   │ + pgvector    │   │ search_knowledge_  │
   │               │   │ base / kb_stats    │
   │ Document/     │   │ stdio 传输——Cursor │
   │ Chunk/会话/用量│   │ 可直接调用         │
   └───────────────┘   └────────────────────┘
```

## 目录

```
kb-agent/
├── docs/seed/          # 知识库种子语料（前端面试题 6 大主题，跑 seed 灌库）
├── server/             # BFF + RAG + LangGraph + 可观测（详见各文件中文注释）
│   ├── prisma/         # schema：Document/Chunk(向量)/Conversation/Message/UsageLog
│   └── src/rag/        # chunker 切块 / retriever 混合检索(RRF)
│       /agent/         # LangGraph 状态图：意图→检索→生成/闲聊
│       /routes/        # chat(SSE) / documents / metrics
├── mcp-server/         # MCP Server（stdio，Cursor 可直接调用两个工具）
└── web/                # Vue3 前端：SSE 流式渲染 + 引用角标 + 用量面板
```

## 快速开始（本地开发）

```powershell
# 1. 起基础设施（PG+pgvector、Redis）
docker compose up -d

# 2. server
cd server
Copy-Item ..\.env.example .env        # 填 LLM_API_KEY / CHAT_MODEL / EMBEDDING_MODEL
npm install
npm run db:setup                     # prisma db push + HNSW 向量索引
npm run seed                         # 灌入 docs/seed 的面试题语料（可重复执行，幂等）
npm run dev                          # http://localhost:8787

# 3. web（另开终端）
cd web
npm install
npm run dev                          # http://localhost:5173

# 4. mcp-server（让 Cursor 直接查你的知识库）
cd mcp-server
npm install && npm run build
```

### Cursor 接入 MCP

Cursor 设置 → MCP → 添加：

```json
{
  "mcpServers": {
    "kb-agent": {
      "command": "node",
      "args": ["<项目路径>/mcp-server/dist/index.js"],
      "env": {
        "DATABASE_URL": "postgresql://<user>:<password>@localhost:5432/kb_agent",
        "LLM_BASE_URL": "同 server/.env",
        "LLM_API_KEY": "同 server/.env",
        "EMBEDDING_MODEL": "同 server/.env"
      }
    }
  }
}
```

接入后在 Cursor 里就能问："用 search_knowledge_base 查一下 SSE 和 WebSocket 怎么选"。

### 全家桶一键部署（W10 里程碑）

```powershell
docker compose --profile full up --build   # db + redis + server + web(nginx)
```

注意 web 容器的 nginx.conf 里 `proxy_buffering off`——SSE 反代不关缓冲，前端看到的就不是打字机。

## 与 12 周学习计划的对照

| 周次 | 计划主题 | 本仓库状态 |
|---|---|---|
| W1-W2 | RAG 最小闭环 | ✅ 已实现（切块/向量化/检索）——**跑通后动手实验**：CHUNK_SIZE 改 300/900 对比召回 |
| W3 | RAG 进对话 | ✅ 已实现（引用角标 + 检索拼 prompt） |
| W4 | 检索质量 | 🔜 留给你：关键词路换 tsvector+pg_jieba、接 rerank API、自建 QA 对评估（见 retriever.ts 注释里的升级点） |
| W5-W6 | MCP | ✅ 已实现（server + Cursor 接入） |
| W7-W8 | LangGraph + 记忆 | ✅ 图已实现；🔜 长会话摘要压缩（chat.ts 只带 3 轮进上下文，就是留的升级位） |
| W9 | 鉴权 | 🔜 留给你：JWT 登录 + 路由守卫（当前限流已有） |
| W10 | Docker | ✅ compose 一键起 |
| W11 | 可观测 | ✅ token 记账 + trace + 面板；🔜 看板可加趋势图 |
| W12 | 收尾 | 🔜 README 演示 GIF、简历改写、谈资卡 |

> 诚实说明：✅ 部分是"可运行的骨架 + 中文注释的原理讲解"，`npm install` 后首次跑通、以及 W7 起 LangGraph 流式事件的字段核对，本身就是计划内的学习过程（坑列表 = 面试素材）。🔜 是刻意留给你的升级位——做出来才是你的谈资。

## 各模块面试考点速查

- **RAG**：为什么切块要有 overlap；为什么混合检索 + RRF；rerank 粗排精排分工
- **MCP**：Host/Client/Server 三角色；m×n → m+n；你手写过 FC 所以懂 MCP 统一了什么
- **LangGraph**：手搓循环 vs 状态图的取舍；节点是纯函数可单测；条件边 = 显式路由
- **SSE**：为什么不用 WebSocket；半截 token / 粘包 / 未闭合 Markdown 三个坑；停止生成
- **可观测**：token 记账、traceId 链路、监控失败不影响主流程（前端监控思路平移）
- **工程**：pgvector 用 $queryRaw（Prisma 不支持 vector 类型）、HNSW 索引、限流 fail-open、nginx SSE 不缓冲

> AI生成
