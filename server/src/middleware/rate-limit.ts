import type { Request, Response, NextFunction } from "express";
import Redis from "ioredis";
import { env } from "../env.js";

// 每用户/每 IP 的简单限流：Redis INCR + EXPIRE 窗口计数
// 降级原则：Redis 不可用时限流"失败放行"（fail-open）——附属设施故障不能拖死主流程
let redis: Redis | null = null;
if (env.REDIS_URL) {
  redis = new Redis(env.REDIS_URL, {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    retryStrategy: () => null,
  });
  redis.on("error", () => void 0);
  redis.connect().catch(() => void 0);
}

export async function rateLimit(req: Request, res: Response, next: NextFunction) {
  if (!redis || !redis.status || redis.status !== "ready") return next();
  try {
    const key = `rl:${req.ip ?? "unknown"}:${Math.floor(Date.now() / 60_000)}`;
    const n = await redis.incr(key);
    if (n === 1) await redis.expire(key, 60);
    if (n > env.RATE_LIMIT_PER_MIN) {
      return res.status(429).json({ error: "请求太频繁，稍后再试" });
    }
  } catch {
    // fail-open
  }
  next();
}
