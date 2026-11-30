/**
 * DeepSeek Provider 实现
 */

import axios from 'axios';
import { BaseLLMProvider } from './base';
import type { LLMRequestParams, LLMProviderResponse } from '../types';
import { TOKEN_PRICING } from '../../constants';

export class DeepSeekProvider extends BaseLLMProvider {
  readonly name = 'deepseek' as const;

  async sendRequest(params: LLMRequestParams): Promise<LLMProviderResponse> {
    if (!this.validateConfig()) {
      return {
        text: '',
        error: 'DeepSeek configuration is invalid',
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
        // DeepSeek 支持图片 (使用 OpenAI 兼容格式)
        messages.push({
          role: 'user',
          content: [
            { type: 'text', text: params.prompt },
            {
              type: 'image_url',
              image_url: { url: params.image },
            },
          ],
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
          headers: this.buildHeaders(),
          timeout: 60000,
        }
      );

      const choice = response.data.choices[0];
      const usage = response.data.usage;

      return {
        text: choice.message.content,
        tokens: {
          input: usage.prompt_tokens,
          output: usage.completion_tokens,
        },
        cost: this.calculateCost(usage.prompt_tokens, usage.completion_tokens),
      };
    } catch (error) {
      return this.handleError(error);
    }
  }

  calculateCost(inputTokens: number, outputTokens: number): number {
    const pricing = TOKEN_PRICING.deepseek;
    return (inputTokens * pricing.input + outputTokens * pricing.output) / 1_000_000;
  }
}
