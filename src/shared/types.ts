/**
 * 共享类型定义
 */

// LLM Provider 类型
export type LLMProviderType = 'openai' | 'claude' | 'deepseek' | 'ollama';

// 平台类型
export type PlatformType = 'chaoxing' | 'zhihuishu' | 'welearn' | 'unknown';

// 题目类型
export type QuestionType = 'single' | 'multiple' | 'judge' | 'fill' | 'essay';

// LLM 配置
export interface LLMConfig {
  provider: LLMProviderType;
  apiKey: string;
  baseUrl?: string; // 支持第三方 API 中转站
  model?: string; // 自定义模型名称
  enabled: boolean;
}

// LLM 响应
export interface LLMResponse {
  text: string;
  tokens?: {
    input: number;
    output: number;
  };
  cost?: number;
  error?: string;
}

// 搜题请求
export interface SearchRequest {
  type: 'text' | 'image';
  content: string; // 文本或 base64 图片
  platform?: PlatformType;
  questionType?: QuestionType;
}

// 搜题结果
export interface SearchResult {
  id: string;
  question: string;
  answer: string;
  explanation?: string;
  confidence?: number;
  provider: LLMProviderType;
  timestamp: number;
  tokens?: {
    input: number;
    output: number;
  };
  cost?: number;
}

// 历史记录
export interface HistoryItem extends SearchResult {
  platform?: PlatformType;
  favorite?: boolean;
  tags?: string[];
  notes?: string;
}

// 扩展设置
export interface ExtensionSettings {
  activeLLM: LLMProviderType;
  autoFill: boolean; // 自动填充答案
  autoPlay: boolean; // 自动播放视频
  shortcuts: {
    screenshot: string;
    textSearch: string;
  };
  theme: 'light' | 'dark' | 'auto';
}

// 成本统计
export interface CostStats {
  [provider: string]: {
    totalTokens: number;
    totalCost: number;
    requestCount: number;
  };
}
