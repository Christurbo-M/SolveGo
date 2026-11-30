/**
 * CryptoStore 单元测试
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CryptoStore } from '../cryptoStore';
import type { LLMConfig } from '../../types';
import CryptoJS from 'crypto-js';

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

describe('CryptoStore', () => {
  let cryptoStore: CryptoStore;
  const testPassword = 'test-password-123';
  const testLLMConfigs: Record<string, LLMConfig> = {
    openai: {
      provider: 'openai',
      apiKey: 'sk-test-key',
      baseUrl: 'https://api.openai.com/v1',
      model: 'gpt-4o',
      enabled: true,
    },
  };

  beforeEach(() => {
    cryptoStore = new CryptoStore();
    vi.clearAllMocks();
  });

  describe('initialize', () => {
    it('should initialize with a new password', async () => {
      mockStorage.local.get.mockResolvedValue({});

      const result = await cryptoStore.initialize(testPassword);

      expect(result).toBe(true);
      expect(mockStorage.local.set).toHaveBeenCalled();
    });

    it('should validate existing password', async () => {
      const passwordHash = CryptoJS.SHA256(testPassword).toString();
      mockStorage.local.get.mockResolvedValue({
        _masterPasswordHash: passwordHash,
      });

      const result = await cryptoStore.initialize(testPassword);

      expect(result).toBe(true);
    });

    it('should reject wrong password', async () => {
      const passwordHash = CryptoJS.SHA256('different-password').toString();
      mockStorage.local.get.mockResolvedValue({
        _masterPasswordHash: passwordHash,
      });

      const result = await cryptoStore.initialize(testPassword);

      expect(result).toBe(false);
    });
  });

  describe('hasPassword', () => {
    it('should return true when password is set', async () => {
      mockStorage.local.get.mockResolvedValue({
        _masterPasswordHash: 'some-hash',
      });

      const result = await cryptoStore.hasPassword();

      expect(result).toBe(true);
    });

    it('should return false when password is not set', async () => {
      mockStorage.local.get.mockResolvedValue({});

      const result = await cryptoStore.hasPassword();

      expect(result).toBe(false);
    });
  });

  describe('saveLLMConfigs and loadLLMConfigs', () => {
    beforeEach(async () => {
      mockStorage.local.get.mockResolvedValue({});
      await cryptoStore.initialize(testPassword);
    });

    it('should save and load LLM configs', async () => {
      let savedData: any;
      mockStorage.local.set.mockImplementation((data) => {
        savedData = data;
        return Promise.resolve();
      });

      await cryptoStore.saveLLMConfigs(testLLMConfigs);

      expect(mockStorage.local.set).toHaveBeenCalled();
      expect(savedData.llmConfigs).toBeDefined();

      mockStorage.local.get.mockResolvedValue(savedData);

      const loaded = await cryptoStore.loadLLMConfigs();

      expect(loaded).toEqual(testLLMConfigs);
    });

    it('should return null when no configs exist', async () => {
      mockStorage.local.get.mockResolvedValue({});

      const result = await cryptoStore.loadLLMConfigs();

      expect(result).toBeNull();
    });
  });

  describe('changePassword', () => {
    const oldPassword = 'old-password';
    const newPassword = 'new-password';

    it('should change password and re-encrypt data', async () => {
      const oldHash = CryptoJS.SHA256(oldPassword).toString();
      let encryptedLLMConfigs: string = '';

      mockStorage.local.get.mockImplementation((keys) => {
        if (Array.isArray(keys) && keys.includes('llmConfigs')) {
          return Promise.resolve({
            llmConfigs: encryptedLLMConfigs,
          });
        }
        return Promise.resolve({
          _masterPasswordHash: oldHash,
        });
      });

      mockStorage.local.set.mockImplementation((data) => {
        if (data.llmConfigs) {
          encryptedLLMConfigs = data.llmConfigs;
        }
        return Promise.resolve();
      });

      await cryptoStore.initialize(oldPassword);
      await cryptoStore.saveLLMConfigs(testLLMConfigs);

      const result = await cryptoStore.changePassword(oldPassword, newPassword);

      expect(result).toBe(true);
      expect(mockStorage.local.set).toHaveBeenCalled();
    });

    it('should reject wrong old password', async () => {
      const oldHash = CryptoJS.SHA256(oldPassword).toString();
      mockStorage.local.get.mockResolvedValue({
        _masterPasswordHash: oldHash,
      });

      const result = await cryptoStore.changePassword('wrong-password', newPassword);

      expect(result).toBe(false);
    });
  });

  describe('clearAll', () => {
    it('should clear all encrypted data', async () => {
      mockStorage.local.get.mockResolvedValue({});
      await cryptoStore.initialize(testPassword);

      await cryptoStore.clearAll();

      expect(mockStorage.local.remove).toHaveBeenCalled();
    });
  });

  describe('encryption/decryption', () => {
    it('should encrypt and decrypt data correctly', async () => {
      mockStorage.local.get.mockResolvedValue({});
      await cryptoStore.initialize(testPassword);

      const testData = { test: 'data', nested: { value: 123 } };
      let encryptedData = '';

      mockStorage.local.set.mockImplementation((data) => {
        encryptedData = data.llmConfigs;
        return Promise.resolve();
      });

      await cryptoStore.saveLLMConfigs(testData as any);

      expect(encryptedData).toBeDefined();
      expect(encryptedData).not.toContain('data');

      mockStorage.local.get.mockResolvedValue({
        llmConfigs: encryptedData,
      });

      const decrypted = await cryptoStore.loadLLMConfigs();

      expect(decrypted).toEqual(testData);
    });
  });
});
