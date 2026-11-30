/**
 * 历史记录数据库 - 使用 IndexedDB 存储搜题历史
 */

import { DB_CONFIG } from '../constants';
import type { HistoryRecord } from './types';
import { logger } from '../utils/logger';

/**
 * 历史记录数据库管理器
 */
export class HistoryDB {
  private db: IDBDatabase | null = null;
  private isInitialized: boolean = false;

  /**
   * 初始化数据库
   */
  async initialize(): Promise<void> {
    if (this.isInitialized && this.db) {
      return;
    }

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_CONFIG.NAME, DB_CONFIG.VERSION);

      request.onerror = () => {
        logger.error('Failed to open IndexedDB:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        this.isInitialized = true;
        logger.info('HistoryDB initialized successfully');
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // 创建历史记录存储
        if (!db.objectStoreNames.contains(DB_CONFIG.STORES.HISTORY)) {
          const historyStore = db.createObjectStore(DB_CONFIG.STORES.HISTORY, {
            keyPath: 'id',
          });

          // 创建索引
          historyStore.createIndex('timestamp', 'timestamp', { unique: false });
          historyStore.createIndex('provider', 'provider', { unique: false });
          historyStore.createIndex('platform', 'platform', { unique: false });
          historyStore.createIndex('favorite', 'favorite', { unique: false });
        }

        // 创建收藏存储
        if (!db.objectStoreNames.contains(DB_CONFIG.STORES.FAVORITES)) {
          const favoritesStore = db.createObjectStore(DB_CONFIG.STORES.FAVORITES, {
            keyPath: 'id',
          });

          favoritesStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        logger.info('Database schema created');
      };
    });
  }

  /**
   * 添加历史记录
   */
  async addHistory(record: HistoryRecord): Promise<void> {
    await this.ensureInitialized();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([DB_CONFIG.STORES.HISTORY], 'readwrite');
      const store = transaction.objectStore(DB_CONFIG.STORES.HISTORY);
      const request = store.add(record);

      request.onsuccess = () => {
        logger.info('History record added:', record.id);
        resolve();
      };

      request.onerror = () => {
        logger.error('Failed to add history record:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 获取历史记录列表
   * @param limit 限制数量
   * @param offset 偏移量
   */
  async getHistory(limit: number = 50, offset: number = 0): Promise<HistoryRecord[]> {
    await this.ensureInitialized();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([DB_CONFIG.STORES.HISTORY], 'readonly');
      const store = transaction.objectStore(DB_CONFIG.STORES.HISTORY);
      const index = store.index('timestamp');
      const request = index.openCursor(null, 'prev'); // 降序

      const results: HistoryRecord[] = [];
      let skipped = 0;

      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest).result;

        if (cursor) {
          if (skipped < offset) {
            skipped++;
            cursor.continue();
          } else if (results.length < limit) {
            results.push(cursor.value);
            cursor.continue();
          } else {
            resolve(results);
          }
        } else {
          resolve(results);
        }
      };

      request.onerror = () => {
        logger.error('Failed to get history:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 搜索历史记录
   */
  async searchHistory(query: string): Promise<HistoryRecord[]> {
    await this.ensureInitialized();

    const allHistory = await this.getHistory(1000); // 获取更多记录用于搜索

    return allHistory.filter((record) => {
      const searchText = `${record.question} ${record.answer}`.toLowerCase();
      return searchText.includes(query.toLowerCase());
    });
  }

  /**
   * 根据 ID 获取历史记录
   */
  async getHistoryById(id: string): Promise<HistoryRecord | null> {
    await this.ensureInitialized();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([DB_CONFIG.STORES.HISTORY], 'readonly');
      const store = transaction.objectStore(DB_CONFIG.STORES.HISTORY);
      const request = store.get(id);

      request.onsuccess = () => {
        resolve(request.result || null);
      };

      request.onerror = () => {
        logger.error('Failed to get history by id:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 更新历史记录
   */
  async updateHistory(record: HistoryRecord): Promise<void> {
    await this.ensureInitialized();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([DB_CONFIG.STORES.HISTORY], 'readwrite');
      const store = transaction.objectStore(DB_CONFIG.STORES.HISTORY);
      const request = store.put(record);

      request.onsuccess = () => {
        logger.info('History record updated:', record.id);
        resolve();
      };

      request.onerror = () => {
        logger.error('Failed to update history record:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 删除历史记录
   */
  async deleteHistory(id: string): Promise<void> {
    await this.ensureInitialized();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([DB_CONFIG.STORES.HISTORY], 'readwrite');
      const store = transaction.objectStore(DB_CONFIG.STORES.HISTORY);
      const request = store.delete(id);

      request.onsuccess = () => {
        logger.info('History record deleted:', id);
        resolve();
      };

      request.onerror = () => {
        logger.error('Failed to delete history record:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 清空所有历史记录
   */
  async clearHistory(): Promise<void> {
    await this.ensureInitialized();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([DB_CONFIG.STORES.HISTORY], 'readwrite');
      const store = transaction.objectStore(DB_CONFIG.STORES.HISTORY);
      const request = store.clear();

      request.onsuccess = () => {
        logger.info('All history cleared');
        resolve();
      };

      request.onerror = () => {
        logger.error('Failed to clear history:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 切换收藏状态
   */
  async toggleFavorite(id: string): Promise<boolean> {
    const record = await this.getHistoryById(id);
    if (!record) {
      throw new Error('History record not found');
    }

    record.favorite = !record.favorite;
    await this.updateHistory(record);

    return record.favorite;
  }

  /**
   * 获取收藏列表
   */
  async getFavorites(): Promise<HistoryRecord[]> {
    await this.ensureInitialized();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([DB_CONFIG.STORES.HISTORY], 'readonly');
      const store = transaction.objectStore(DB_CONFIG.STORES.HISTORY);
      const index = store.index('favorite');
      const request = index.getAll(IDBKeyRange.only(true));

      request.onsuccess = () => {
        const results = request.result || [];
        // 按时间降序排序
        results.sort((a, b) => b.timestamp - a.timestamp);
        resolve(results);
      };

      request.onerror = () => {
        logger.error('Failed to get favorites:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 添加标签
   */
  async addTag(id: string, tag: string): Promise<void> {
    const record = await this.getHistoryById(id);
    if (!record) {
      throw new Error('History record not found');
    }

    if (!record.tags) {
      record.tags = [];
    }

    if (!record.tags.includes(tag)) {
      record.tags.push(tag);
      await this.updateHistory(record);
    }
  }

  /**
   * 移除标签
   */
  async removeTag(id: string, tag: string): Promise<void> {
    const record = await this.getHistoryById(id);
    if (!record) {
      throw new Error('History record not found');
    }

    if (record.tags) {
      record.tags = record.tags.filter((t) => t !== tag);
      await this.updateHistory(record);
    }
  }

  /**
   * 添加笔记
   */
  async addNote(id: string, note: string): Promise<void> {
    const record = await this.getHistoryById(id);
    if (!record) {
      throw new Error('History record not found');
    }

    record.notes = note;
    await this.updateHistory(record);
  }

  /**
   * 获取统计信息
   */
  async getStats(): Promise<{
    total: number;
    favorites: number;
    byProvider: Record<string, number>;
  }> {
    await this.ensureInitialized();

    const allHistory = await this.getHistory(10000); // 获取所有记录

    const stats = {
      total: allHistory.length,
      favorites: allHistory.filter((r) => r.favorite).length,
      byProvider: {} as Record<string, number>,
    };

    allHistory.forEach((record) => {
      const provider = record.provider || 'unknown';
      stats.byProvider[provider] = (stats.byProvider[provider] || 0) + 1;
    });

    return stats;
  }

  /**
   * 确保数据库已初始化
   */
  private async ensureInitialized(): Promise<void> {
    if (!this.isInitialized || !this.db) {
      await this.initialize();
    }
  }

  /**
   * 关闭数据库连接
   */
  close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
      this.isInitialized = false;
      logger.info('HistoryDB closed');
    }
  }
}

// 单例实例
export const historyDB = new HistoryDB();
