/**
 * 平台适配器基类
 * 定义所有平台适配器需要实现的接口
 */

import { logger } from '../../shared/utils/logger';

export interface QuestionData {
  text: string;
  type?: 'multiple-choice' | 'true-false' | 'short-answer' | 'fill-in' | 'unknown';
  platform: string;
  metadata?: Record<string, any>;
}

export interface FillAnswerOptions {
  answer: string;
  answerElement?: HTMLElement;
}

/**
 * 平台适配器基类
 */
export abstract class BasePlatformAdapter {
  /**
   * 平台名称
   */
  abstract platformName: string;

  /**
   * 检测当前页面是否属于该平台
   */
  abstract isMatchCurrentPage(): boolean;

  /**
   * 从页面提取选中的问题文本
   */
  abstract extractSelectedQuestion(): Promise<QuestionData | null>;

  /**
   * 从页面提取所有可用的问题
   */
  abstract extractAllQuestions(): Promise<QuestionData[]>;

  /**
   * 自动填充答案到问题框
   */
  abstract autoFillAnswer(options: FillAnswerOptions): Promise<boolean>;

  /**
   * 注入右键菜单处理器
   */
  abstract setupContextMenu(): void;

  /**
   * 清理适配器
   */
  abstract cleanup(): void;

  /**
   * 通用的日志方法
   */
  protected log(message: string, data?: any) {
    logger.info(`[${this.platformName}] ${message}`, data);
  }

  /**
   * 通用的错误日志方法
   */
  protected logError(message: string, error?: any) {
    logger.error(`[${this.platformName}] ${message}`, error);
  }

  /**
   * 通用的调试日志方法
   */
  protected logDebug(message: string, data?: any) {
    logger.debug(`[${this.platformName}] ${message}`, data);
  }

  /**
   * 等待元素加载（带超时）
   */
  protected async waitForElement(
    selector: string,
    timeout: number = 5000
  ): Promise<HTMLElement | null> {
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
      const element = document.querySelector(selector) as HTMLElement;
      if (element) {
        return element;
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    this.logDebug(`Element not found: ${selector}`);
    return null;
  }

  /**
   * 等待元素列表加载
   */
  protected async waitForElements(
    selector: string,
    minCount: number = 1,
    timeout: number = 5000
  ): Promise<HTMLElement[]> {
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
      const elements = Array.from(
        document.querySelectorAll(selector)
      ) as HTMLElement[];
      if (elements.length >= minCount) {
        return elements;
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    this.logDebug(`Elements not found or insufficient count: ${selector}`);
    return [];
  }

  /**
   * 获取文本内容，清理多余空格
   */
  protected cleanText(text: string): string {
    return text
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/\n+/g, ' ');
  }

  /**
   * 模拟用户输入
   */
  protected async typeIntoElement(element: HTMLElement, text: string, delay: number = 50) {
    if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
      element.focus();
      element.value = text;
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  /**
   * 点击元素
   */
  protected clickElement(element: HTMLElement) {
    element.click();
  }
}
