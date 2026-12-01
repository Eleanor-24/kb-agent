import "dotenv/config";
import { writeFile } from "node:fs/promises";
import { ChatOpenAI } from "@langchain/openai";

// 批量生成语料初稿。生成完必须人工校对，不要直接 seed。
const model = new ChatOpenAI({
  model: process.env.CHAT_MODEL!,
  apiKey: process.env.LLM_API_KEY!,
  configuration: { baseURL: process.env.LLM_BASE_URL! },
  temperature: 0.7,
});

const TOPICS = [
  { file: "01-javascript-core.md", title: "JavaScript 核心", count: 50 },
  { file: "02-vue.md", title: "Vue 全家桶", count: 50 },
  { file: "03-css-html.md", title: "CSS 与 HTML", count: 50 },
  { file: "04-browser-network.md", title: "浏览器与网络", count: 50 },
  { file: "05-engineering.md", title: "工程化与性能", count: 50 },
  { file: "06-ai-agent.md", title: "AI Agent 应用开发", count: 50 },
  { file: "07-nodeJs.md", title: "NodeJs", count: 50 },
  { file: "08-typeScript.md", title: "TypeScript", count: 50 },
];

for (const t of TOPICS) {
  const prompt = `你是前端面试官。围绕「${t.title}」出 ${t.count} 道高频面试题。

严格格式：
# ${t.title}

## Q：问题？
答案（150~300 字，第一句给结论，然后展开原理和实际场景）

要求：
- 每题用 "## Q：" 开头，答案紧跟其后，不要多余的标题层级
- 答案里不要放代码块
- 覆盖初级到高级，包含真实面试会问的追问
- 只输出 Markdown 正文，不要任何解释`;
  const res = await model.invoke(prompt);
  await writeFile(`../docs/seed/${t.file}`, String(res.content), "utf-8");
  console.log(`[gen] ${t.file} 完成`);0
}