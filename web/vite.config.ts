import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    // 开发态代理到本地 server（8787）——SSE 走 vite 代理默认不缓冲，直接可流
    proxy: {
      "/api": { target: "http://localhost:8787", changeOrigin: true },
    },
  },
});
