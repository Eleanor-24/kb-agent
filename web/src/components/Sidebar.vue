<script setup lang="ts">
import { ref, onMounted } from "vue";
import { useChatStore } from "../stores/chat";
import { api, type DocItem } from "../api/http";

const chat = useChatStore();
const tab = ref<"chat" | "docs">("chat");
const docs = ref<DocItem[]>([]);
const docTitle = ref("");
const docContent = ref("");
const docBusy = ref(false);

onMounted(() => {
  chat.loadConversations().catch(() => void 0);
});

async function loadDocs() {
  try {
    docs.value = await api<DocItem[]>("/api/documents");
  } catch {
    /* server 未启动 */
  }
}

function switchTab(t: "chat" | "docs") {
  tab.value = t;
  if (t === "docs") loadDocs();
}

async function submitDoc() {
  if (!docTitle.value.trim() || !docContent.value.trim() || docBusy.value) return;
  docBusy.value = true;
  try {
    await api("/api/documents", {
      method: "POST",
      body: JSON.stringify({ title: docTitle.value, content: docContent.value }),
    });
    docTitle.value = "";
    docContent.value = "";
    await loadDocs();
  } finally {
    docBusy.value = false;
  }
}

async function removeDoc(id: string) {
  await api(`/api/documents/${id}`, { method: "DELETE" });
  await loadDocs();
}

async function removeConv(id: string) {
  await api(`/api/chat/conversations/${id}`, { method: "DELETE" });
  if (chat.activeId === id) chat.newConversation();
  await chat.loadConversations();
}
</script>

<template>
  <aside class="sidebar">
    <div class="sidebar-head">
      KB-Agent
      <small>前端面试知识库 · RAG + LangGraph + MCP</small>
    </div>

    <div class="sidebar-tabs">
      <div class="tab" :class="{ active: tab === 'chat' }" @click="switchTab('chat')">会话</div>
      <div class="tab" :class="{ active: tab === 'docs' }" @click="switchTab('docs')">知识库</div>
    </div>

    <div class="sidebar-body" v-if="tab === 'chat'">
      <button class="btn-new" @click="chat.newConversation()">＋ 新会话</button>
      <div
        v-for="c in chat.conversations"
        :key="c.id"
        class="list-item"
        :class="{ active: chat.activeId === c.id }"
        @click="chat.openConversation(c.id)"
      >
        <span style="flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">{{ c.title }}</span>
        <span class="meta">{{ c._count?.messages ?? 0 }}</span>
        <span class="del" @click.stop="removeConv(c.id)">✕</span>
      </div>
    </div>

    <div class="sidebar-body" v-else>
      <div class="doc-form">
        <input v-model="docTitle" placeholder="文档标题，如：浏览器与网络" />
        <textarea v-model="docContent" placeholder="粘贴 Markdown 内容（## 标题分节，一题一节检索效果最好）"></textarea>
        <button class="btn-mini" :disabled="docBusy" @click="submitDoc">
          {{ docBusy ? "向量化入库中…" : "入库（切块 + 向量化）" }}
        </button>
      </div>
      <div style="padding: 6px 4px; font-size: 12px; color: var(--muted)">已入库文档（{{ docs.length }}）</div>
      <div v-for="d in docs" :key="d.id" class="list-item">
        <span style="flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">{{ d.title }}</span>
        <span class="meta">{{ d._count?.chunks ?? 0 }} 块</span>
        <span class="del" @click="removeDoc(d.id)">✕</span>
      </div>
    </div>
  </aside>
</template>
