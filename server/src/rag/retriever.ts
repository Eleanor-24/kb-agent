import { prisma } from "../db.js";
import { embeddings } from "../llm/provider.js";
import { Prisma } from "@prisma/client";

// 混合检索（Hybrid Search）——RAG 的检索质量核心
//
// 向量检索：语义相似（"闭包"能召回"函数引用外部变量"）
// 关键词检索：精确命中（"req.on close"、"Q12" 这类专有词，向量反而不敏感）
// 两路各自排名 → RRF 融合（Reciprocal Rank Fusion：第 r 名得 1/(60+r) 分，加和排序）
//
// W4 升级点（做出来就是新谈资）：
//   1. 关键词路换 PG 全文索引（tsvector + pg_jieba 中文分词）
//   2. 融合后接 rerank API 精排（粗排保速度、精排保准确性）

export interface RetrievedChunk {
  id: string;
  documentId: string;
  title: string;
  content: string;
  score: number;
}

type Row = { id: string; documentId: string; title: string; content: string; score: number };

// 向量检索：cosine 距离 <=>，1 - 距离 = 相似度
async function vectorSearch(query: string, topK: number): Promise<Row[]> {
  const qv = await embeddings.embedQuery(query);
  const vec = `[${qv.join(",")}]`;
  return prisma.$queryRaw<Row[]>`
    SELECT c.id, c."documentId", d.title, c.content,
           1 - (c.embedding <=> ${vec}::vector) AS score
    FROM "Chunk" c JOIN "Document" d ON d.id = c."documentId"
    ORDER BY c.embedding <=> ${vec}::vector
    LIMIT ${topK}`;
}

// 关键词检索（起步版：分词后 ILIKE 匹配；够用且不依赖中文分词扩展）
async function keywordSearch(query: string, topK: number): Promise<Row[]> {
  const terms = query
    .replace(/[，。？！？！,.?]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1)
    .slice(0, 6);
  if (terms.length === 0) return [];

  const where = terms
    .map((t) => Prisma.sql`c.content ILIKE ${"%" + t + "%"}`)
    .reduce((a, b) => Prisma.sql`${a} OR ${b}`);

  return prisma.$queryRaw<Row[]>`
    SELECT c.id, c."documentId", d.title, c.content, 0.5 AS score
    FROM "Chunk" c JOIN "Document" d ON d.id = c."documentId"
    WHERE ${where}
    LIMIT ${topK}`;
}

// RRF 融合两路结果
export async function hybridRetrieve(query: string, topK: number): Promise<RetrievedChunk[]> {
  const [vecRows, kwRows] = await Promise.all([
    vectorSearch(query, topK * 2),
    keywordSearch(query, topK * 2),
  ]);

  const fused = new Map<string, { row: RetrievedChunk; score: number }>();
  const rank = (rows: Row[], key: string) => {
    rows.forEach((r, i) => {
      const cur = fused.get(r.id) ?? { row: r, score: 0 };
      cur.score += 1 / (60 + i + 1); // RRF
      fused.set(r.id, cur);
    });
    void key;
  };
  rank(vecRows, "vec");
  rank(kwRows, "kw");

  return [...fused.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map(({ row, score }) => ({ ...row, score: Number(score.toFixed(4)) }));
}
