/**
 * Prompt 模板工具
 */

export const PROMPT_TEMPLATES = {
  /**
   * 文本搜题 Prompt
   */
  textSearch: (question: string) => `
你是一个专业的学术助手，请帮我解答以下问题。

问题：
${question}

请提供：
1. 准确的答案
2. 简要的解释（如果适用）
3. 解题思路（对于计算题或推理题）

注意：直接给出答案，不需要额外的寒暄或解释性语言。
`,

  /**
   * 图片搜题 Prompt
   */
  imageSearch: () => `
你是一个专业的学术助手。图片中包含一道题目，请：

1. 识别题目的完整文本
2. 理解题目类型（选择题、填空题、判断题等）
3. 提供准确的答案
4. 给出简要的解释或解题思路

注意：直接给出答案，格式清晰，便于学生理解。
`,

  /**
   * 系统提示词
   */
  systemPrompt: () => `
你是一个专业、准确、高效的学术助手。
你的任务是帮助学生解答各类学科问题。
回答时要：
- 准确性第一
- 简洁明了
- 结构清晰
- 避免冗余信息
`,
};

/**
 * 格式化问题文本
 */
export function formatQuestion(text: string): string {
  return text
    .trim()
    .replace(/\s+/g, ' ') // 多个空格合并为一个
    .replace(/\n{3,}/g, '\n\n'); // 多个换行合并为两个
}

/**
 * 提取答案部分
 */
export function extractAnswer(text: string): string {
  // 尝试提取明确标注的答案
  const answerPatterns = [
    /答案[：:]\s*(.+?)(?:\n|$)/i,
    /Answer[：:]\s*(.+?)(?:\n|$)/i,
    /^[A-D][.)、]\s*/m, // 选择题答案
  ];

  for (const pattern of answerPatterns) {
    const match = text.match(pattern);
    if (match) {
      return match[1] || match[0];
    }
  }

  // 如果没有明确标注，返回前 500 字符
  return text.substring(0, 500);
}
