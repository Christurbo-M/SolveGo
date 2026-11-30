/**
 * 右键菜单管理器
 * 负责在支持的平台上注入右键菜单
 */

import { PlatformAdapterFactory, type BasePlatformAdapter } from './platform-adapters';
import { logger } from '../shared/utils/logger';
import { MessageType } from '../shared/messages';

export class ContextMenuManager {
  private adapter: BasePlatformAdapter | null = null;
  private isInitialized = false;

  /**
   * 初始化右键菜单管理器
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      // 获取当前平台的适配器
      this.adapter = PlatformAdapterFactory.getAdapterForCurrentPage();

      if (!this.adapter) {
        logger.debug('No platform adapter available, skipping context menu setup');
        return;
      }

      logger.info(`Setting up context menu for ${this.adapter.platformName}`);

      // 注入平台特定的右键菜单处理
      this.adapter.setupContextMenu();

      // 注入通用的右键菜单处理
      this.setupGenericContextMenu();

      this.isInitialized = true;
      logger.info('Context menu manager initialized');
    } catch (error) {
      logger.error('Failed to initialize context menu manager:', error);
    }
  }

  /**
   * 设置通用的右键菜单处理
   */
  private setupGenericContextMenu(): void {
    document.addEventListener('contextmenu', (_event) => {
      const selectedText = window.getSelection()?.toString().trim();

      // 如果有选中的文本，显示搜题选项
      if (selectedText && selectedText.length > 5) {
        logger.debug('Context menu triggered with selection:', selectedText);
      }
    });

    // 点击右键菜单项
    document.addEventListener('click', async (event) => {
      const target = event.target as HTMLElement;

      // 检查是否点击了 SolveGo 菜单项
      if (target.dataset.solvegoAction === 'search-question') {
        event.preventDefault();
        event.stopPropagation();

        const selectedText = window.getSelection()?.toString().trim();

        if (selectedText && this.adapter) {
          logger.info('User clicked search question', { text: selectedText });

          // 发送搜索消息到 Background
          await this.sendSearchMessage(selectedText);
        }
      }

      if (target.dataset.solvegoAction === 'show-sidebar') {
        event.preventDefault();
        event.stopPropagation();

        logger.info('User requested to show sidebar');

        // 发送显示侧边栏的消息
        chrome.runtime.sendMessage({
          type: MessageType.SEARCH_TEXT,
          data: { text: 'show_sidebar' },
        });
      }
    });
  }

  /**
   * 发送搜索消息到 Background
   */
  private async sendSearchMessage(text: string): Promise<void> {
    try {
      const response = await chrome.runtime.sendMessage({
        type: MessageType.SEARCH_TEXT,
        data: { content: text },
      });

      if (response.error) {
        logger.error('Search failed:', response.error);
      } else {
        logger.info('Search initiated successfully');
      }
    } catch (error) {
      logger.error('Failed to send search message:', error);
    }
  }

  /**
   * 创建自定义右键菜单项（在支持的平台上）
   */
  createCustomContextMenu(): void {
    if (!this.adapter) {
      return;
    }

    try {
      // 在选中文本时添加 SolveGo 菜单
      document.addEventListener('contextmenu', (_event) => {
        const selectedText = window.getSelection()?.toString().trim();

        if (!selectedText || selectedText.length < 5) {
          return;
        }

        // 创建临时菜单（浏览器安全性限制，无法直接创建 HTML 菜单）
        // 这里我们使用消息系统向用户显示搜题选项
        logger.debug('Selected text in context menu:', selectedText);
      });
    } catch (error) {
      logger.error('Failed to create custom context menu:', error);
    }
  }

  /**
   * 处理右键菜单项点击
   */
  async handleContextMenuClick(action: string, data: any): Promise<void> {
    logger.info('Context menu action triggered:', action);

    switch (action) {
      case 'search-selected-text':
        await this.handleSearchSelectedText();
        break;

      case 'search-question-by-image':
        await this.handleSearchByImage();
        break;

      case 'auto-fill-answer':
        await this.handleAutoFill(data);
        break;

      default:
        logger.warn('Unknown context menu action:', action);
    }
  }

  /**
   * 处理搜索选中文本
   */
  private async handleSearchSelectedText(): Promise<void> {
    const selectedText = window.getSelection()?.toString().trim();

    if (!selectedText) {
      logger.warn('No text selected');
      return;
    }

    logger.info('Searching for selected text:', selectedText);

    // 如果是在支持的平台上，使用适配器提取题目信息
    if (this.adapter) {
      const questionData = await this.adapter.extractSelectedQuestion();

      if (questionData) {
        logger.info('Question data extracted:', questionData);

        // 发送搜索消息
        await this.sendSearchMessage(questionData.text);
      }
    } else {
      // 直接搜索选中的文本
      await this.sendSearchMessage(selectedText);
    }
  }

  /**
   * 处理图片搜索
   */
  private async handleSearchByImage(): Promise<void> {
    logger.info('User initiated image search from context menu');

    // 发送截图搜索消息到 Background
    chrome.runtime.sendMessage({
      type: MessageType.SEARCH_IMAGE,
      data: { triggerFromMenu: true },
    });
  }

  /**
   * 处理自动填充
   */
  private async handleAutoFill(data: any): Promise<void> {
    if (!this.adapter) {
      logger.warn('No platform adapter available for auto-fill');
      return;
    }

    logger.info('Auto-filling answer:', data);

    const success = await this.adapter.autoFillAnswer({
      answer: data.answer,
      answerElement: data.answerElement,
    });

    if (success) {
      logger.info('Answer auto-filled successfully');
    } else {
      logger.warn('Failed to auto-fill answer');
    }
  }

  /**
   * 获取当前平台信息
   */
  getPlatformInfo(): {
    platform: string;
    adapterName: string;
    isSupported: boolean;
  } {
    return {
      platform: PlatformAdapterFactory.detectPlatform(),
      adapterName: this.adapter?.platformName || 'Unknown',
      isSupported: this.adapter !== null,
    };
  }

  /**
   * 清理资源
   */
  cleanup(): void {
    if (this.adapter) {
      this.adapter.cleanup();
    }

    this.isInitialized = false;
    logger.info('Context menu manager cleaned up');
  }
}

// 导出单例实例
export const contextMenuManager = new ContextMenuManager();
