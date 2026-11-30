/**
 * SettingsManager 单元测试
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SettingsManager } from '../settingsManager';
import type { ExtensionSettings } from '../../types';

// Mock Chrome Storage API
const mockStorage = {
  local: {
    get: vi.fn(),
    set: vi.fn(),
    remove: vi.fn(),
  },
};

(globalThis as any).chrome = {
  storage: mockStorage,
};

describe('SettingsManager', () => {
  let settingsManager: SettingsManager;

  beforeEach(() => {
    settingsManager = new SettingsManager();
    vi.clearAllMocks();
  });

  describe('initialize', () => {
    it('should initialize with default settings when none exist', async () => {
      mockStorage.local.get.mockResolvedValue({});

      await settingsManager.initialize();
      const settings = await settingsManager.getSettings();

      expect(settings.activeLLM).toBe('deepseek');
      expect(settings.autoFill).toBe(false);
      expect(settings.autoPlay).toBe(false);
      expect(mockStorage.local.set).toHaveBeenCalled();
    });

    it('should load existing settings', async () => {
      const existingSettings: ExtensionSettings = {
        activeLLM: 'openai',
        autoFill: true,
        autoPlay: true,
        shortcuts: {
          screenshot: 'Alt+Shift+X',
          textSearch: 'Alt+Shift+Y',
        },
        theme: 'dark',
      };

      mockStorage.local.get.mockResolvedValue({
        extensionSettings: existingSettings,
      });

      await settingsManager.initialize();
      const settings = await settingsManager.getSettings();

      expect(settings).toEqual(existingSettings);
    });
  });

  describe('saveSettings', () => {
    it('should save settings to storage', async () => {
      mockStorage.local.get.mockResolvedValue({});
      await settingsManager.initialize();

      const newSettings: ExtensionSettings = {
        activeLLM: 'claude',
        autoFill: true,
        autoPlay: false,
        shortcuts: {
          screenshot: 'Alt+S',
          textSearch: 'Alt+F',
        },
        theme: 'light',
      };

      await settingsManager.saveSettings(newSettings);

      expect(mockStorage.local.set).toHaveBeenCalledWith(
        expect.objectContaining({
          extensionSettings: newSettings,
        })
      );
    });
  });

  describe('updateSettings', () => {
    it('should update partial settings', async () => {
      mockStorage.local.get.mockResolvedValue({});
      await settingsManager.initialize();

      await settingsManager.updateSettings({ activeLLM: 'claude' });
      const settings = await settingsManager.getSettings();

      expect(settings.activeLLM).toBe('claude');
      expect(settings.autoFill).toBe(false); // unchanged
    });
  });

  describe('getActiveLLM and setActiveLLM', () => {
    it('should get and set active LLM', async () => {
      mockStorage.local.get.mockResolvedValue({});
      await settingsManager.initialize();

      const initialLLM = await settingsManager.getActiveLLM();
      expect(initialLLM).toBe('deepseek');

      await settingsManager.setActiveLLM('openai');
      const updatedLLM = await settingsManager.getActiveLLM();

      expect(updatedLLM).toBe('openai');
    });
  });

  describe('autoFill and autoPlay', () => {
    beforeEach(async () => {
      mockStorage.local.get.mockResolvedValue({});
      await settingsManager.initialize();
    });

    it('should get and set autoFill', async () => {
      expect(await settingsManager.getAutoFill()).toBe(false);

      await settingsManager.setAutoFill(true);
      expect(await settingsManager.getAutoFill()).toBe(true);
    });

    it('should get and set autoPlay', async () => {
      expect(await settingsManager.getAutoPlay()).toBe(false);

      await settingsManager.setAutoPlay(true);
      expect(await settingsManager.getAutoPlay()).toBe(true);
    });
  });

  describe('shortcuts', () => {
    beforeEach(async () => {
      mockStorage.local.get.mockResolvedValue({});
      await settingsManager.initialize();
    });

    it('should get shortcuts', async () => {
      const shortcuts = await settingsManager.getShortcuts();

      expect(shortcuts.screenshot).toBe('Alt+Shift+S');
      expect(shortcuts.textSearch).toBe('Alt+Shift+F');
    });

    it('should update shortcuts', async () => {
      await settingsManager.updateShortcuts({ screenshot: 'Ctrl+S' });
      const shortcuts = await settingsManager.getShortcuts();

      expect(shortcuts.screenshot).toBe('Ctrl+S');
      expect(shortcuts.textSearch).toBe('Alt+Shift+F'); // unchanged
    });
  });

  describe('theme', () => {
    beforeEach(async () => {
      mockStorage.local.get.mockResolvedValue({});
      await settingsManager.initialize();
    });

    it('should get and set theme', async () => {
      expect(await settingsManager.getTheme()).toBe('auto');

      await settingsManager.setTheme('dark');
      expect(await settingsManager.getTheme()).toBe('dark');
    });
  });

  describe('resetToDefaults', () => {
    it('should reset to default settings', async () => {
      mockStorage.local.get.mockResolvedValue({});
      await settingsManager.initialize();

      await settingsManager.updateSettings({ activeLLM: 'openai', autoFill: true });
      await settingsManager.resetToDefaults();

      const settings = await settingsManager.getSettings();
      expect(settings.activeLLM).toBe('deepseek');
      expect(settings.autoFill).toBe(false);
    });
  });

  describe('export and import settings', () => {
    beforeEach(async () => {
      mockStorage.local.get.mockResolvedValue({});
      await settingsManager.initialize();
    });

    it('should export settings as JSON', async () => {
      const json = await settingsManager.exportSettings();
      const parsed = JSON.parse(json);

      expect(parsed.activeLLM).toBe('deepseek');
    });

    it('should import valid settings', async () => {
      const settingsToImport: ExtensionSettings = {
        activeLLM: 'claude',
        autoFill: true,
        autoPlay: true,
        shortcuts: {
          screenshot: 'Ctrl+S',
          textSearch: 'Ctrl+F',
        },
        theme: 'dark',
      };

      await settingsManager.importSettings(JSON.stringify(settingsToImport));
      const settings = await settingsManager.getSettings();

      expect(settings).toEqual(settingsToImport);
    });

    it('should reject invalid settings format', async () => {
      const invalidSettings = JSON.stringify({ foo: 'bar' });

      await expect(settingsManager.importSettings(invalidSettings)).rejects.toThrow();
    });
  });

  describe('cost stats', () => {
    beforeEach(async () => {
      mockStorage.local.get.mockResolvedValue({});
      await settingsManager.initialize();
    });

    it('should get empty cost stats initially', async () => {
      mockStorage.local.get.mockResolvedValue({});
      const stats = await settingsManager.getCostStats();

      expect(stats).toEqual({});
    });

    it('should update cost stats', async () => {
      await settingsManager.updateCostStats('openai', 1000, 0.05);

      mockStorage.local.get.mockResolvedValue({
        costStats: {
          openai: {
            totalTokens: 1000,
            totalCost: 0.05,
            requestCount: 1,
          },
        },
      });

      const stats = await settingsManager.getCostStats();
      expect(stats.openai.totalTokens).toBe(1000);
      expect(stats.openai.totalCost).toBe(0.05);
      expect(stats.openai.requestCount).toBe(1);
    });

    it('should accumulate cost stats', async () => {
      mockStorage.local.get.mockResolvedValue({
        costStats: {
          openai: {
            totalTokens: 1000,
            totalCost: 0.05,
            requestCount: 1,
          },
        },
      });

      await settingsManager.updateCostStats('openai', 500, 0.025);

      expect(mockStorage.local.set).toHaveBeenCalledWith(
        expect.objectContaining({
          costStats: expect.objectContaining({
            openai: expect.objectContaining({
              totalTokens: 1500,
              totalCost: 0.075,
              requestCount: 2,
            }),
          }),
        })
      );
    });

    it('should clear cost stats', async () => {
      await settingsManager.clearCostStats();

      expect(mockStorage.local.remove).toHaveBeenCalledWith('costStats');
    });
  });
});
