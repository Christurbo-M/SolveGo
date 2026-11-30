/**
 * 设置管理器 - 管理扩展的全局设置
 */

import { STORAGE_KEYS } from '../constants';
import type { ExtensionSettings, LLMProviderType, CostStats } from '../types';
import { logger } from '../utils/logger';

/**
 * 默认设置
 */
const DEFAULT_SETTINGS: ExtensionSettings = {
  activeLLM: 'deepseek',
  autoFill: false,
  autoPlay: false,
  shortcuts: {
    screenshot: 'Alt+Shift+S',
    textSearch: 'Alt+Shift+F',
  },
  theme: 'auto',
};

/**
 * 设置管理器
 */
export class SettingsManager {
  private settings: ExtensionSettings | null = null;
  private isInitialized: boolean = false;

  /**
   * 初始化设置管理器
   */
  async initialize(): Promise<void> {
    if (this.isInitialized && this.settings) {
      return;
    }

    try {
      const result = await chrome.storage.local.get(STORAGE_KEYS.EXTENSION_SETTINGS);
      const savedSettings = result[STORAGE_KEYS.EXTENSION_SETTINGS];

      if (savedSettings) {
        this.settings = { ...DEFAULT_SETTINGS, ...savedSettings };
      } else {
        this.settings = { ...DEFAULT_SETTINGS };
        await chrome.storage.local.set({
          [STORAGE_KEYS.EXTENSION_SETTINGS]: this.settings,
        });
      }

      this.isInitialized = true;
      logger.info('SettingsManager initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize SettingsManager:', error);
      this.settings = { ...DEFAULT_SETTINGS };
    }
  }

  /**
   * 获取所有设置
   */
  async getSettings(): Promise<ExtensionSettings> {
    await this.ensureInitialized();
    return { ...this.settings! };
  }

  /**
   * 保存设置
   */
  async saveSettings(settings: ExtensionSettings): Promise<void> {
    await this.ensureInitialized();

    this.settings = { ...settings };
    await chrome.storage.local.set({
      [STORAGE_KEYS.EXTENSION_SETTINGS]: this.settings,
    });

    logger.info('Settings saved successfully');
  }

  /**
   * 更新部分设置
   */
  async updateSettings(partial: Partial<ExtensionSettings>): Promise<void> {
    await this.ensureInitialized();

    this.settings = { ...this.settings!, ...partial };
    await this.saveSettings(this.settings);
  }

  /**
   * 获取激活的 LLM
   */
  async getActiveLLM(): Promise<LLMProviderType> {
    await this.ensureInitialized();
    return this.settings!.activeLLM;
  }

  /**
   * 设置激活的 LLM
   */
  async setActiveLLM(llm: LLMProviderType): Promise<void> {
    await this.updateSettings({ activeLLM: llm });
    logger.info('Active LLM changed to:', llm);
  }

  /**
   * 获取自动填充设置
   */
  async getAutoFill(): Promise<boolean> {
    await this.ensureInitialized();
    return this.settings!.autoFill;
  }

  /**
   * 设置自动填充
   */
  async setAutoFill(enabled: boolean): Promise<void> {
    await this.updateSettings({ autoFill: enabled });
  }

  /**
   * 获取自动播放设置
   */
  async getAutoPlay(): Promise<boolean> {
    await this.ensureInitialized();
    return this.settings!.autoPlay;
  }

  /**
   * 设置自动播放
   */
  async setAutoPlay(enabled: boolean): Promise<void> {
    await this.updateSettings({ autoPlay: enabled });
  }

  /**
   * 获取快捷键设置
   */
  async getShortcuts(): Promise<{ screenshot: string; textSearch: string }> {
    await this.ensureInitialized();
    return { ...this.settings!.shortcuts };
  }

  /**
   * 验证快捷键格式
   * 快捷键必须是 "Modifier+Key" 的格式，如 "Ctrl+Shift+S"
   */
  private validateShortcut(shortcut: string): boolean {
    // 快捷键格式：至少包含一个修饰键和一个普通键
    const parts = shortcut.split('+');

    if (parts.length < 2) {
      return false;
    }

    const modifiers = ['Ctrl', 'Alt', 'Shift', 'Command'];
    const hasModifier = parts.slice(0, -1).some(p => modifiers.includes(p));
    const lastPart = parts[parts.length - 1];

    // 最后一个应该是普通键（字母、数字、特殊键等）
    const isValidKey = /^[A-Z0-9]$|^(Space|Enter|Tab|Esc|Backspace|Delete|Up|Down|Left|Right)$/.test(lastPart);

    return hasModifier && isValidKey;
  }

  /**
   * 更新快捷键并验证
   */
  async updateShortcutWithValidation(key: 'screenshot' | 'textSearch', shortcut: string): Promise<void> {
    if (!this.validateShortcut(shortcut)) {
      throw new Error('Invalid shortcut format. Must be like "Ctrl+Shift+S"');
    }

    await this.updateSettings({ shortcuts: { ...this.settings!.shortcuts, [key]: shortcut } });
  }

  /**
   * 更新快捷键（不验证）
   */
  async updateShortcuts(shortcuts: Partial<{ screenshot: string; textSearch: string }>): Promise<void> {
    await this.ensureInitialized();

    const updated = { ...this.settings!.shortcuts, ...shortcuts };
    await this.updateSettings({ shortcuts: updated });
  }

  /**
   * 获取主题设置
   */
  async getTheme(): Promise<'light' | 'dark' | 'auto'> {
    await this.ensureInitialized();
    return this.settings!.theme;
  }

  /**
   * 设置主题
   */
  async setTheme(theme: 'light' | 'dark' | 'auto'): Promise<void> {
    await this.updateSettings({ theme });
  }

  /**
   * 重置为默认设置
   */
  async resetToDefaults(): Promise<void> {
    this.settings = { ...DEFAULT_SETTINGS };
    await this.saveSettings(this.settings);
    logger.info('Settings reset to defaults');
  }

  /**
   * 导出设置
   */
  async exportSettings(): Promise<string> {
    await this.ensureInitialized();
    return JSON.stringify(this.settings, null, 2);
  }

  /**
   * 导入设置
   */
  async importSettings(json: string): Promise<void> {
    try {
      const imported = JSON.parse(json);

      // 验证导入的设置
      if (!this.validateSettings(imported)) {
        throw new Error('Invalid settings format');
      }

      await this.saveSettings(imported);
      logger.info('Settings imported successfully');
    } catch (error) {
      logger.error('Failed to import settings:', error);
      throw error;
    }
  }

  /**
   * 验证设置格式
   */
  private validateSettings(settings: any): settings is ExtensionSettings {
    return (
      settings &&
      typeof settings === 'object' &&
      typeof settings.activeLLM === 'string' &&
      typeof settings.autoFill === 'boolean' &&
      typeof settings.autoPlay === 'boolean' &&
      typeof settings.shortcuts === 'object' &&
      typeof settings.shortcuts.screenshot === 'string' &&
      typeof settings.shortcuts.textSearch === 'string' &&
      typeof settings.theme === 'string'
    );
  }

  /**
   * 获取成本统计
   */
  async getCostStats(): Promise<CostStats> {
    const result = await chrome.storage.local.get(STORAGE_KEYS.COST_STATS);
    return result[STORAGE_KEYS.COST_STATS] || {};
  }

  /**
   * 更新成本统计
   */
  async updateCostStats(provider: string, tokens: number, cost: number): Promise<void> {
    const stats = await this.getCostStats();

    if (!stats[provider]) {
      stats[provider] = {
        totalTokens: 0,
        totalCost: 0,
        requestCount: 0,
      };
    }

    stats[provider].totalTokens += tokens;
    // Avoid exposing binary floating-point artifacts in currency totals.
    stats[provider].totalCost = Number(
      (stats[provider].totalCost + cost).toFixed(12)
    );
    stats[provider].requestCount += 1;

    await chrome.storage.local.set({
      [STORAGE_KEYS.COST_STATS]: stats,
    });

    logger.info('Cost stats updated for provider:', provider);
  }

  /**
   * 清空成本统计
   */
  async clearCostStats(): Promise<void> {
    await chrome.storage.local.remove(STORAGE_KEYS.COST_STATS);
    logger.info('Cost stats cleared');
  }

  /**
   * 确保已初始化
   */
  private async ensureInitialized(): Promise<void> {
    if (!this.isInitialized || !this.settings) {
      await this.initialize();
    }
  }
}

// 单例实例
export const settingsManager = new SettingsManager();
