<script setup lang="ts">
import { nextTick, ref, watch } from "vue";
import { useChatStore } from "../stores/chat";
import MessageItem from "./MessageItem.vue";

const chat = useChatStore();
const input = ref("");
const chatEl = ref<HTMLElement | null>(null);

async function send() {
  const q = input.value.trim();
  if (!q || chat.streaming) return;
  input.value = "";
  await chat.ask(q);
}

// 打字机自动滚动：流式内容增长时贴底（nextTick——数据刚改 DOM 还没渲染，直接拿是旧的）
watch(
  () => chat.messages.map((m) => m.content.length).join(","),
  async () => {
    await nextTick();
    if (chatEl.value) chatEl.value.scrollTop = chatEl.value.scrollHeight;
  }
);
</script>

<template>
  <div class="chat" ref="chatEl">
    <div v-if="chat.messages.length === 0" class="empty">
      试着问我 ——<br />
      「SSE 和 WebSocket 怎么选？」「Vue2 Vue3 响应式区别？」「token 是怎么记账的？」<br />
      <span style="font-size: 12px">检索自你的面试知识库，回答带引用角标</span>
    </div>
    <MessageItem v-for="m in chat.messages" :key="m.id" :message="m" />
  </div>

  <div class="input-bar">
    <textarea
      v-model="input"
      placeholder="输入问题，Enter 发送（Shift+Enter 换行）"
      @keydown.enter.exact.prevent="send"
    ></textarea>
    <button class="btn-stop" v-if="chat.streaming" @click="chat.stop()">停止生成</button>
    <button class="btn-send" v-else :disabled="!input.trim()" @click="send">发送</button>
  </div>
</template>
