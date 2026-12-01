import { prisma } from "../db.js";

// AI 可观测（W11 主线，前端监控思路的平移）：
// - usage 记账：每一次模型调用的 token 数、耗时、属于哪个 stage
// - traceId：一轮问答串起 intent → retrieve → generate 各阶段记录，就是链路追踪的最小实现
export interface UsageRecord {
  traceId: string;
  stage: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  latencyMs: number;
}

export async function logUsage(u: UsageRecord) {
  try {
    await prisma.usageLog.create({
      data: {
        traceId: u.traceId,
        stage: u.stage,
        model: u.model,
        promptTokens: u.promptTokens,
        completionTokens: u.completionTokens,
        latencyMs: u.latencyMs,
      },
    });
  } catch (e) {
    // 监控自身的失败绝不能影响主流程（和前端监控同一个原则）
    console.warn("[usage] 记账失败（不影响主流程）:", (e as Error).message);
  }
}
