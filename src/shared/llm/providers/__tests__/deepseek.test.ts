/**
 * DeepSeek Provider 单元测试
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { DeepSeekProvider } from '../deepseek';
import type { LLMProviderConfig } from '../../types';
import axios from 'axios';

vi.mock('axios');

describe('DeepSeekProvider', () => {
  let provider: DeepSeekProvider;
  const mockConfig: LLMProviderConfig = {
    provider: 'deepseek',
    apiKey: 'sk-deepseek-test',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    enabled: true,
  };

  beforeEach(() => {
    provider = new DeepSeekProvider(mockConfig);
    vi.clearAllMocks();
  });

  describe('validateConfig', () => {
    it('should validate correct config', () => {
      expect(provider.validateConfig()).toBe(true);
    });
  });

  describe('sendRequest', () => {
    it('should send text request successfully', async () => {
      const mockResponse = {
        data: {
          choices: [
            {
              message: {
                content: 'DeepSeek 回答',
              },
            },
          ],
          usage: {
            prompt_tokens: 80,
            completion_tokens: 40,
          },
        },
      };

      (axios.post as any).mockResolvedValue(mockResponse);

      const result = await provider.sendRequest({
        prompt: '测试问题',
      });

      expect(result.text).toBe('DeepSeek 回答');
      expect(result.tokens).toEqual({
        input: 80,
        output: 40,
      });
    });

    it('should support image requests (OpenAI-compatible)', async () => {
      const mockResponse = {
        data: {
          choices: [
            {
              message: {
                content: '图片分析结果',
              },
            },
          ],
          usage: {
            prompt_tokens: 150,
            completion_tokens: 75,
          },
        },
      };

      (axios.post as any).mockResolvedValue(mockResponse);

      const result = await provider.sendRequest({
        prompt: '分析图片',
        image: 'data:image/png;base64,test',
      });

      expect(result.text).toBe('图片分析结果');
      expect(axios.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          messages: expect.arrayContaining([
            expect.objectContaining({
              role: 'user',
              content: expect.arrayContaining([
                expect.objectContaining({ type: 'text' }),
                expect.objectContaining({ type: 'image_url' }),
              ]),
            }),
          ]),
        }),
        expect.any(Object)
      );
    });
  });

  describe('calculateCost', () => {
    it('should calculate cost with DeepSeek pricing', () => {
      const cost = provider.calculateCost(1000, 500);

      // DeepSeek pricing: $0.14/1M input, $0.28/1M output
      const expectedCost = (1000 * 0.14 + 500 * 0.28) / 1_000_000;
      expect(cost).toBeCloseTo(expectedCost, 6);
    });

    it('should be much cheaper than OpenAI', () => {
      const deepseekCost = provider.calculateCost(10000, 5000);

      // Should be significantly cheaper
      expect(deepseekCost).toBeLessThan(0.01);
    });
  });
});
