/**
 * 类型安全的消息定义
 */

import type {
  ExtensionSettings,
  LLMConfig,
  SearchRequest,
  SearchResult,
  LLMProviderType,
} from './types';

// 消息类型枚举
export enum MessageType {
  // 搜题相关
  SEARCH_TEXT = 'SEARCH_TEXT',
  SEARCH_IMAGE = 'SEARCH_IMAGE',
  SEARCH_RESULT = 'SEARCH_RESULT',

  // LLM 相关
  LLM_REQUEST = 'LLM_REQUEST',
  LLM_RESPONSE = 'LLM_RESPONSE',
  LLM_SWITCH = 'LLM_SWITCH',

  // 配置相关
  GET_CONFIG = 'GET_CONFIG',
  SET_CONFIG = 'SET_CONFIG',
  SET_LLM_CONFIG = 'SET_LLM_CONFIG',
  CLEAR_COST_STATS = 'CLEAR_COST_STATS',

  // 历史记录
  GET_HISTORY = 'GET_HISTORY',
  ADD_HISTORY = 'ADD_HISTORY',
  CLEAR_HISTORY = 'CLEAR_HISTORY',

  // 自动化相关
  AUTO_FILL = 'AUTO_FILL',
  AUTO_PLAY = 'AUTO_PLAY',

  // 侧边栏相关
  SHOW_SIDEBAR = 'SHOW_SIDEBAR',
  HIDE_SIDEBAR = 'HIDE_SIDEBAR',
  EXTRACT_QUESTIONS = 'EXTRACT_QUESTIONS',

  // 通用
  ERROR = 'ERROR',
}

// 基础消息接口
export interface BaseMessage {
  type: MessageType;
  id: string;
  timestamp: number;
}

// 搜题请求消息
export interface SearchTextMessage extends BaseMessage {
  type: MessageType.SEARCH_TEXT;
  data: SearchRequest;
}

export interface SearchImageMessage extends BaseMessage {
  type: MessageType.SEARCH_IMAGE;
  data: {
    image: string; // base64
    platform?: string;
  };
}

// 搜题结果消息
export interface SearchResultMessage extends BaseMessage {
  type: MessageType.SEARCH_RESULT;
  data: SearchResult;
}

// LLM 请求消息
export interface LLMRequestMessage extends BaseMessage {
  type: MessageType.LLM_REQUEST;
  data: {
    provider: LLMProviderType;
    prompt: string;
    image?: string;
  };
}

// LLM 响应消息
export interface LLMResponseMessage extends BaseMessage {
  type: MessageType.LLM_RESPONSE;
  data: SearchResult;
}

// LLM 切换消息
export interface LLMSwitchMessage extends BaseMessage {
  type: MessageType.LLM_SWITCH;
  data: {
    provider: LLMProviderType;
  };
}

export interface GetConfigMessage extends BaseMessage {
  type: MessageType.GET_CONFIG;
}

export interface SetConfigMessage extends BaseMessage {
  type: MessageType.SET_CONFIG;
  data: {
    settings: ExtensionSettings;
  };
}

export interface SetLLMConfigMessage extends BaseMessage {
  type: MessageType.SET_LLM_CONFIG;
  data: {
    provider: LLMProviderType;
    config: LLMConfig;
  };
}

export interface ClearCostStatsMessage extends BaseMessage {
  type: MessageType.CLEAR_COST_STATS;
}

// 自动填充消息
export interface AutoFillMessage extends BaseMessage {
  type: MessageType.AUTO_FILL;
  data: {
    answer: string;
    selector?: string;
    answerElement?: string;
  };
}

// 错误消息
export interface ErrorMessage extends BaseMessage {
  type: MessageType.ERROR;
  error: string;
}

// 消息联合类型
export type Message =
  | SearchTextMessage
  | SearchImageMessage
  | SearchResultMessage
  | LLMRequestMessage
  | LLMResponseMessage
  | LLMSwitchMessage
  | GetConfigMessage
  | SetConfigMessage
  | SetLLMConfigMessage
  | ClearCostStatsMessage
  | AutoFillMessage
  | ErrorMessage;

// 消息创建辅助函数
export function createMessage<T extends Message>(
  type: T['type'],
  data?: any
): T {
  return {
    type,
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    timestamp: Date.now(),
    ...(data && { data }),
  } as T;
}
