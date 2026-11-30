/**
 * LLM Router 测试
 */

import { describe, it, expect } from 'vitest';
import { LLMRouter } from '../router';
import type { LLMProviderConfig } from '../types';

describe('LLMRouter', () => {
  const mockConfigs: Record<string, LLMProviderConfig> = {
    openai: {
      provider: 'openai',
      apiKey: 'test-key',
      baseUrl: 'https://api.openai.com/v1',
      model: 'gpt-4o',
      enabled: true,
    },
    claude: {
      provider: 'claude',
      apiKey: 'test-key',
      baseUrl: 'https://api.anthropic.com/v1',
      model: 'claude-3-5-sonnet-20241022',
      enabled: true,
    },
    deepseek: {
      provider: 'deepseek',
      apiKey: 'test-key',
      baseUrl: 'https://api.deepseek.com/v1',
      model: 'deepseek-chat',
      enabled: true,
    },
    ollama: {
      provider: 'ollama',
      apiKey: '',
      baseUrl: 'http://localhost:11434/v1',
      model: 'llama3',
      enabled: false,
    },
  };

  it('should initialize with configs', () => {
    const router = new LLMRouter(mockConfigs as any);
    expect(router).toBeDefined();
  });

  it('should get active provider', () => {
    const router = new LLMRouter(mockConfigs as any);
    const provider = router.getActiveProvider();
    expect(provider).toBeDefined();
    expect(provider?.name).toBe('deepseek');
  });

  it('should switch provider', () => {
    const router = new LLMRouter(mockConfigs as any);
    const result = router.switchProvider('openai');
    expect(result).toBe(true);
    expect(router.getActiveProviderType()).toBe('openai');
  });

  it('should get available providers', () => {
    const router = new LLMRouter(mockConfigs as any);
    const providers = router.getAvailableProviders();
    expect(providers).toContain('openai');
    expect(providers).toContain('claude');
    expect(providers).toContain('deepseek');
    expect(providers).not.toContain('ollama'); // disabled
  });
});
