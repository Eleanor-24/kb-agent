import "dotenv/config";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { prisma } from "../db.js";
import { chunkMarkdown } from "../rag/chunker.js";
import { embeddings } from "../llm/provider.js";
import { env } from "../env.js";

// 知识库灌库脚本：扫描 docs/seed/*.md → 切块 → 向量化 → 落库
// 幂等：同名文档先删旧块再重灌（重复执行安全）

const SEED_DIR = env.SEED_DIR ?? join(process.cwd(), "..", "docs", "seed");

async function main() {
  const files = (await readdir(SEED_DIR)).filter((f) => f.endsWith(".md"));
  console.log(`[seed] 发现 ${files.length} 个文档：${files.join(", ")}`);

  let totalChunks = 0;
  for (const file of files) {
    const content = await readFile(join(SEED_DIR, file), "utf-8");
    const title = content.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? file.replace(/\.md$/, "");
    const chunks = chunkMarkdown(content);
    if (!chunks.length) continue;

    // 幂等：删旧文档（级联删块）再重建
    const existed = await prisma.document.findFirst({ where: { title } });
    if (existed) await prisma.document.delete({ where: { id: existed.id } });

    const doc = await prisma.document.create({ data: { title, content, source: file } });

    // 批量向量化（embedDocuments 内部分批）
    const vectors = await embeddings.embedDocuments(chunks.map((c) => c.content));

    for (let i = 0; i < chunks.length; i++) {
      const vec = `[${vectors[i].join(",")}]`;
      await prisma.$executeRaw`
        INSERT INTO "Chunk" (id, "documentId", "chunkIndex", content, embedding)
        VALUES (${randomUUID()}::uuid, ${doc.id}::uuid, ${chunks[i].index}, ${chunks[i].content}, ${vec}::vector)`;
    }
    totalChunks += chunks.length;
    console.log(`[seed] 《${title}》 ${chunks.length} 块 ✔`);
  }

  console.log(`[seed] 完成：${files.length} 个文档 / ${totalChunks} 块`);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
