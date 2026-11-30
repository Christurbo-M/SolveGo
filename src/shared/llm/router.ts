/**
 * LLM Router - 管理和路由不同的 LLM Provider
 */

import type { ILLMProvider, LLMProviderConfig, LLMRequestParams, LLMProviderResponse } from './types';
import type { LLMProviderType } from '../types';
import { OpenAIProvider } from './providers/openai';
import { ClaudeProvider } from './providers/claude';
import { DeepSeekProvider } from './providers/deepseek';
import { OllamaProvider } from './providers/ollama';

export class LLMRouter {
  private providers: Map<LLMProviderType, ILLMProvider> = new Map();
  private activeProvider: LLMProviderType = 'deepseek';

  /**
   * 初始化 Router
   */
  constructor(configs: Record<LLMProviderType, LLMProviderConfig>) {
    // 注册所有 Provider
    this.providers.set('openai', new OpenAIProvider(configs.openai));
    this.providers.set('claude', new ClaudeProvider(configs.claude));
    this.providers.set('deepseek', new DeepSeekProvider(configs.deepseek));
    this.providers.set('ollama', new OllamaProvider(configs.ollama));
  }

  /**
   * 获取当前激活的 Provider
   */
  getActiveProvider(): ILLMProvider | undefined {
    return this.providers.get(this.activeProvider);
  }

  /**
   * 获取指定的 Provider
   */
  getProvider(type: LLMProviderType): ILLMProvider | undefined {
    return this.providers.get(type);
  }

  /**
   * 切换活跃的 Provider
   */
  switchProvider(type: LLMProviderType): boolean {
    if (!this.providers.has(type)) {
      return false;
    }

    const provider = this.providers.get(type);
    if (!provider?.validateConfig()) {
      return false;
    }

    this.activeProvider = type;
    return true;
  }

  /**
   * 更新 Provider 配置
   */
  updateProviderConfig(type: LLMProviderType, config: Partial<LLMProviderConfig>): void {
    const provider = this.providers.get(type);
    if (provider) {
      Object.assign(provider.config, config);
    }
  }

  /**
   * 发送请求到当前激活的 Provider
   */
  async sendRequest(params: LLMRequestParams): Promise<LLMProviderResponse> {
    const provider = this.getActiveProvider();

    if (!provider) {
      return {
        text: '',
        error: 'No active LLM provider',
      };
    }

    if (!provider.validateConfig()) {
      return {
        text: '',
        error: `${provider.name} provider configuration is invalid`,
      };
    }

    return provider.sendRequest(params);
  }

  /**
   * 获取所有可用的 Provider
   */
  getAvailableProviders(): LLMProviderType[] {
    return Array.from(this.providers.keys()).filter((type) => {
      const provider = this.providers.get(type);
      return provider?.validateConfig() ?? false;
    });
  }

  /**
   * 获取当前激活的 Provider 类型
   */
  getActiveProviderType(): LLMProviderType {
    return this.activeProvider;
  }
}
