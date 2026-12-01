import "dotenv/config";
import { prisma } from "../db.js";

// 向量列由 prisma db push 按 Unsupported 声明建出；
// 这里补的是 HNSW 索引（近似最近邻，向量检索的性能保障）——幂等可重复执行
async function main() {
  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS chunk_embedding_hnsw
     ON "Chunk" USING hnsw (embedding vector_cosine_ops)`
  );
  console.log("[db] HNSW 索引就绪（幂等）");
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
