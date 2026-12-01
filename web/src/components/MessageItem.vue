<script setup lang="ts">
import { computed } from "vue";
import { marked } from "marked";
import DOMPurify from "dompurify";
import type { Message } from "../api/http";

const props = defineProps<{ message: Message }>();

// 流式 Markdown 渲染：
// 1. XSS 防护：模型输出是不可信输入，marked 解析后必须过 DOMPurify 白名单
// 2. 未闭合块容错：流式到一半时 `**` 可能只有半截——先交给 marked，
//    它对未闭合语法有天然容错（半截加粗渲染到当前为止），下一片到了重新全量 parse 修正
const html = computed(() => {
  if (props.message.role !== "assistant") return "";
  return DOMPurify.sanitize(marked.parse(props.message.content || "", { async: false }) as string);
});
</script>

<template>
  <div class="msg" :class="message.role">
    <div class="who">{{ message.role === "user" ? "我" : "KB-Agent" }}</div>
    <div class="bubble">
      <template v-if="message.role === 'user'">{{ message.content }}</template>
      <template v-else>
        <div v-html="html"></div>
        <span v-if="message.streaming" class="cursor"></span>
      </template>

      <div v-if="message.citations?.length" class="citations">
        <span
          v-for="c in message.citations"
          :key="c.index"
          class="cite-chip"
          :title="c.snippet"
        >
          [{{ c.index }}] {{ c.title }}<span class="score">{{ (c.score * 100).toFixed(0) }}%</span>
        </span>
      </div>
    </div>
  </div>
</template>
