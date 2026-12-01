import "dotenv/config";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { prisma } from "../db.js";
import { hybridRetrieve } from "../rag/retriever.js";

// ============ RAG 评测脚本 ============
//
// 解决的问题：没有这个脚本，"改了检索策略到底变好没有"只能靠感觉。
// 有了它，每次改动都能得到一对数字（Recall@K、MRR），这才是简历上能写的"改进"。
//
// 用法（在 server/ 目录下）：
//   npm run eval                  # 默认 K=5
//   npm run eval -- --k=10        # 换 K
//   npm run eval -- --verbose     # 每条都打印召回了哪些文档
//   npm run eval -- --set=src/scripts/eval-set.json
//
// 指标口径：
//   Recall@K = 命中条数 / 总条数   —— 期望文档有没有出现在前 K 条里
//   MRR      = 平均(1 / 首次命中的名次) —— 命中得越靠前分越高
//   检索异常（embedding 挂了等）按"未命中"计入，不中断整轮。
//
// 两条纪律（写进 docs/experiments.md 里了）：
//   1. 一次只改一个变量，否则不知道是谁起的作用。
//   2. 改语料（重新 seed / 加文档）之后历史数字不可比，必须重跑基线。

interface EvalCase {
  query: string;
  /** 期望命中的文档标题关键词（命中任意一个算对） */
  expect: string[];
}

interface Opts {
  k: number;
  verbose: boolean;
  setPath: string;
}

// 命令行参数解析

function parseArgs(argv: string[]): Opts {
  const opts: Opts = { k: 5, verbose: false, setPath: "" };
  for (const arg of argv) {
    if (arg.startsWith("--k=")) {
      // 检索前 K 条，N 必须是正数否则回退 5
      const n = Number(arg.slice(4));
      opts.k = Number.isFinite(n) && n > 0 ? Math.floor(n) : 5;
    } else if (arg === "--verbose" || arg === "-v") {
      // 每条用例都打印召回详情
      opts.verbose = true;
    } else if (arg.startsWith("--set=")) {
      // 换评测集文件
      opts.setPath = arg.slice(6);
    }
  }
  return opts;
}
// 评测集加载与校验
async function loadCases(setPath: string): Promise<EvalCase[]> {
  // 两种路径策略：自定义路径相对 process.cwd()（即 server/ 目录）；默认路径用 import.meta.url 定位——这是 ESM 特性，不依赖当前工作目录，从任何地方执行都能找到文
  const file = setPath
    ? resolve(process.cwd(), setPath)
    : fileURLToPath(new URL("./eval-set.json", import.meta.url));

  let raw: string;
  try {
    raw = await readFile(file, "utf-8");
  } catch {
    throw new Error(`读不到评测集：${file}`);
  }

  // 解析失败时把原始错误包一层，提示常见原因（JSON 尾逗号、中文引号）
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    throw new Error(`评测集不是合法 JSON（检查尾逗号/中文引号）：${(e as Error).message}`);
  }

  if (!Array.isArray(data) || data.length === 0) {
    throw new Error("评测集应是非空数组：[{ \"query\": \"...\", \"expect\": [\"...\"] }]");
  }

  return data.map((row, i) => {
    const c = row as Partial<EvalCase>;
    if (typeof c.query !== "string" || !c.query.trim()) {
      throw new Error(`评测集第 ${i + 1} 条缺少 query`);
    }
    if (!Array.isArray(c.expect) || c.expect.length === 0) {
      throw new Error(`评测集第 ${i + 1} 条缺少 expect（数组）`);
    }
    return { query: c.query.trim(), expect: c.expect.filter((x) => typeof x === "string" && x) };
  });
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  console.log("----------------------process",process.argv)
  const cases = await loadCases(opts.setPath);
  console.log("----------------------cases",cases);

  const [docCount, chunkCount] = await Promise.all([prisma.document.count(), prisma.chunk.count()]);
  if (chunkCount === 0) {
    throw new Error("Chunk 表是空的，先跑 npm run seed 灌语料，否则评测没有意义");
  }

  console.log("[eval] 语料：%d 篇文档 / %d 块", docCount, chunkCount);
  console.log("[eval] 用例：%d 条 · K=%d", cases.length, opts.k);
  console.log("[eval] 注意：每跑一轮会消耗 %d 次 embedding 调用\n", cases.length);

  let hit = 0;
  let mrr = 0;
  let errors = 0;
  const misses: Array<{ query: string; expect: string[] }> = [];

  for (const [i, c] of cases.entries()) {
    const tag = `[${String(i + 1).padStart(2, "0")}/${cases.length}]`;
    try {
      const chunks = await hybridRetrieve(c.query, opts.k);
      // 只看标题：命中"期望文档"就算对，不要求命中具体哪一块
      const rank = chunks.findIndex((ch) => c.expect.some((kw) => ch.title.includes(kw)));

      if (rank >= 0) {
        hit++;
        mrr += 1 / (rank + 1); 
        console.log(`✅ ${tag} ${c.query}`);
      } else {
        misses.push({ query: c.query, expect: c.expect });
        console.log(`❌ ${tag} ${c.query}`);
      }

      if (opts.verbose || rank < 0) {
        const got = chunks.map((x) => `${x.title}(${x.score})`).join(" | ") || "（空）";
        console.log(`        期望: ${c.expect.join(" / ")}`);
        console.log(`        实得: ${got}`);
        // 顺手暴露"命中了但不该命中"的情况：排名第一却不是期望文档
        const top = chunks[0];
        if (rank > 0 && top) {
          console.log(`        提示: 第 1 名是《${top.title}》，期望文档只排第 ${rank + 1}`);
        }
      }
    } catch (e) {
      // 单条失败不中断：多半是 embedding 接口问题，让它暴露而不是静默跳过
      errors++;
      console.log(`⚠️  ${tag} ${c.query} → 检索异常: ${(e as Error).message}`);
    }
  }

  const total = cases.length;
  const recall = (hit / total) * 100;
  const mrrAvg = mrr / total; // // 平均倒数排名，对每个查询，找到第一个相关结果出现的位置（排名 r），取倒数 1/r，然后对所有查询求平均。
  const line = "─".repeat(60);

  console.log(`\n${line}`);
  console.log(`Recall@${opts.k} = ${recall.toFixed(1)}%   (${hit}/${total})`);
  console.log(`MRR        = ${mrrAvg.toFixed(3)}`);
  if (errors > 0) console.log(`异常       = ${errors} 条（已按未命中计入）`);
  console.log(line);

  if (misses.length > 0) {
    console.log(`\n未命中的 ${misses.length} 条：`);
    misses.forEach((m, i) => console.log(`  ${i + 1}. ${m.query} → 期望《${m.expect.join(" / ")}》`));
  }

 

  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error("\n[eval] 失败：", (e as Error).message);
  await prisma.$disconnect().catch(() => void 0);
  process.exit(1);
});
