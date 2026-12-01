<script setup lang="ts">
import { ref, onMounted } from "vue";
import Sidebar from "./components/Sidebar.vue";
import ChatWindow from "./components/ChatWindow.vue";
import { getMetrics, type Metrics } from "./api/http";

const metrics = ref<Metrics | null>(null);
const metricsOpen = ref(false);

onMounted(async () => {
  try {
    metrics.value = await getMetrics();
  } catch {
    /* server 未启动时静默 */
  }
});
</script>

<template>
  <div class="layout">
    <Sidebar />
    <div class="main">
      <div class="topbar">
        <span>KB-Agent · 前端面试知识库</span>
        <span
          class="usage"
          style="cursor: pointer"
          @click="metricsOpen = !metricsOpen"
          v-if="metrics"
        >
          token 用量：{{ metrics.totals.promptTokens + metrics.totals.completionTokens }} ·
          文档 {{ metrics.totals.documents }} 篇 · 调用 {{ metrics.totals.calls }} 次
        </span>
        <span class="usage" v-else>server 未连接（token 用量面板待启动后刷新）</span>
      </div>

      <div v-if="metricsOpen && metrics" style="padding: 10px 20px; font-size: 12px; background: #fff; border-bottom: 1px solid var(--line); line-height: 2;">
        分阶段记账：
        <span v-for="s in metrics.byStage" :key="s.stage" style="margin-right: 14px">
          {{ s.stage }} ×{{ s._count }}（in {{ s._sum.promptTokens ?? 0 }} / out
          {{ s._sum.completionTokens ?? 0 }}）
        </span>
        <br />
        近 7 日 token：{{ metrics.daily.map(d => `${new Date(d.day).toLocaleDateString()} ${d.tokens}`).join(" ｜ ") || "暂无" }}
      </div>

      <ChatWindow />
    </div>
  </div>
</template>
