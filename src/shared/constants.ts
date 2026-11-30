/**
 * 常量定义
 */

// 扩展名称
export const EXTENSION_NAME = 'SolveGo';

// 存储键名
export const STORAGE_KEYS = {
  MASTER_PASSWORD_HASH: '_masterPasswordHash',
  LLM_CONFIGS: 'llmConfigs',
  ACTIVE_LLM: 'activeLLM',
  EXTENSION_SETTINGS: 'extensionSettings',
  COST_STATS: 'costStats',
} as const;

// IndexedDB 配置
export const DB_CONFIG = {
  NAME: 'solvego_db',
  VERSION: 1,
  STORES: {
    HISTORY: 'searchHistory',
    FAVORITES: 'favorites',
  },
} as const;

// LLM 默认配置
export const DEFAULT_LLM_CONFIGS = {
  openai: {
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o',
  },
  claude: {
    baseUrl: 'https://api.anthropic.com/v1',
    model: 'claude-3-5-sonnet-20241022',
  },
  deepseek: {
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
  },
  ollama: {
    baseUrl: 'http://localhost:11434/v1',
    model: 'llama3',
  },
} as const;

// 平台检测规则
export const PLATFORM_RULES = {
  chaoxing: {
    domains: ['chaoxing.com'],
    name: '超星学习通',
  },
  zhihuishu: {
    domains: ['zhihuishu.com'],
    name: '智慧树',
  },
  welearn: {
    domains: ['welearn.com'],
    name: 'WE Learn',
  },
} as const;

// 快捷键
export const SHORTCUTS = {
  SCREENSHOT: 'Alt+Shift+S',
  TEXT_SEARCH: 'Alt+Shift+F',
} as const;

// API 价格 (USD per 1M tokens)
export const TOKEN_PRICING = {
  openai: {
    input: 2.5,
    output: 10.0,
  },
  claude: {
    input: 3.0,
    output: 15.0,
  },
  deepseek: {
    input: 0.14,
    output: 0.28,
  },
  ollama: {
    input: 0,
    output: 0,
  },
} as const;
