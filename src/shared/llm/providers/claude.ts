/**
 * Claude Provider 实现
 */

import axios from 'axios';
import { BaseLLMProvider } from './base';
import type { LLMRequestParams, LLMProviderResponse } from '../types';
import { TOKEN_PRICING } from '../../constants';

export class ClaudeProvider extends BaseLLMProvider {
  readonly name = 'claude' as const;

  async sendRequest(params: LLMRequestParams): Promise<LLMProviderResponse> {
    if (!this.validateConfig()) {
      return {
        text: '',
        error: 'Claude configuration is invalid',
      };
    }

    try {
      const messages: any[] = [];

      // 添加用户消息
      if (params.image) {
        // 包含图片的消息
        messages.push({
          role: 'user',
          content: [
            { type: 'text', text: params.prompt },
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: 'image/jpeg',
                data: params.image.replace(/^data:image\/\w+;base64,/, ''),
              },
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
        `${this.config.baseUrl}/messages`,
        {
          model: this.config.model,
          messages,
          max_tokens: params.maxTokens ?? 2000,
          temperature: params.temperature ?? 0.7,
          ...(params.systemPrompt && { system: params.systemPrompt }),
        },
        {
          headers: {
            ...this.buildHeaders(),
            'anthropic-version': '2023-06-01',
          },
          timeout: 60000,
        }
      );

      const content = response.data.content[0];
      const usage = response.data.usage;

      return {
        text: content.text,
        tokens: {
          input: usage.input_tokens,
          output: usage.output_tokens,
        },
        cost: this.calculateCost(usage.input_tokens, usage.output_tokens),
      };
    } catch (error) {
      return this.handleError(error);
    }
  }

  calculateCost(inputTokens: number, outputTokens: number): number {
    const pricing = TOKEN_PRICING.claude;
    return (inputTokens * pricing.input + outputTokens * pricing.output) / 1_000_000;
  }
}
