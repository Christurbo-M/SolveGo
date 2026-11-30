/**
 * 超星学习通平台适配器
 */

import { BasePlatformAdapter, type QuestionData, type FillAnswerOptions } from './base';

export class ChaoxingAdapter extends BasePlatformAdapter {
  platformName = 'Chaoxing (超星学习通)';

  // 超星常见的题目选择器
  private readonly questionSelectors = {
    // 课程作业/测试题
    questionItem: '[class*="question"], [class*="queItem"], [class*="quizItem"]',
    // 题干
    questionText: '[class*="questionContent"], [class*="queContent"], .question-text',
    // 选项
    option: '[class*="option"], [class*="choiceItem"], label input[type="radio"], label input[type="checkbox"]',
    // 答案输入框
    answerInput: 'textarea, input[type="text"]:not([type="hidden"])',
    // 提交按钮
    submitButton: 'button[class*="submit"], button:contains("提交"), button:contains("保存")',
  };

  /**
   * 检测当前页面是否是超星平台
   */
  isMatchCurrentPage(): boolean {
    const hostname = window.location.hostname;
    return hostname.includes('chaoxing.com') || hostname.includes('chaoxing.cn');
  }

  /**
   * 从页面提取选中的问题文本
   */
  async extractSelectedQuestion(): Promise<QuestionData | null> {
    const selectedText = window.getSelection()?.toString().trim();

    if (!selectedText || selectedText.length < 5) {
      return null;
    }

    // 尝试找到最近的题目容器
    const range = window.getSelection()?.getRangeAt(0);
    if (!range) {
      return null;
    }

    const commonAncestor = range.commonAncestorContainer as HTMLElement;
    const questionContainer = commonAncestor.closest(this.questionSelectors.questionItem);

    return {
      text: selectedText,
      platform: 'chaoxing',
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
            platform: 'chaoxing',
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

      // 确定答案框
      let targetElement = answerElement;

      // 如果没有指定元素，尝试找到最近的答案输入框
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

        // 触发 change 事件以确保表单识别更改
        targetElement.dispatchEvent(new Event('change', { bubbles: true }));

        return true;
      }

      // 如果是选择题，尝试选中对应的选项
      if (answer === 'A' || answer === 'B' || answer === 'C' || answer === 'D') {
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
    this.log('Setting up context menu handlers');

    document.addEventListener('contextmenu', (event) => {
      const target = event.target as HTMLElement;

      // 检查是否在题目区域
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
    this.log('Cleaning up Chaoxing adapter');
    // 清理事件监听器等资源
  }

  /**
   * 检测问题类型
   */
  private detectQuestionType(
    text: string
  ): 'multiple-choice' | 'true-false' | 'short-answer' | 'fill-in' | 'unknown' {
    // 判断题特征
    if (text.includes('正确') || text.includes('错误') || text.includes('对错')) {
      return 'true-false';
    }

    // 填空题特征
    if (text.includes('______') || text.includes('____') || text.includes('___')) {
      return 'fill-in';
    }

    // 选择题特征
    if (
      /[A|B|C|D]\s*[.。)）]/.test(text) ||
      text.includes('A.') ||
      text.includes('B.') ||
      text.includes('C.') ||
      text.includes('D.')
    ) {
      return 'multiple-choice';
    }

    // 简答题特征
    if (
      text.includes('简述') ||
      text.includes('简答') ||
      text.includes('说明') ||
      text.includes('分析')
    ) {
      return 'short-answer';
    }

    return 'unknown';
  }

  /**
   * 选择单选或多选题的答案
   */
  private async selectMultipleChoice(container: HTMLElement, answer: string): Promise<boolean> {
    try {
      // 查找选项元素
      const options = container.querySelectorAll(
        'input[type="radio"], input[type="checkbox"]'
      );

      for (const option of Array.from(options)) {
        const label = option.closest('label') || document.querySelector(`label[for="${option.id}"]`);
        const labelText = label?.textContent || '';

        // 检查标签是否匹配答案
        if (labelText.includes(answer) || labelText.startsWith(answer)) {
          (option as HTMLInputElement).click();
          this.log('Multiple choice answer selected', { answer });
          return true;
        }
      }

      this.logDebug('No matching option found for answer', { answer });
      return false;
    } catch (error) {
      this.logError('Failed to select multiple choice answer', error);
      return false;
    }
  }

  /**
   * 超星特定：自动刷课功能辅助
   * 播放视频并自动完成
   */
  async startAutoPlay(): Promise<boolean> {
    try {
      // 查找视频播放器
      const videoPlayer = document.querySelector('[class*="player"], video');

      if (!videoPlayer) {
        this.logDebug('No video player found');
        return false;
      }

      this.log('Starting auto-play video');

      // 尝试找到播放按钮
      const playButton = document.querySelector(
        'button[class*="play"], [class*="play-btn"]'
      ) as HTMLElement;

      if (playButton) {
        this.clickElement(playButton);
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }

      // 如果是视频标签，直接播放
      if (videoPlayer instanceof HTMLVideoElement) {
        videoPlayer.play();
        this.log('Video element started playing');
      }

      return true;
    } catch (error) {
      this.logError('Failed to start auto-play', error);
      return false;
    }
  }

  /**
   * 超星特定：等待视频完成
   */
  async waitForVideoCompletion(timeout: number = 3600000): Promise<boolean> {
    try {
      const videoElement = document.querySelector('video') as HTMLVideoElement;

      if (!videoElement) {
        this.logDebug('No video element found');
        return false;
      }

      return new Promise((resolve) => {
        const checkInterval = setInterval(() => {
          if (
            videoElement.ended ||
            (videoElement.duration && videoElement.currentTime >= videoElement.duration - 1)
          ) {
            clearInterval(checkInterval);
            this.log('Video playback completed');
            resolve(true);
          }
        }, 1000);

        // 超时处理
        setTimeout(() => {
          clearInterval(checkInterval);
          resolve(false);
        }, timeout);
      });
    } catch (error) {
      this.logError('Failed to wait for video completion', error);
      return false;
    }
  }
}
