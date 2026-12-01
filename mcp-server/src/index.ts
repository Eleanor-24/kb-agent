import "dotenv/config";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import OpenAI from "openai";
import pg from "pg";
import { z } from "zod";

// MCP Server：把知识库检索能力封装成标准 MCP 工具
// 三角色对照（面试考点）：
//   Host   = 模型宿主（Cursor / Claude Desktop / 你的 Agent BFF）
//   Client = 宿主里的 MCP 客户端，负责协议通信
//   Server = 本文件——把"能力"标准化暴露给任何宿主
//
// MCP 解决的问题：m 个模型宿主 × n 个工具 = m×n 份适配代码；统一协议后 = m + n。
// （你手写过 Function Calling，就知道每个宿主的工具定义格式原本是各写各的）

const DB_URL = process.env.DATABASE_URL;
const BASE_URL = process.env.EMBEDDING_BASE_URL ?? process.env.LLM_BASE_URL;
const API_KEY = process.env.EMBEDDING_API_KEY ?? process.env.LLM_API_KEY ?? "";
const EMBED_MODEL = process.env.EMBEDDING_MODEL;

if (!DB_URL || !BASE_URL || !EMBED_MODEL) {
  console.error("[mcp] 缺少 DATABASE_URL / EMBEDDING_MODEL / LLM_BASE_URL 等环境变量");
  process.exit(1);
}

const openai = new OpenAI({ baseURL: BASE_URL, apiKey: API_KEY });
const pool = new pg.Pool({ connectionString: DB_URL });

const server = new McpServer({ name: "kb-agent", version: "0.1.0" });

// 工具 1：向量检索知识库
server.tool(
  "search_knowledge_base",
  "在前端面试知识库中做语义检索，返回最相关的知识片段（含出处标题与相似度）。适合查询前端技术问题、面试题答案。",
  {
    query: z.string().describe("检索问题，如：vue2 vue3 响应式原理区别"),
    topK: z.number().int().min(1).max(10).default(4).describe("返回条数"),
  },
  async ({ query, topK }) => {
    const emb = await openai.embeddings.create({ model: EMBED_MODEL, input: query });
    const vec = `[${emb.data[0].embedding.join(",")}]`;
    const { rows } = await pool.query(
      `SELECT c.content, d.title, 1 - (c.embedding <=> $1::vector) AS score
       FROM "Chunk" c JOIN "Document" d ON d.id = c."documentId"
       ORDER BY c.embedding <=> $1::vector LIMIT $2`,
      [vec, topK]
    );
    const text =
      rows.length === 0
        ? "知识库为空，请先在 kb-agent 项目里运行 npm run seed 灌库。"
        : rows
            .map((r, i) => `[${i + 1}] 《${r.title}》 相似度 ${Number(r.score).toFixed(3)}\n${r.content}`)
            .join("\n\n");
    return { content: [{ type: "text", text }] };
  }
);

// 工具 2：知识库统计
server.tool("kb_stats", "前端面试知识库统计：文档数、知识块数、最近调用", {}, async () => {
  const { rows } = await pool.query(
    `SELECT (SELECT COUNT(*) FROM "Document") AS documents,
            (SELECT COUNT(*) FROM "Chunk")    AS chunks,
            (SELECT COUNT(*) FROM "UsageLog") AS model_calls`
  );
  const r = rows[0] ?? {};
  return {
    content: [
      { type: "text", text: `文档 ${r.documents ?? 0} 篇 · 知识块 ${r.chunks ?? 0} 块 · 模型调用 ${r.model_calls ?? 0} 次` },
    ],
  };
});

// stdio 传输：宿主（Cursor）直接以子进程方式拉起本 Server
await server.connect(new StdioServerTransport());
console.error("[mcp] kb-agent MCP server 就绪（stdio）"); // stderr：stdout 通道被协议占用
