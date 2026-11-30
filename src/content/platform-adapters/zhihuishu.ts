/**
 * 智慧树平台适配器
 */

import { BasePlatformAdapter, type QuestionData, type FillAnswerOptions } from './base';

export class ZhihuishuAdapter extends BasePlatformAdapter {
  platformName = 'Zhihuishu (智慧树)';

  // 智慧树常见的题目选择器
  private readonly questionSelectors = {
    // 课程作业/测试题容器
    questionItem: '[class*="question-item"], [class*="problem"], [class*="exercise"]',
    // 题干
    questionText: '[class*="problem-title"], [class*="question-stem"], .question-desc',
    // 选项
    option: '[class*="answer-option"], [class*="choice"], label input',
    // 答案输入框
    answerInput: 'textarea[class*="answer"], input[type="text"][class*="answer"]',
    // 提交按钮
    submitButton: 'button[class*="submit"], button[class*="confirm"]',
  };

  /**
   * 检测当前页面是否是智慧树平台
   */
  isMatchCurrentPage(): boolean {
    const hostname = window.location.hostname;
    return (
      hostname.includes('zhihuishu.com') ||
      hostname.includes('zhihuishu.cn') ||
      hostname.includes('学堂在线')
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

    // 尝试找到最近的题目容器
    const range = window.getSelection()?.getRangeAt(0);
    if (!range) {
      return null;
    }

    const commonAncestor = range.commonAncestorContainer as HTMLElement;
    const questionContainer = commonAncestor.closest(this.questionSelectors.questionItem);

    return {
      text: selectedText,
      platform: 'zhihuishu',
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
            platform: 'zhihuishu',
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

        // 触发 change 和 blur 事件
        targetElement.dispatchEvent(new Event('change', { bubbles: true }));
        targetElement.dispatchEvent(new Event('blur', { bubbles: true }));

        return true;
      }

      // 如果是选择题，尝试选中对应的选项
      if (/^[A-D]$/.test(answer)) {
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
    this.log('Setting up context menu handlers for Zhihuishu');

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
    this.log('Cleaning up Zhihuishu adapter');
  }

  /**
   * 检测问题类型
   */
  private detectQuestionType(
    text: string
  ): 'multiple-choice' | 'true-false' | 'short-answer' | 'fill-in' | 'unknown' {
    // 判断题特征
    if (/正确|错误|对错|是否/.test(text)) {
      return 'true-false';
    }

    // 填空题特征
    if (/________|____|\(\s*\)/.test(text)) {
      return 'fill-in';
    }

    // 选择题特征
    if (/[A|B|C|D|E|F]\s*[.。)）]/.test(text) || /A\.|B\.|C\.|D\./.test(text)) {
      return 'multiple-choice';
    }

    // 简答题特征
    if (/简述|简答|分析|说明|论述/.test(text)) {
      return 'short-answer';
    }

    return 'unknown';
  }

  /**
   * 选择单选或多选题的答案
   */
  private async selectMultipleChoice(container: HTMLElement, answer: string): Promise<boolean> {
    try {
      // 智慧树特定的选择器
      const optionContainers = container.querySelectorAll(
        '[class*="answer-option"], [class*="choice-item"], .option'
      );

      for (const optionContainer of Array.from(optionContainers)) {
        const optionText = optionContainer.textContent || '';

        // 检查选项文本是否包含答案字母
        if (optionText.includes(answer) || optionText.startsWith(answer)) {
          const checkbox = optionContainer.querySelector(
            'input[type="radio"], input[type="checkbox"]'
          ) as HTMLInputElement;

          if (checkbox) {
            checkbox.click();
            this.log('Multiple choice option selected', { answer });
            return true;
          }

          // 如果没有找到input，尝试直接点击容器
          (optionContainer as HTMLElement).click();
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
   * 智慧树特定：处理视频播放和课程完成
   */
  async handleVideoCourse(): Promise<boolean> {
    try {
      // 查找视频元素
      const videoElement = document.querySelector('video') as HTMLVideoElement;

      if (!videoElement) {
        this.logDebug('No video element found');
        return false;
      }

      this.log('Found video element, starting playback');

      // 自动播放
      videoElement.play();

      // 设置视频为静音（避免声音打扰）
      videoElement.muted = true;

      // 加快播放速度（如果支持）
      videoElement.playbackRate = 1.5;

      this.log('Video settings configured', {
        muted: videoElement.muted,
        playbackRate: videoElement.playbackRate,
      });

      return true;
    } catch (error) {
      this.logError('Failed to handle video course', error);
      return false;
    }
  }

  /**
   * 智慧树特定：获取课程完成率
   */
  async getProgressInfo(): Promise<{ current: number; total: number } | null> {
    try {
      // 查找进度条或进度信息
      const progressElement = document.querySelector(
        '[class*="progress"], [class*="schedule"]'
      );

      if (!progressElement) {
        return null;
      }

      const progressText = progressElement.textContent || '';
      const match = progressText.match(/(\d+)%?.*?(\d+)%?/);

      if (match) {
        return {
          current: parseInt(match[1], 10),
          total: parseInt(match[2], 10) || 100,
        };
      }

      return null;
    } catch (error) {
      this.logError('Failed to get progress info', error);
      return null;
    }
  }
}
