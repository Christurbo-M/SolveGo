/**
 * 存储类型定义
 */

import type { LLMConfig, ExtensionSettings, CostStats } from '../types';

// Chrome Storage 存储的数据
export interface ChromeStorageData {
  _masterPasswordHash?: string;
  llmConfigs?: Record<string, LLMConfig>;
  activeLLM?: string;
  extensionSettings?: ExtensionSettings;
  costStats?: CostStats;
  lastSync?: number;
}

// IndexedDB 存储的数据
export interface HistoryRecord {
  id: string;
  question: string;
  answer: string;
  provider: string;
  platform?: string;
  timestamp: number;
  tokens?: {
    input: number;
    output: number;
  };
  cost?: number;
  favorite?: boolean;
  tags?: string[];
  notes?: string;
}

export interface FavoriteRecord extends HistoryRecord {
  favorite: true;
}
