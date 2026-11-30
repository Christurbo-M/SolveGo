/**
 * Ollama Provider 实现
 */

import axios from 'axios';
import { BaseLLMProvider } from './base';
import type { LLMRequestParams, LLMProviderResponse } from '../types';

export class OllamaProvider extends BaseLLMProvider {
  readonly name = 'ollama' as const;

  validateConfig(): boolean {
    return !!(this.config.enabled && this.config.model && this.config.baseUrl);
  }

  async sendRequest(params: LLMRequestParams): Promise<LLMProviderResponse> {
    if (!this.validateConfig()) {
      return {
        text: '',
        error: 'Ollama configuration is invalid',
      };
    }

    try {
      const messages: any[] = [];

      // 添加系统提示
      if (params.systemPrompt) {
        messages.push({
          role: 'system',
          content: params.systemPrompt,
        });
      }

      // 添加用户消息
      if (params.image) {
        // Ollama 支持图片 (使用 OpenAI 兼容格式)
        messages.push({
          role: 'user',
          content: params.prompt,
          images: [params.image.replace(/^data:image\/\w+;base64,/, '')],
        });
      } else {
        // 纯文本消息
        messages.push({
          role: 'user',
          content: params.prompt,
        });
      }

      const response = await axios.post(
        `${this.config.baseUrl}/chat/completions`,
        {
          model: this.config.model,
          messages,
          temperature: params.temperature ?? 0.7,
          max_tokens: params.maxTokens ?? 2000,
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 120000, // Ollama 本地可能较慢
        }
      );

      const choice = response.data.choices[0];
      const usage = response.data.usage;

      return {
        text: choice.message.content,
        tokens: usage
          ? {
              input: usage.prompt_tokens,
              output: usage.completion_tokens,
            }
          : undefined,
        cost: 0, // Ollama 本地免费
      };
    } catch (error) {
      return this.handleError(error);
    }
  }

  calculateCost(_inputTokens: number, _outputTokens: number): number {
    return 0; // Ollama 本地免费
  }

  protected buildHeaders(): Record<string, string> {
    // Ollama 本地不需要 API Key
    return {
      'Content-Type': 'application/json',
    };
  }
}
