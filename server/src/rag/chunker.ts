// Markdown 切块器（RAG 第一步）
//
// 策略：按 ## 标题切节 → 节内按长度滑窗，带 overlap（重叠）——
// 重叠是为了"跨边界的语义"不丢：一句话刚好被切断时，两块各保留半句，
// 向量各自都能召回到它（面试考点：chunk 切多大、为什么要重叠）。

export interface TextChunk {
  index: number;
  content: string;
  section: string;
}
// // 每块最大字符数
const CHUNK_SIZE = 600; // 字符数，W4 可实验 300/600/900 对比召回
// // 相邻块重叠字符数
const OVERLAP = 100; //  防止句子/语义恰好跨越切分点而丢失

export function chunkMarkdown(md: string): TextChunk[] {
  const chunks: TextChunk[] = [];

  // 1. 按 ## 二级标题切节（面试题库天然一题一节）
  const sections = md.split(/^##\s+/m).filter(Boolean); // 只匹配行首的二级标题，过滤掉空串
  let index = 0;

  for (const raw of sections) {
    const nl = raw.indexOf("\n");
    const section = (nl > 0 ? raw.slice(0, nl) : raw.slice(0, 40)).trim(); // 标题
    const body = nl > 0 ? raw.slice(nl + 1) : ""; // 正文
    const text = body.trim();
    if (!text) continue;

    // 2. 节太短直接整块；太长则滑窗切
    if (text.length <= CHUNK_SIZE) {
      chunks.push({ index: index++, content: `【${section}】\n${text}` });
    } else {
      for (let start = 0; start < text.length; start += CHUNK_SIZE - OVERLAP) {
        const piece = text.slice(start, start + CHUNK_SIZE);
        if (piece.trim()) {
          chunks.push({ index: index++, content: `【${section}】\n${piece}` });
        }
        if (start + CHUNK_SIZE >= text.length) break;
      }
    }
  }
  return chunks;
}
