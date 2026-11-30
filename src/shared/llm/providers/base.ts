/**
 * LLM Provider 基类
 */

import type { ILLMProvider, LLMProviderConfig, LLMRequestParams, LLMProviderResponse } from '../types';
import type { LLMProviderType } from '../../types';

export abstract class BaseLLMProvider implements ILLMProvider {
  abstract readonly name: LLMProviderType;

  constructor(public config: LLMProviderConfig) {}

  /**
   * 发送请求到 LLM (子类实现)
   */
  abstract sendRequest(params: LLMRequestParams): Promise<LLMProviderResponse>;

  /**
   * 验证配置
   */
  validateConfig(): boolean {
    return !!(
      this.config.apiKey &&
      this.config.baseUrl &&
      this.config.model &&
      this.config.enabled
    );
  }

  /**
   * 计算成本 (子类可覆盖)
   */
  abstract calculateCost(inputTokens: number, outputTokens: number): number;

  /**
   * 构建请求头
   */
  protected buildHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.config.apiKey}`,
    };
  }

  /**
   * 处理错误
   */
  protected handleError(error: any): LLMProviderResponse {
    const message = error.response?.data?.error?.message || error.message || 'Unknown error';
    return {
      text: '',
      error: `${this.name} API Error: ${message}`,
    };
  }
}
