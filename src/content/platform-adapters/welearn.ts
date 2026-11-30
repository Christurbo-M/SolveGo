/**
 * WE Learn 平台适配器
 */

import { BasePlatformAdapter, type QuestionData, type FillAnswerOptions } from './base';

export class WeLearnAdapter extends BasePlatformAdapter {
  platformName = 'WE Learn (外研社)';

  // WE Learn 常见的题目选择器
  private readonly questionSelectors = {
    // 课程作业/测试题容器
    questionItem: '[class*="question"], [class*="exercise"], [class*="exam-item"]',
    // 题干
    questionText: '[class*="question-title"], [class*="stem"], .question-stem',
    // 选项
    option: '[class*="option"], [class*="choice"], .radio-option, .checkbox-option',
    // 答案输入框
    answerInput: 'textarea, input[type="text"]:not([readonly])',
    // 提交按钮
    submitButton: 'button[class*="submit"], button[class*="confirm"], .btn-submit',
  };

  /**
   * 检测当前页面是否是 WE Learn 平台
   */
  isMatchCurrentPage(): boolean {
    const hostname = window.location.hostname;
    return (
      hostname.includes('welearn.com') ||
      hostname.includes('welearn.cn') ||
      hostname.includes('外研在线') ||
      hostname.includes('外研社')
    );
  }

  /**
   * 从页面提取选中的问题文本
   */
  async extractSelectedQuestion(): Promise<QuestionData | null> {
    const selectedText = window.getSelection()?.toString().trim();

    if (!selectedText || selectedText.length < 5) {
      return null;
    }

    const range = window.getSelection()?.getRangeAt(0);
    if (!range) {
      return null;
    }

    const commonAncestor = range.commonAncestorContainer as HTMLElement;
    const questionContainer = commonAncestor.closest(this.questionSelectors.questionItem);

    return {
      text: selectedText,
      platform: 'welearn',
      type: this.detectQuestionType(selectedText),
      metadata: {
        containerElement: questionContainer,
        selectedLength: selectedText.length,
      },
    };
  }

  /**
   * 从页面提取所有可用的问题
   */
  async extractAllQuestions(): Promise<QuestionData[]> {
    const questions: QuestionData[] = [];

    try {
      // 查找所有题目容器
      const questionElements = document.querySelectorAll(
        this.questionSelectors.questionItem
      );

      this.log(`Found ${questionElements.length} question elements`);

      for (const element of Array.from(questionElements)) {
        const textElement = element.querySelector(this.questionSelectors.questionText);

        if (textElement && textElement.textContent) {
          const text = this.cleanText(textElement.textContent);

          questions.push({
            text,
            platform: 'welearn',
            type: this.detectQuestionType(text),
            metadata: {
              containerElement: element as HTMLElement,
            },
          });
        }
      }

      this.log(`Extracted ${questions.length} questions`);
    } catch (error) {
      this.logError('Failed to extract questions', error);
    }

    return questions;
  }

  /**
   * 自动填充答案到问题框
   */
  async autoFillAnswer(options: FillAnswerOptions): Promise<boolean> {
    try {
      const { answer, answerElement } = options;

      if (!answerElement) {
        this.logError('No answer element provided');
        return false;
      }

      let targetElement = answerElement;

      if (!targetElement) {
        targetElement = document.querySelector(
          this.questionSelectors.answerInput
        ) as HTMLElement;
      }

      if (!targetElement) {
        this.logError('No answer input element found');
        return false;
      }

      // 填充答案
      if (
        targetElement instanceof HTMLInputElement ||
        targetElement instanceof HTMLTextAreaElement
      ) {
        await this.typeIntoElement(targetElement, answer);
        this.log('Answer filled successfully', { answer });

        // 触发所有必要的事件
        targetElement.dispatchEvent(new Event('input', { bubbles: true }));
        targetElement.dispatchEvent(new Event('change', { bubbles: true }));
        targetElement.dispatchEvent(new Event('blur', { bubbles: true }));

        return true;
      }

      // 如果是选择题
      if (/^[A-D]$/.test(answer) || /^[1-4]$/.test(answer)) {
        return await this.selectMultipleChoice(answerElement, answer);
      }

      return false;
    } catch (error) {
      this.logError('Failed to auto fill answer', error);
      return false;
    }
  }

  /**
   * 注入右键菜单处理器
   */
  setupContextMenu(): void {
    this.log('Setting up context menu handlers for WE Learn');

    document.addEventListener('contextmenu', (event) => {
      const target = event.target as HTMLElement;
      const questionContainer = target.closest(this.questionSelectors.questionItem);

      if (questionContainer) {
        this.logDebug('Context menu triggered in question area');
      }
    });
  }

  /**
   * 清理适配器
   */
  cleanup(): void {
    this.log('Cleaning up WE Learn adapter');
  }

  /**
   * 检测问题类型
   */
  private detectQuestionType(
    text: string
  ): 'multiple-choice' | 'true-false' | 'short-answer' | 'fill-in' | 'unknown' {
    // 判断题（True/False）
    if (/True|False|正确|错误|是|否/.test(text)) {
      return 'true-false';
    }

    // 填空题
    if (/_____|____|\(\s*\)|blank/.test(text)) {
      return 'fill-in';
    }

    // 选择题 - WE Learn 常用 A/B/C/D 或 1/2/3/4
    if (/[A|B|C|D]\s*[.)]|[1|2|3|4]\s*[.)]/i.test(text)) {
      return 'multiple-choice';
    }

    // 简答题特征
    if (/explain|describe|answer|简述|简答|分析/i.test(text)) {
      return 'short-answer';
    }

    return 'unknown';
  }

  /**
   * 选择单选或多选题的答案
   */
  private async selectMultipleChoice(container: HTMLElement, answer: string): Promise<boolean> {
    try {
      // WE Learn 的选项容器选择器
      const optionContainers = container.querySelectorAll(
        '[class*="option"], [class*="choice"], .radio-option, .checkbox-option, label'
      );

      // 标准化答案格式（A/B/C/D 或 1/2/3/4）
      const normalizedAnswer = answer.toUpperCase();

      for (const optionContainer of Array.from(optionContainers)) {
        const optionText = optionContainer.textContent || '';

        // 检查选项是否匹配
        if (
          optionText.includes(normalizedAnswer) ||
          optionText.startsWith(normalizedAnswer) ||
          optionText.includes(`${normalizedAnswer}.`) ||
          optionText.includes(`${normalizedAnswer})`)
        ) {
          // 查找输入框
          const input = optionContainer.querySelector(
            'input[type="radio"], input[type="checkbox"]'
          ) as HTMLInputElement;

          if (input) {
            input.click();
            this.log('Multiple choice selected', { answer: normalizedAnswer });
            return true;
          }

          // 直接点击容器
          (optionContainer as HTMLElement).click();
          this.log('Option container clicked', { answer: normalizedAnswer });
          return true;
        }
      }

      this.logDebug('No matching option found', { answer });
      return false;
    } catch (error) {
      this.logError('Failed to select multiple choice', error);
      return false;
    }
  }

  /**
   * WE Learn 特定：处理听力题
   */
  async handleListeningExercise(): Promise<boolean> {
    try {
      // 查找音频播放器
      const audioElement = document.querySelector('audio') as HTMLAudioElement;

      if (!audioElement) {
        this.logDebug('No audio element found');
        return false;
      }

      this.log('Found audio element, starting playback');

      // 播放音频
      audioElement.play();

      // 等待音频播放完成
      return new Promise((resolve) => {
        audioElement.addEventListener('ended', () => {
          this.log('Audio playback completed');
          resolve(true);
        });

        // 超时 1 小时
        setTimeout(() => {
          resolve(false);
        }, 3600000);
      });
    } catch (error) {
      this.logError('Failed to handle listening exercise', error);
      return false;
    }
  }

  /**
   * WE Learn 特定：处理阅读理解题
   */
  async handleReadingComprehension(): Promise<QuestionData[]> {
    const questions: QuestionData[] = [];

    try {
      // 查找阅读材料
      const readingMaterial = document.querySelector(
        '[class*="reading"], [class*="passage"], .article'
      );

      if (!readingMaterial) {
        this.logDebug('No reading material found');
        return questions;
      }

      // 查找与该阅读材料相关的所有题目
      const relatedQuestions = readingMaterial.querySelectorAll(
        this.questionSelectors.questionItem
      );

      for (const questionElement of Array.from(relatedQuestions)) {
        const textElement = questionElement.querySelector(this.questionSelectors.questionText);

        if (textElement && textElement.textContent) {
          const text = this.cleanText(textElement.textContent);

          questions.push({
            text,
            platform: 'welearn',
            type: 'short-answer',
            metadata: {
              containerElement: questionElement as HTMLElement,
              exerciseType: 'reading-comprehension',
            },
          });
        }
      }

      this.log(`Found ${questions.length} reading comprehension questions`);
    } catch (error) {
      this.logError('Failed to handle reading comprehension', error);
    }

    return questions;
  }

  /**
   * WE Learn 特定：处理词汇题
   */
  async handleVocabularyExercise(questionText: string): Promise<string | null> {
    try {
      // WE Learn 词汇题通常需要填空
      // 这里只是示例，实际需要 LLM 提供答案

      // 检查是否是词汇题
      if (/vocabulary|词汇|单词|词汇题/i.test(questionText)) {
        this.log('Vocabulary exercise detected');
        return 'vocabulary'; // 返回类型标识
      }

      return null;
    } catch (error) {
      this.logError('Failed to handle vocabulary exercise', error);
      return null;
    }
  }
}
