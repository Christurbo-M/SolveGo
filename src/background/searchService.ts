/**
 * 搜题服务 - 整合 LLM、OCR、存储的核心服务
 */

import { LLMRouter } from '../shared/llm/router';
import { historyDB } from '../shared/storage/historyDB';
import { settingsManager } from '../shared/storage/settingsManager';
import { cryptoStore } from '../shared/storage/cryptoStore';
import { PROMPT_TEMPLATES } from '../shared/utils/prompts';
import { DEFAULT_LLM_CONFIGS } from '../shared/constants';
import { logger } from '../shared/utils/logger';
import type { SearchResult, LLMConfig } from '../shared/types';

/**
 * 搜题服务类
 */
export class SearchService {
  private llmRouter: LLMRouter | null = null;
  private isInitialized: boolean = false;

  /**
   * 初始化服务
   */
  async initialize(masterPassword: string): Promise<boolean> {
    try {
      // 初始化加密存储
      const cryptoInitialized = await cryptoStore.initialize(masterPassword);
      if (!cryptoInitialized) {
        throw new Error('Failed to initialize crypto store');
      }

      // 加载 LLM 配置
      const saved = await cryptoStore.loadLLMConfigs();
      const configs = Object.fromEntries(Object.entries(DEFAULT_LLM_CONFIGS).map(([provider, defaults]) =>
        [provider, { apiKey: '', enabled: false, ...defaults, ...saved?.[provider] }]));
      this.llmRouter = new LLMRouter(configs as any);
      this.llmRouter.switchProvider(await settingsManager.getActiveLLM());

      // 初始化其他服务
      await settingsManager.initialize();
      await historyDB.initialize();

      this.isInitialized = true;
      logger.info('SearchService initialized successfully');
      return true;
    } catch (error) {
      logger.error('Failed to initialize SearchService:', error);
      return false;
    }
  }

  /**
   * 执行文本搜题
   */
  async searchText(question: string): Promise<SearchResult> {
    this.ensureInitialized();

    try {
      // 构建 prompt
      const prompt = PROMPT_TEMPLATES.textSearch(question);
      const systemPrompt = PROMPT_TEMPLATES.systemPrompt();

      // 发送 LLM 请求
      const response = await this.llmRouter!.sendRequest({
        prompt,
        systemPrompt,
      });

      if (response.error) {
        throw new Error(response.error);
      }

      // 创建搜索结果
      const result: SearchResult = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        question,
        answer: response.text,
        provider: this.llmRouter!.getActiveProviderType(),
        timestamp: Date.now(),
        tokens: response.tokens,
        cost: response.cost,
      };

      // 保存到历史记录
      await historyDB.addHistory(result);

      // 更新成本统计
      if (response.tokens && response.cost) {
        await settingsManager.updateCostStats(
          result.provider,
          response.tokens.input + response.tokens.output,
          response.cost
        );
      }

      logger.info('Text search completed successfully');
      return result;
    } catch (error) {
      logger.error('Text search failed:', error);
      throw error;
    }
  }

  /**
   * 执行图片搜题
   */
  async searchImage(imageDataUrl: string): Promise<SearchResult> {
    this.ensureInitialized();

    try {
      // 构建 prompt
      const prompt = PROMPT_TEMPLATES.imageSearch();
      const systemPrompt = PROMPT_TEMPLATES.systemPrompt();

      // 发送 LLM 请求 (带图片)
      const response = await this.llmRouter!.sendRequest({
        prompt,
        systemPrompt,
        image: imageDataUrl,
      });

      if (response.error) {
        throw new Error(response.error);
      }

      // 创建搜索结果
      const result: SearchResult = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        question: '(图片题目)',
        answer: response.text,
        provider: this.llmRouter!.getActiveProviderType(),
        timestamp: Date.now(),
        tokens: response.tokens,
        cost: response.cost,
      };

      // 保存到历史记录
      await historyDB.addHistory(result);

      // 更新成本统计
      if (response.tokens && response.cost) {
        await settingsManager.updateCostStats(
          result.provider,
          response.tokens.input + response.tokens.output,
          response.cost
        );
      }

      logger.info('Image search completed successfully');
      return result;
    } catch (error) {
      logger.error('Image search failed:', error);
      throw error;
    }
  }

  /**
   * 更新 LLM 配置
   */
  async updateLLMConfig(provider: string, config: Partial<LLMConfig>): Promise<void> {
    this.ensureInitialized();

    // 加载当前配置
    const llmConfigs = await cryptoStore.loadLLMConfigs();
    if (!llmConfigs) {
      throw new Error('No LLM configs found');
    }

    // 更新配置
    llmConfigs[provider] = {
      ...llmConfigs[provider],
      ...config,
    };

    // 保存配置
    await cryptoStore.saveLLMConfigs(llmConfigs);

    // 更新 Router
    this.llmRouter!.updateProviderConfig(provider as any, config as any);

    logger.info('LLM config updated for provider:', provider);
  }

  /**
   * 切换活跃的 LLM
   */
  async switchLLM(provider: string): Promise<boolean> {
    this.ensureInitialized();

    const success = this.llmRouter!.switchProvider(provider as any);
    if (success) {
      await settingsManager.setActiveLLM(provider as any);
      logger.info('Switched to LLM provider:', provider);
    }

    return success;
  }

  /**
   * 获取可用的 LLM 列表
   */
  getAvailableLLMs(): string[] {
    this.ensureInitialized();
    return this.llmRouter!.getAvailableProviders();
  }

  /**
   * 获取当前活跃的 LLM
   */
  getActiveLLM(): string {
    this.ensureInitialized();
    return this.llmRouter!.getActiveProviderType();
  }

  /**
   * 确保已初始化
   */
  private ensureInitialized(): void {
    if (!this.isInitialized || !this.llmRouter) {
      throw new Error('SearchService not initialized. Call initialize() first.');
    }
  }
}

// 单例实例
export const searchService = new SearchService();
