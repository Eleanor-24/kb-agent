import { Router } from "express";
import { prisma } from "../db.js";

export const metricsRouter = Router();

// AI 可观测指标（W11）：成本、链路、覆盖面
// 前端监控思路的平移——B 端监控盯报错指纹与性能，AI 应用盯 token 成本与工具链路
metricsRouter.get("/", async (_req, res) => {
  const [byStage, totals, counts, daily] = await Promise.all([
    prisma.usageLog.groupBy({
      by: ["stage"],
      _sum: { promptTokens: true, completionTokens: true, latencyMs: true },
      _count: true,
    }),
    prisma.usageLog.aggregate({
      _sum: { promptTokens: true, completionTokens: true },
      _count: true,
    }),
    Promise.all([
      prisma.document.count(),
      prisma.chunk.count(),
      prisma.conversation.count(),
      prisma.message.count(),
    ]),
    prisma.$queryRaw<Array<{ day: Date; promptTokens: number; completionTokens: number }>>`
      SELECT date_trunc('day', "createdAt") AS day,
             COALESCE(SUM("promptTokens"), 0)     AS "promptTokens",
             COALESCE(SUM("completionTokens"), 0) AS "completionTokens"
      FROM "UsageLog"
      WHERE "createdAt" > now() - interval '7 days'
      GROUP BY 1 ORDER BY 1`,
  ]);

  const [documents, chunks, conversations, messages] = counts;

  res.json({
    totals: {
      calls: totals._count,
      promptTokens: totals._sum.promptTokens ?? 0,
      completionTokens: totals._sum.completionTokens ?? 0,
      documents,
      chunks,
      conversations,
      messages,
    },
    byStage,
    daily: daily.map((d) => ({
      day: d.day,
      tokens: Number(d.promptTokens) + Number(d.completionTokens),
    })),
  });
});
