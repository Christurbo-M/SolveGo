/**
 * Background Service Worker - 扩展的后台入口
 */

import { logger } from '../shared/utils/logger';
import {
  MessageType,
  type Message,
  type SearchTextMessage,
  type SearchImageMessage,
} from '../shared/messages';
import { screenshotCapture } from './screenshotCapture';
import { searchService } from './searchService';
import { settingsManager } from '../shared/storage/settingsManager';
import { cryptoStore } from '../shared/storage/cryptoStore';

let ready: Promise<boolean> | undefined;
async function prepareSearch() {
  ready ??= searchService.initialize('');
  if (!await ready) { ready = undefined; throw new Error('模型初始化失败，请检查配置'); }
}


// 监听扩展安装
chrome.runtime.onInstalled.addListener((details) => {
  logger.info('Extension installed', details);

  if (details.reason === 'install') {
    // 首次安装 - 打开设置页面
    logger.info('First time installation');
    chrome.runtime.openOptionsPage();
  } else if (details.reason === 'update') {
    // 更新
    logger.info('Extension updated');
  }
});

// 监听来自 Content Script 的消息
chrome.runtime.onMessage.addListener((message: Message | any, _sender, sendResponse) => {
  logger.debug('Received message:', message.type);

  // 异步处理消息
  if (message.type === 'CAPTURE_SCREENSHOT' && _sender.tab && !_sender.url?.startsWith(chrome.runtime.getURL(''))) {
    sendResponse({success:false, error:'请从扩展窗口截图'}); return false;
  }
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
async function handleMessage(message: Message): Promise<any> {
  if ((message.type as string) === 'CAPTURE_SCREENSHOT') return {success:true, image:await screenshotCapture.captureCurrentTab()};
  switch (message.type) {
    case MessageType.SEARCH_TEXT:
      return handleTextSearch(message as SearchTextMessage);

    case MessageType.SEARCH_IMAGE:
      return handleImageSearch(message as SearchImageMessage);

    case MessageType.LLM_SWITCH:
      return handleLLMSwitch(message);

    case MessageType.GET_CONFIG:
      return handleGetConfig();

    case MessageType.SET_CONFIG:
      return handleSetConfig(message);

    case MessageType.SET_LLM_CONFIG:
      return handleSetLLMConfig(message);

    case MessageType.CLEAR_COST_STATS:
      return handleClearCostStats();

    default:
      logger.warn('Unknown message type:', message.type);
      return { error: 'Unknown message type' };
  }
}

/**
 * 处理文本搜题
 */
async function handleTextSearch(message: SearchTextMessage): Promise<any> {
  try {
    const question = message.data.content;
    await prepareSearch();
    const result = await searchService.searchText(question);

    return {
      success: true,
      result,
    };
  } catch (error) {
    logger.error('Text search failed:', error);
    return {
      success: false,
      error: (error as Error).message,
    };
  }
}

/**
 * 处理图片搜题
 */
async function handleImageSearch(message: SearchImageMessage): Promise<any> {
  try {
    const imageDataUrl = message.data.image;
    await prepareSearch();
    const result = await searchService.searchImage(imageDataUrl);

    return {
      success: true,
      result,
    };
  } catch (error) {
    logger.error('Image search failed:', error);
    return {
      success: false,
      error: (error as Error).message,
    };
  }
}

/**
 * 处理 LLM 切换
 */
async function handleLLMSwitch(message: any): Promise<any> {
  try {
    const provider = message.data.provider;
    await prepareSearch();
    const success = await searchService.switchLLM(provider);

    return {
      success,
      message: success ? `Switched to ${provider}` : 'Failed to switch LLM',
    };
  } catch (error: any) {
    logger.error('LLM switch failed:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * 处理配置获取
 */
async function handleGetConfig(): Promise<any> {
  try {
    // 确保 cryptoStore 已初始化
    await cryptoStore.autoInitialize();

    const settings = await settingsManager.getSettings();
    const llmConfigs = await cryptoStore.loadLLMConfigs();
    const costStats = await settingsManager.getCostStats();

    return {
      success: true,
      settings,
      llmConfigs,
      costStats,
    };
  } catch (error: any) {
    logger.error('Get config failed:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * 处理设置保存
 */
async function handleSetConfig(message: any): Promise<any> {
  try {
    const { settings } = message.data;
    await settingsManager.saveSettings(settings);

    logger.info('Settings saved successfully');
    return {
      success: true,
      message: 'Settings saved',
    };
  } catch (error: any) {
    logger.error('Set config failed:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * 处理 LLM 配置保存
 */
async function handleSetLLMConfig(message: any): Promise<any> {
  try {
    // 确保 cryptoStore 已初始化
    await cryptoStore.autoInitialize();

    const { provider, config } = message.data;

    // 加载现有配置
    const llmConfigs = await cryptoStore.loadLLMConfigs() || {};

    // 更新配置
    llmConfigs[provider] = config;

    // 保存配置
    await cryptoStore.saveLLMConfigs(llmConfigs);
    await settingsManager.setActiveLLM(provider);
    ready = undefined;

    logger.info('LLM config saved for provider:', provider);
    return {
      success: true,
      message: `LLM config saved for ${provider}`,
    };
  } catch (error: any) {
    logger.error('Set LLM config failed:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * 处理清空成本统计
 */
async function handleClearCostStats(): Promise<any> {
  try {
    await settingsManager.clearCostStats();

    logger.info('Cost stats cleared');
    return {
      success: true,
      message: 'Cost stats cleared',
    };
  } catch (error: any) {
    logger.error('Clear cost stats failed:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

// 创建右键菜单
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'solvego-search',
    title: 'SolveGo 搜题',
    contexts: ['selection'],
  });
});

// 监听右键菜单点击
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'solvego-search' && info.selectionText) {
    logger.info('Context menu clicked with selection:', info.selectionText);

    // 发送消息给 Content Script
    if (tab?.id) {
      chrome.tabs.sendMessage(tab.id, {
        type: MessageType.SEARCH_TEXT,
        data: { text: info.selectionText },
      });
    }
  }
});

// 监听快捷键命令
chrome.commands.onCommand.addListener(async (command) => {
  logger.info('Command triggered:', command);

  if (command === 'screenshot-search') {
    const [tab] = await chrome.tabs.query({active:true, currentWindow:true});
    if (tab?.id === undefined) return;
    await chrome.action.setPopup({tabId:tab.id, popup:'src/ui/popup.html?capture=1'});
    try { await chrome.action.openPopup(); }
    finally { await chrome.action.setPopup({tabId:tab.id, popup:'src/ui/popup.html'}); }
  } else if (command === 'text-search') {
    logger.info('Text search command triggered');
    // 获取当前活跃的标签页
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs[0]?.id) {
      // 发送消息给 Content Script 聚焦到搜索框
      chrome.tabs.sendMessage(tabs[0].id, {
        type: MessageType.SHOW_SIDEBAR,
        data: { mode: 'text', focus: true },
      });
    }
  }
});
