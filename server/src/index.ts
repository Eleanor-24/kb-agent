import "dotenv/config";
import express from "express";
import cors from "cors";
import { env } from "./env.js";
import { chatRouter } from "./routes/chat.js";
import { documentsRouter } from "./routes/documents.js";
import { metricsRouter } from "./routes/metrics.js";
import { rateLimit } from "./middleware/rate-limit.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.get("/health", (_req, res) => res.json({ ok: true, name: "kb-agent-server" }));
app.use("/api/chat", rateLimit, chatRouter); // 问答走限流（贵链路先保护）
app.use("/api/documents", documentsRouter);
app.use("/api/metrics", metricsRouter);

app.listen(env.PORT, () => {
  console.log(`[server] http://localhost:${env.PORT}  （知识库问答 /api/chat）`);
});
