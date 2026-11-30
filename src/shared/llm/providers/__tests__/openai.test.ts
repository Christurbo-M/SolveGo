/**
 * OpenAI Provider 单元测试
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { OpenAIProvider } from '../openai';
import type { LLMProviderConfig } from '../../types';
import axios from 'axios';

vi.mock('axios');

describe('OpenAIProvider', () => {
  let provider: OpenAIProvider;
  const mockConfig: LLMProviderConfig = {
    provider: 'openai',
    apiKey: 'sk-test-key',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o',
    enabled: true,
  };

  beforeEach(() => {
    provider = new OpenAIProvider(mockConfig);
    vi.clearAllMocks();
  });

  describe('validateConfig', () => {
    it('should validate correct config', () => {
      expect(provider.validateConfig()).toBe(true);
    });

    it('should invalidate config without API key', () => {
      const invalidProvider = new OpenAIProvider({
        ...mockConfig,
        apiKey: '',
      });

      expect(invalidProvider.validateConfig()).toBe(false);
    });

    it('should invalidate disabled config', () => {
      const disabledProvider = new OpenAIProvider({
        ...mockConfig,
        enabled: false,
      });

      expect(disabledProvider.validateConfig()).toBe(false);
    });
  });

  describe('sendRequest', () => {
    it('should send text request successfully', async () => {
      const mockResponse = {
        data: {
          choices: [
            {
              message: {
                content: '这是一个测试回答',
              },
            },
          ],
          usage: {
            prompt_tokens: 100,
            completion_tokens: 50,
          },
        },
      };

      (axios.post as any).mockResolvedValue(mockResponse);

      const result = await provider.sendRequest({
        prompt: '测试问题',
      });

      expect(result.text).toBe('这是一个测试回答');
      expect(result.tokens).toEqual({
        input: 100,
        output: 50,
      });
      expect(result.cost).toBeGreaterThan(0);
      expect(axios.post).toHaveBeenCalledWith(
        expect.stringContaining('/chat/completions'),
        expect.objectContaining({
          model: 'gpt-4o',
          messages: expect.arrayContaining([
            expect.objectContaining({
              role: 'user',
              content: '测试问题',
            }),
          ]),
        }),
        expect.any(Object)
      );
    });

    it('should send image request successfully', async () => {
      const mockResponse = {
        data: {
          choices: [
            {
              message: {
                content: '图片中显示了一道数学题',
              },
            },
          ],
          usage: {
            prompt_tokens: 200,
            completion_tokens: 100,
          },
        },
      };

      (axios.post as any).mockResolvedValue(mockResponse);

      const result = await provider.sendRequest({
        prompt: '识别这张图片中的题目',
        image: 'data:image/png;base64,iVBORw0KG...',
      });

      expect(result.text).toBe('图片中显示了一道数学题');
      expect(result.tokens?.input).toBe(200);
      expect(result.tokens?.output).toBe(100);
    });

    it('should include system prompt when provided', async () => {
      const mockResponse = {
        data: {
          choices: [{ message: { content: '回答' } }],
          usage: { prompt_tokens: 50, completion_tokens: 25 },
        },
      };

      (axios.post as any).mockResolvedValue(mockResponse);

      await provider.sendRequest({
        prompt: '问题',
        systemPrompt: '你是一个专业助手',
      });

      expect(axios.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          messages: expect.arrayContaining([
            expect.objectContaining({
              role: 'system',
              content: '你是一个专业助手',
            }),
          ]),
        }),
        expect.any(Object)
      );
    });

    it('should handle API errors', async () => {
      const error = new Error('API Error');
      (axios.post as any).mockRejectedValue(error);

      const result = await provider.sendRequest({
        prompt: '测试问题',
      });

      expect(result.text).toBe('');
      expect(result.error).toContain('API Error');
    });

    it('should return error for invalid config', async () => {
      const invalidProvider = new OpenAIProvider({
        ...mockConfig,
        apiKey: '',
      });

      const result = await invalidProvider.sendRequest({
        prompt: '测试问题',
      });

      expect(result.text).toBe('');
      expect(result.error).toContain('configuration is invalid');
    });
  });

  describe('calculateCost', () => {
    it('should calculate cost correctly', () => {
      const cost = provider.calculateCost(1000, 500);

      // OpenAI pricing: $2.5/1M input, $10/1M output
      const expectedCost = (1000 * 2.5 + 500 * 10) / 1_000_000;
      expect(cost).toBeCloseTo(expectedCost, 6);
    });

    it('should return 0 for zero tokens', () => {
      const cost = provider.calculateCost(0, 0);
      expect(cost).toBe(0);
    });
  });

  describe('buildHeaders', () => {
    it('should build correct headers with authorization', () => {
      const headers = (provider as any).buildHeaders();

      expect(headers['Content-Type']).toBe('application/json');
      expect(headers['Authorization']).toBe('Bearer sk-test-key');
    });
  });
});
