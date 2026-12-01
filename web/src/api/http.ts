export interface Citation {
  index: number;
  documentId: string;
  title: string;
  score: number;
  snippet: string;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  streaming?: boolean;
  error?: boolean;
}

export interface ConversationItem {
  id: string;
  title: string;
  createdAt: string;
  _count?: { messages: number };
}

export interface DocItem {
  id: string;
  title: string;
  createdAt: string;
  _count?: { chunks: number };
}

export interface Metrics {
  totals: {
    calls: number;
    promptTokens: number;
    completionTokens: number;
    documents: number;
    chunks: number;
    conversations: number;
    messages: number;
  };
  byStage: Array<{ stage: string; _count: number; _sum: { promptTokens: number | null; completionTokens: number | null } }>;
  daily: Array<{ day: string; tokens: number }>;
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text().catch(() => "")}`);
  return res.json() as Promise<T>;
}

export const listConversations = () => api<ConversationItem[]>("/api/chat/conversations");
export const listMessages = (id: string) => api<Message[]>(`/api/chat/conversations/${id}/messages`);
export const deleteConversation = (id: string) =>
  api<{ ok: boolean }>(`/api/chat/conversations/${id}`, { method: "DELETE" });
export const listDocs = () => api<DocItem[]>("/api/documents");
export const addDoc = (title: string, content: string) =>
  api<{ ok: boolean; id: string; chunks: number }>("/api/documents", {
    method: "POST",
    body: JSON.stringify({ title, content }),
  });
export const deleteDoc = (id: string) =>
  api<{ ok: boolean }>(`/api/documents/${id}`, { method: "DELETE" });
export const getMetrics = () => api<Metrics>("/api/metrics");
