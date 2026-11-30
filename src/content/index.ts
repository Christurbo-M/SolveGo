/**
 * Content Script - 注入到网页的脚本
 * 负责页面交互、平台适配、侧边栏注入等功能
 */

import { startCourseAutomation } from './courseAutomation';
import { logger } from '../shared/utils/logger';
import { MessageType, type Message, type SearchTextMessage, type AutoFillMessage } from '../shared/messages';
import { PlatformAdapterFactory } from './platform-adapters';
import { contextMenuManager } from './contextMenu';
import { domInjector } from './domInjector';

logger.info('Content script loaded');

// 当前平台的适配器
const platformAdapter = PlatformAdapterFactory.getAdapterForCurrentPage();

logger.info('Platform detected:', {
  platform: PlatformAdapterFactory.detectPlatform(),
  adapter: platformAdapter?.platformName || 'None',
});

/**
 * 初始化内容脚本
 */
async function initializeContentScript(): Promise<void> {
  try {
    // 初始化右键菜单管理器
    if (platformAdapter) await startCourseAutomation(platformAdapter);
    await contextMenuManager.initialize();

    logger.info('Content script initialized successfully');
  } catch (error) {
    logger.error('Failed to initialize content script:', error);
  }
}

/**
 * 处理从 Background 的消息
 */
chrome.runtime.onMessage.addListener((message: Message, _sender, sendResponse) => {
  logger.debug('Content script received message:', message.type, message);

  handleMessage(message)
    .then(sendResponse)
    .catch((error) => {
      logger.error('Error handling message:', error);
      sendResponse({ error: error.message });
    });

  // 返回 true 表示异步响应
  return true;
});

/**
 * 处理消息路由
 */
async function handleMessage(message: Message | any): Promise<any> {
  switch (message.type) {
    case MessageType.SEARCH_TEXT:
      return await handleTextSearch(message as SearchTextMessage);

    case MessageType.AUTO_FILL:
      return await handleAutoFill(message as AutoFillMessage);

    case MessageType.SHOW_SIDEBAR:
      return await handleShowSidebar();

    case MessageType.HIDE_SIDEBAR:
      return await handleHideSidebar();

    case MessageType.EXTRACT_QUESTIONS:
      return await handleExtractQuestions();

    default:
      logger.warn('Unknown message type:', message.type);
      return { error: 'Unknown message type', type: message.type };
  }
}

/**
 * 处理文本搜题
 */
async function handleTextSearch(message: SearchTextMessage): Promise<any> {
  try {
    logger.info('Handling text search in content script', message.data);

    const { content } = message.data;

    // 如果是特殊命令，直接显示侧边栏
    if (content === 'show_sidebar') {
      return await handleShowSidebar();
    }

    // 确保侧边栏已注入
    if (!domInjector.sidebarExists()) {
      domInjector.injectSidebar();
    }

    // 显示侧边栏
    domInjector.showSidebar();

    // 显示搜索中状态
    const contentContainer = domInjector.getContentContainer();
    if (contentContainer) {
      contentContainer.innerHTML = domInjector.createLoadingHTML();
    }

    // 发送搜索请求到 Background
    const searchResponse = await chrome.runtime.sendMessage({
      type: MessageType.SEARCH_TEXT,
      data: { content },
    });

    if (searchResponse.success && contentContainer) {
      // 显示搜索结果
      displaySearchResult(searchResponse.result, contentContainer);
    } else if (contentContainer) {
      contentContainer.innerHTML = domInjector.createErrorHTML(
        searchResponse.error || '搜索失败，请重试'
      );
    }

    return { success: true };
  } catch (error: any) {
    logger.error('Text search failed:', error);
    const contentContainer = domInjector.getContentContainer();
    if (contentContainer) {
      contentContainer.innerHTML = domInjector.createErrorHTML(error.message);
    }
    return { success: false, error: error.message };
  }
}

/**
 * 处理自动填充答案
 */
async function handleAutoFill(message: AutoFillMessage): Promise<any> {
  try {
    logger.info('Handling auto fill in content script', message.data);

    if (!platformAdapter) {
      return { success: false, error: 'Platform not supported' };
    }

    const { answer, answerElement } = message.data;

    // 自动填充答案
    const success = await platformAdapter.autoFillAnswer({
      answer,
      answerElement: typeof answerElement === 'string' ? (answerElement as any) : answerElement,
    });

    if (success) {
      logger.info('Auto fill completed successfully');
      return { success: true };
    } else {
      logger.warn('Auto fill did not complete');
      return { success: false, error: 'Failed to auto fill answer' };
    }
  } catch (error: any) {
    logger.error('Auto fill failed:', error);
    return { success: false, error: error.message };
  }
}

/**
 * 处理显示侧边栏
 */
async function handleShowSidebar(): Promise<any> {
  try {
    logger.info('Showing sidebar');

    if (!domInjector.sidebarExists()) {
      domInjector.injectSidebar();
    }

    domInjector.showSidebar();

    // 显示欢迎界面或历史记录
    const contentContainer = domInjector.getContentContainer();
    if (contentContainer) {
      contentContainer.innerHTML = `
        <div style="padding: 16px;">
          <div style="text-align: center; padding: 24px 0;">
            <div style="font-size: 32px; margin-bottom: 12px;">👋</div>
            <div style="font-size: 14px; color: #6b7280; line-height: 1.6;">
              <p>欢迎使用 SolveGo！</p>
              <p style="font-size: 12px; margin-top: 8px;">右键选中题目，点击"搜题"即可开始</p>
            </div>
          </div>
        </div>
      `;
    }

    return { success: true };
  } catch (error: any) {
    logger.error('Failed to show sidebar:', error);
    return { success: false, error: error.message };
  }
}

/**
 * 处理隐藏侧边栏
 */
async function handleHideSidebar(): Promise<any> {
  try {
    logger.info('Hiding sidebar');
    domInjector.hideSidebar();
    return { success: true };
  } catch (error: any) {
    logger.error('Failed to hide sidebar:', error);
    return { success: false, error: error.message };
  }
}

/**
 * 处理提取页面中的所有问题
 */
async function handleExtractQuestions(): Promise<any> {
  try {
    logger.info('Extracting questions from page');

    if (!platformAdapter) {
      return { success: false, error: 'Platform not supported' };
    }

    const questions = await platformAdapter.extractAllQuestions();

    logger.info(`Extracted ${questions.length} questions`);

    return {
      success: true,
      questions,
      platform: platformAdapter.platformName,
    };
  } catch (error: any) {
    logger.error('Failed to extract questions:', error);
    return { success: false, error: error.message };
  }
}

/**
 * 显示搜索结果
 */
function displaySearchResult(result: any, container: HTMLElement): void {
  if (!result) {
    container.innerHTML = domInjector.createEmptyHTML('未找到搜索结果');
    return;
  }

  const { answer, reasoning } = result;

  container.innerHTML = `
    <div style="padding: 16px;">
      <!-- 答案部分 -->
      <div style="margin-bottom: 16px;">
        <div style="font-size: 12px; color: #9ca3af; text-transform: uppercase; margin-bottom: 8px;">
          答案
        </div>
        <div style="
          background: #f0f9ff;
          border-left: 3px solid #3b82f6;
          padding: 12px;
          border-radius: 4px;
          font-size: 14px;
          line-height: 1.6;
          color: #1f2937;
        ">
          ${answer || '暂无答案'}
        </div>
      </div>

      <!-- 分析部分 -->
      ${
        reasoning
          ? `
        <div style="margin-bottom: 16px;">
          <div style="font-size: 12px; color: #9ca3af; text-transform: uppercase; margin-bottom: 8px;">
            分析
          </div>
          <div style="
            background: #faf8f3;
            border-left: 3px solid #f97316;
            padding: 12px;
            border-radius: 4px;
            font-size: 14px;
            line-height: 1.6;
            color: #1f2937;
            white-space: pre-wrap;
          ">
            ${reasoning}
          </div>
        </div>
      `
          : ''
      }

      <!-- 操作按钮 -->
      <div style="
        display: flex;
        gap: 8px;
        margin-top: 16px;
      ">
        <button onclick="this.disabled=true;this.textContent='已复制'" style="
          flex: 1;
          padding: 8px;
          background: #3b82f6;
          color: white;
          border: none;
          border-radius: 4px;
          font-size: 12px;
          cursor: pointer;
        ">
          复制答案
        </button>
        ${
          platformAdapter
            ? `<button style="
          flex: 1;
          padding: 8px;
          background: #10b981;
          color: white;
          border: none;
          border-radius: 4px;
          font-size: 12px;
          cursor: pointer;
        ">
          自动填充
        </button>`
            : ''
        }
      </div>
    </div>
  `;
}

/**
 * 页面加载完成后初始化
 */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeContentScript);
} else {
  initializeContentScript();
}

logger.info('Content script setup complete');
