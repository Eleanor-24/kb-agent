import { defineStore } from "pinia";
import { chatSSE } from "../api/sse";
import type { Citation, ConversationItem, Message } from "../api/http";
import { listConversations, listMessages } from "../api/http";

interface ChatState {
  conversations: ConversationItem[];
  activeId: string | null;
  messages: Message[];
  streaming: boolean;
  controller: AbortController | null;
}

export const useChatStore = defineStore("chat", {
  state: (): ChatState => ({
    conversations: [],
    activeId: null,
    messages: [],
    streaming: false,
    controller: null,
  }),

  actions: {
    async loadConversations() {
      this.conversations = await listConversations();
    },

    newConversation() {
      this.activeId = null;
      this.messages = [];
    },

    async openConversation(id: string) {
      this.activeId = id;
      const rows = await listMessages(id);
      this.messages = rows.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        citations: (m.citations as { items?: Citation[] } | null)?.items,
      }));
    },

    // 提问：SSE 事件驱动一条 assistant 消息的"打字机"生长
    async ask(question: string) {
      this.messages.push({ id: `u-${Date.now()}`, role: "user", content: question });
      const assistantId = `a-${Date.now()}`;
      this.messages.push({ id: assistantId, role: "assistant", content: "", streaming: true });

      const patch = (fn: (m: Message) => void) => {
        const m = this.messages.find((x) => x.id === assistantId);
        if (m) fn(m);
      };

      this.streaming = true;
      this.controller = new AbortController();

      await chatSSE(
        { question, conversationId: this.activeId ?? undefined },
        {
          onEvent: (e) => {
            const evt = e as { type?: string; text?: string; conversationId?: string; citations?: Citation[]; message?: string };
            switch (evt.type) {
              case "start":
                this.activeId = evt.conversationId ?? this.activeId;
                this.loadConversations().catch(() => void 0);
                break;
              case "token":
                patch((m) => {
                  m.content += evt.text ?? "";
                });
                break;
              case "citations":
                patch((m) => {
                  m.citations = evt.citations ?? [];
                });
                break;
              case "done":
                patch((m) => {
                  m.streaming = false;
                });
                this.streaming = false;
                this.controller = null;
                break;
              case "error":
                patch((m) => {
                  m.streaming = false;
                  m.error = true;
                  if (!m.content) m.content = `⚠ ${evt.message ?? "生成失败"}`;
                });
                this.streaming = false;
                break;
            }
          },
          onError: (err) => {
            patch((m) => {
              m.streaming = false;
              m.error = true;
              if (!m.content) m.content = `⚠ ${err.message}`;
            });
            this.streaming = false;
          },
        },
        this.controller.signal
      );
      this.streaming = false;
      this.controller = null;
    },

    stop() {
      this.controller?.abort();
      this.controller = null;
      this.streaming = false;
      const m = this.messages.find((x) => x.streaming);
      if (m) m.streaming = false;
    },
  },
});
