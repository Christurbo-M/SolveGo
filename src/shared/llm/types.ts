/**
 * LLM 类型定义
 */

import type { LLMProviderType } from '../types';

// LLM Provider 配置
export interface LLMProviderConfig {
  provider: LLMProviderType;
  apiKey: string;
  baseUrl: string;
  model: string;
  enabled: boolean;
}

// LLM 请求参数
export interface LLMRequestParams {
  prompt: string;
  image?: string; // base64
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
}

// LLM 响应
export interface LLMProviderResponse {
  text: string;
  tokens?: {
    input: number;
    output: number;
  };
  cost?: number;
  error?: string;
}

// 基础 LLM Provider 接口
export interface ILLMProvider {
  readonly name: LLMProviderType;
  readonly config: LLMProviderConfig;

  /**
   * 发送请求到 LLM
   */
  sendRequest(params: LLMRequestParams): Promise<LLMProviderResponse>;

  /**
   * 验证配置是否有效
   */
  validateConfig(): boolean;

  /**
   * 计算成本
   */
  calculateCost(inputTokens: number, outputTokens: number): number;
}
