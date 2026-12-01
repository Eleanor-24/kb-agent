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
  // 把用户问题转成 1024 维向量
  const qv = await embeddings.embedQuery(query);
  const vec = `[${qv.join(",")}]`; // 拼成 pgvector 字面量：[0.1,0.2,...],通过 ${vec}::vector 在 SQL 里强制转成 vector 类型
  // <=> 是 pgvector 的 cosine distance 运算符，越小越相似；所以 1 - 距离 得到「越大越相似」的 score
  // 为什么用 $queryRaw：Prisma 不认识 pgvector 类型，schema.prisma 里 embedding 声明为 Unsupported("vector(1024)")，CRUD API 读写不了这一列。模板字符串形式的 $queryRaw 是参数化查询（Prisma 自动转义），不存在 SQL 注入风险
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
    .replace(/[，。？！？！,.?]/g, " ") // 把中英文标点替换为空格
    .split(/\s+/) // 按空白切分
    .filter((w) => w.length > 1) // 丢掉长度 ≤ 1 的词 
    .slice(0, 6); // 最多取 6 个
  if (terms.length === 0) return [];

  const where = terms
    // // Prisma.sql 是一个带标签的模板字符串，它不是立即执行 SQL，而是生成一个「SQL 片段」对象
    .map((t) => Prisma.sql`c.content ILIKE ${"%" + t + "%"}`) // 比如[c.content ILIKE '%req.on%', c.content ILIKE '%close%', c.content ILIKE '%事件%']
    .reduce((a, b) => Prisma.sql`${a} OR ${b}`); // 比如 c.content ILIKE '%req.on%' OR c.content ILIKE '%close%' OR c.content ILIKE '%事件%'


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
  const rank = (rows: Row[]) => {
    rows.forEach((r, i) => {
      // fused 是一个以 chunk id 为键的 Map，天然去重：同一个切片被两路都命中时，分数累加
      const cur = fused.get(r.id) ?? { row: r, score: 0 };
      // 1 / (60 + i + 1) 即经典 RRF 公式, k = 60（经验常数，抑制头部名次的过度优势）
      cur.score += 1 / (60 + i + 1); // RRF
      fused.set(r.id, cur);
    });
  };
  rank(vecRows);
  rank(kwRows);

  return [...fused.values()]
    .sort((a, b) => b.score - a.score) // 按融合分降序
    .slice(0, topK) // 截 topK
    .map(({ row, score }) => ({ ...row, score: Number(score.toFixed(4)) })); // score 保留 4 位小数
}
