import { Router } from "express";
import { randomUUID } from "node:crypto";
import { HumanMessage, AIMessage } from "@langchain/core/messages";
import { prisma } from "../db.js";
import { graph } from "../agent/graph.js";
import type { Citation } from "../agent/state.js";

export const chatRouter = Router();

// ---------- 会话管理 ----------

chatRouter.get("/conversations", async (_req, res) => {
  const list = await prisma.conversation.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { _count: { select: { messages: true } } },
  });
  res.json(list);
});

chatRouter.get("/conversations/:id/messages", async (req, res) => {
  const messages = await prisma.message.findMany({
    where: { conversationId: req.params.id },
    orderBy: { createdAt: "asc" },
  });
  res.json(messages);
});

chatRouter.delete("/conversations/:id", async (req, res) => {
  await prisma.conversation.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

// ---------- SSE 流式问答（核心链路） ----------

interface ChatBody {
  question?: string;
  conversationId?: string;
}

chatRouter.post<Record<string, string | undefined>, unknown, ChatBody>("/", async (req, res) => {
  const question = (req.body?.question ?? "").trim();
  if (!question) return res.status(400).json({ error: "question 必填" });

  // 会话：新建或续用
  let conversationId = req.body.conversationId;
  if (!conversationId) {
    const conv = await prisma.conversation.create({
      data: { title: question.slice(0, 20) },
    });
    conversationId = conv.id;
  }
  const history = await loadHistory(conversationId);

  // SSE 响应头：X-Accel-Buffering: no 是给 Nginx 的免缓冲声明
  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });

  // 判断"客户端是否断开"必须监听 res 而不是 req：
  // req 的 close 在请求体读完、请求正常结束时也会触发——会把好端端的流误判成中断
  // （这是真实踩过的坑：流式回答打到一半自己掐自己）
  let closed = false;
  res.on("close", () => {
    closed = true;
  });

  const send = (payload: Record<string, unknown>) => {
    if (!closed) res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };
  send({ type: "start", conversationId });

  const traceId = randomUUID();
  let answer = "";
  let citations: Citation[] = [];

  try {
    const events = await graph.streamEvents(
      {
        question,
        history,
        traceId,
        intent: "kb",
        context: [],
        citations: [],
        answer: "",
      },
      { version: "v2", recursionLimit: 10 } // 等价于手搓时的"递归深度上限"
    );

    for await (const evt of events) {
      if (closed) break;

      // 1) token 流：只放行"回答"环节的模型输出（意图分类的输出不透出）
      if (evt.event === "on_llm_stream" && evt.name === "AnswerLLM") {
        const token = (evt.data as { chunk?: { content?: unknown } })?.chunk?.content;
        if (typeof token === "string" && token) {
          answer += token;
          send({ type: "token", text: token });
        }
      }

      // 2) 图执行完毕：拿最终状态（引用、意图）
      if (evt.event === "on_chain_end") {
        const output = (evt.data as { output?: Record<string, unknown> } | undefined)?.output;
        if (output && Array.isArray(output.citations)) {
          citations = output.citations as Citation[];
        }
      }
    }

    send({ type: "citations", citations });
    send({ type: "done", conversationId, traceId });
  } catch (e) {
    send({ type: "error", message: (e as Error).message ?? "服务异常" });
  } finally {
    // 落库：对话历史持久化（W8 记忆主线）
    try {
      if (answer) {
        await prisma.message.createMany({
          data: [
            { conversationId: conversationId!, role: "user", content: question },
            {
              conversationId: conversationId!,
              role: "assistant",
              content: answer,
              citations: citations.length ? { items: citations } : undefined,
            },
          ],
        });
      }
    } catch (e) {
      console.warn("[chat] 消息落库失败:", (e as Error).message);
    }
    if (!closed) res.end();
  }
});

async function loadHistory(conversationId: string) {
  const msgs = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "desc" },
    take: 6, // 只带最近 3 轮进上下文（W8：长会话做摘要压缩，这是你要升级的点）
  });
  return msgs
    .reverse()
    .map((m) => (m.role === "user" ? new HumanMessage(m.content) : new AIMessage(m.content)));
}
