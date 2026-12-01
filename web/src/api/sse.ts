// SSE 流式通道：fetch + ReadableStream
//
// 不用 EventSource 的原因：EventSource 只支持 GET、不能带 JSON body 和自定义头；
// 对话要 POST question，所以手写流式解析。这里有三个真实踩过的坑（都处理了）：
//   1. 半截 token：中文 UTF-8 一字 3 字节，网络切片可能切在字中间——
//      TextDecoder 用 stream:true 模式，decoder 会把不完整字节留到下一片拼上
//   2. 事件粘包/半包：SSE 按 \n\n 分事件，但 chunk 不保证正好对齐事件边界——
//      维护缓冲区，攒够一个完整事件再解析，尾巴留给下一个 chunk
//   3. 未闭合 Markdown：流式渲染到一半的 `**` / 表格——渲染层容错（见 MessageItem）

export interface SSEHandlers {
  onEvent: (e: Record<string, unknown>) => void;
  onError?: (err: Error) => void;
}

export interface ChatRequest {
  question: string;
  conversationId?: string;
}

export async function chatSSE(body: ChatRequest, handlers: SSEHandlers, signal?: AbortSignal) {
  let res: Response;
  try {
    res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal, // AbortController：点"停止生成"从传输层直接断流
    });
  } catch (e) {
    handlers.onError?.(e as Error);
    return;
  }
  if (!res.ok || !res.body) {
    handlers.onError?.(new Error(`HTTP ${res.status}`));
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    // 按 SSE 规范：事件以空行分隔
    let sep: number;
    while ((sep = buffer.indexOf("\n\n")) >= 0) {
      const rawEvent = buffer.slice(0, sep);
      buffer = buffer.slice(sep + 2);
      const dataLine = rawEvent
        .split("\n")
        .find((l) => l.startsWith("data:"));
      if (dataLine) {
        try {
          handlers.onEvent(JSON.parse(dataLine.slice(5).trim()));
        } catch {
          // 单条事件解析失败只丢这一条，流继续（坏一个包不能断整条流）
        }
      }
    }
  }
}
