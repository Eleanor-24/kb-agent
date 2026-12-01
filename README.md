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