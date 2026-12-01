import "dotenv/config";
import { prisma } from "../db.js";
import { embeddings } from "../llm/provider.js";

// 用法：npx tsx src/scripts/probe.ts "你的问题"
// 分别打印向量路和关键词路的召回，判断是"没召回"还是"排序低"
const query = process.argv.slice(2).join(" ");
if (!query) throw new Error('用法: npx tsx src/scripts/probe.ts "问题"');

const qv = await embeddings.embedQuery(query);
const vec = `[${qv.join(",")}]`;

const vecRows = await prisma.$queryRaw<Array<{ title: string; score: number; head: string }>>`
  SELECT d.title, 1 - (c.embedding <=> ${vec}::vector) AS score, left(c.content, 40) AS head
  FROM "Chunk" c JOIN "Document" d ON d.id = c."documentId"
  ORDER BY c.embedding <=> ${vec}::vector LIMIT 10`;

const term = `%${query}%`;
const kwRows = await prisma.$queryRaw<Array<{ title: string; head: string }>>`
  SELECT d.title, left(c.content, 40) AS head
  FROM "Chunk" c JOIN "Document" d ON d.id = c."documentId"
  WHERE c.content ILIKE ${term} LIMIT 10`;

console.log("=== 向量路 top10 ===");
vecRows.forEach((r, i) => console.log(`${i + 1}. [${r.title}] ${r.score.toFixed(4)} ${r.head}`));
console.log("\n=== 关键词路 top10 ===");
kwRows.length ? kwRows.forEach((r, i) => console.log(`${i + 1}. [${r.title}] ${r.head}`)) : console.log("（零命中）");
await prisma.$disconnect();