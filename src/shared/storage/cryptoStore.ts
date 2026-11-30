/**
 * 加密存储模块 - 用于安全存储敏感数据 (如 API Keys)
 */

import CryptoJS from 'crypto-js';
import { STORAGE_KEYS } from '../constants';
import type { LLMConfig } from '../types';
import { logger } from '../utils/logger';

/**
 * 加密存储管理器
 */
export class CryptoStore {
  private masterPassword: string | null = null;
  private isInitialized: boolean = false;
  private readonly DEFAULT_PASSWORD = 'solvego-default-key-2024'; // 默认加密密钥

  /**
   * 自动初始化加密存储（使用默认密钥）
   */
  async autoInitialize(): Promise<boolean> {
    if (this.isInitialized) {
      return true;
    }

    try {
      // 使用默认密钥自动初始化
      this.masterPassword = this.DEFAULT_PASSWORD;
      this.isInitialized = true;
      logger.info('CryptoStore auto-initialized successfully');
      return true;
    } catch (error) {
      logger.error('Failed to auto-initialize CryptoStore:', error);
      return false;
    }
  }

  /**
   * 初始化加密存储
   * @param password 主密码（可选，不提供则使用默认密钥）
   */
  async initialize(password?: string): Promise<boolean> {
    if (!password) {
      return this.autoInitialize();
    }

    try {
      // 检查是否已设置过主密码
      const result = await chrome.storage.local.get(STORAGE_KEYS.MASTER_PASSWORD_HASH);
      const savedHash = result[STORAGE_KEYS.MASTER_PASSWORD_HASH];

      if (savedHash) {
        // 验证密码
        const passwordHash = this.hashPassword(password);
        if (passwordHash !== savedHash) {
          throw new Error('密码错误');
        }
      } else {
        // 首次设置主密码
        const passwordHash = this.hashPassword(password);
        await chrome.storage.local.set({
          [STORAGE_KEYS.MASTER_PASSWORD_HASH]: passwordHash,
        });
      }

      this.masterPassword = password;
      this.isInitialized = true;
      logger.info('CryptoStore initialized successfully');
      return true;
    } catch (error) {
      logger.error('Failed to initialize CryptoStore:', error);
      return false;
    }
  }

  /**
   * 检查是否已设置主密码
   */
  async hasPassword(): Promise<boolean> {
    const result = await chrome.storage.local.get(STORAGE_KEYS.MASTER_PASSWORD_HASH);
    return !!result[STORAGE_KEYS.MASTER_PASSWORD_HASH];
  }

  /**
   * 修改主密码
   */
  async changePassword(oldPassword: string, newPassword: string): Promise<boolean> {
    try {
      // 验证旧密码
      const initialized = await this.initialize(oldPassword);
      if (!initialized) {
        throw new Error('旧密码错误');
      }

      // 读取所有加密数据
      const encryptedData = await this.getAllEncryptedData();

      // 用旧密码解密
      const decryptedData: Record<string, any> = {};
      for (const [key, value] of Object.entries(encryptedData)) {
        decryptedData[key] = this.decrypt(value as string, oldPassword);
      }

      // 用新密码重新加密
      const reEncryptedData: Record<string, string> = {};
      for (const [key, value] of Object.entries(decryptedData)) {
        reEncryptedData[key] = this.encrypt(JSON.stringify(value), newPassword);
      }

      // 保存新密码哈希和重新加密的数据
      const newPasswordHash = this.hashPassword(newPassword);
      await chrome.storage.local.set({
        [STORAGE_KEYS.MASTER_PASSWORD_HASH]: newPasswordHash,
        ...reEncryptedData,
      });

      this.masterPassword = newPassword;
      logger.info('Password changed successfully');
      return true;
    } catch (error) {
      logger.error('Failed to change password:', error);
      return false;
    }
  }

  /**
   * 保存 LLM 配置 (加密)
   */
  async saveLLMConfigs(configs: Record<string, LLMConfig>): Promise<void> {
    this.ensureInitialized();

    const encrypted = this.encrypt(JSON.stringify(configs), this.masterPassword!);
    await chrome.storage.local.set({
      [STORAGE_KEYS.LLM_CONFIGS]: encrypted,
    });

    logger.info('LLM configs saved successfully');
  }

  /**
   * 读取 LLM 配置 (解密)
   */
  async loadLLMConfigs(): Promise<Record<string, LLMConfig> | null> {
    this.ensureInitialized();

    const result = await chrome.storage.local.get(STORAGE_KEYS.LLM_CONFIGS);
    const encrypted = result[STORAGE_KEYS.LLM_CONFIGS];

    if (!encrypted) {
      return null;
    }

    try {
      const decrypted = this.decrypt(encrypted, this.masterPassword!);
      return JSON.parse(decrypted);
    } catch (error) {
      logger.error('Failed to decrypt LLM configs:', error);
      return null;
    }
  }

  /**
   * 删除所有加密数据
   */
  async clearAll(): Promise<void> {
    await chrome.storage.local.remove([
      STORAGE_KEYS.MASTER_PASSWORD_HASH,
      STORAGE_KEYS.LLM_CONFIGS,
    ]);

    this.masterPassword = null;
    this.isInitialized = false;
    logger.info('All encrypted data cleared');
  }

  /**
   * 加密数据
   */
  private encrypt(data: string, password: string): string {
    return CryptoJS.AES.encrypt(data, password).toString();
  }

  /**
   * 解密数据
   */
  private decrypt(encryptedData: string, password: string): string {
    const bytes = CryptoJS.AES.decrypt(encryptedData, password);
    return bytes.toString(CryptoJS.enc.Utf8);
  }

  /**
   * 生成密码哈希
   */
  private hashPassword(password: string): string {
    return CryptoJS.SHA256(password).toString();
  }

  /**
   * 确保已初始化
   */
  private ensureInitialized(): void {
    if (!this.isInitialized || !this.masterPassword) {
      throw new Error('CryptoStore not initialized. Call initialize() first.');
    }
  }

  /**
   * 获取所有加密数据
   */
  private async getAllEncryptedData(): Promise<Record<string, string>> {
    const result = await chrome.storage.local.get([STORAGE_KEYS.LLM_CONFIGS]);
    return result as Record<string, string>;
  }
}

// 单例实例
export const cryptoStore = new CryptoStore();
