import { Router } from "express";
import { randomUUID } from "node:crypto";
import { prisma } from "../db.js";
import { chunkMarkdown } from "../rag/chunker.js";
import { embeddings } from "../llm/provider.js";

export const documentsRouter = Router();

documentsRouter.get("/", async (_req, res) => {
  const docs = await prisma.document.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { chunks: true } } },
  });
  res.json(docs);
});

documentsRouter.delete("/:id", async (req, res) => {
  await prisma.document.delete({ where: { id: req.params.id } }); // 级联删 chunk
  res.json({ ok: true });
});

// 入库 = 文档 → 切块 → 向量化 → 落库（embedding 列走原生 SQL，见 schema 注释）
documentsRouter.post<"/", unknown, { title?: string; content?: string }>("/", async (req, res) => {
    const title = (req.body.title ?? "").trim();
    const content = (req.body.content ?? "").trim();
    if (!title || !content) return res.status(400).json({ error: "title/content 必填" });

    const chunks = chunkMarkdown(content);
    if (chunks.length === 0) return res.status(400).json({ error: "内容切块为空" });

    // 向量化（批量）
    const vectors = await embeddings.embedDocuments(chunks.map((c) => c.content));

    const doc = await prisma.document.create({ data: { title, content } });
    for (let i = 0; i < chunks.length; i++) {
      const vec = `[${vectors[i].join(",")}]`;
      await prisma.$executeRaw`
        INSERT INTO "Chunk" (id, "documentId", "chunkIndex", content, embedding)
        VALUES (${randomUUID()}::uuid, ${doc.id}::uuid, ${chunks[i].index}, ${chunks[i].content}, ${vec}::vector)`;
    }
    res.json({ ok: true, id: doc.id, chunks: chunks.length, dim: vectors[0].length });
  }
);

export default documentsRouter;
