/**
 * 平台适配器工厂
 * 负责检测当前平台并返回对应的适配器实例
 */

import { BasePlatformAdapter } from './base';
import { ChaoxingAdapter } from './chaoxing';
import { ZhihuishuAdapter } from './zhihuishu';
import { WeLearnAdapter } from './welearn';
import { logger } from '../../shared/utils/logger';

export type PlatformName = 'chaoxing' | 'zhihuishu' | 'welearn' | 'unknown';

/**
 * 平台适配器工厂类
 */
export class PlatformAdapterFactory {
  private static adapters: Map<PlatformName, BasePlatformAdapter> = new Map();

  /**
   * 检测当前平台
   */
  static detectPlatform(): PlatformName {
    const hostname = window.location.hostname.toLowerCase();

    logger.debug('Detecting platform for hostname:', hostname);

    // 超星学习通
    if (hostname.includes('chaoxing.com') || hostname.includes('chaoxing.cn')) {
      logger.info('Platform detected: Chaoxing');
      return 'chaoxing';
    }

    // 智慧树
    if (
      hostname.includes('zhihuishu.com') ||
      hostname.includes('zhihuishu.cn') ||
      hostname.includes('学堂在线')
    ) {
      logger.info('Platform detected: Zhihuishu');
      return 'zhihuishu';
    }

    // WE Learn
    if (
      hostname.includes('welearn.com') ||
      hostname.includes('welearn.cn') ||
      hostname.includes('外研在线') ||
      hostname.includes('外研社')
    ) {
      logger.info('Platform detected: WE Learn');
      return 'welearn';
    }

    logger.debug('No platform detected, returning unknown');
    return 'unknown';
  }

  /**
   * 获取对应平台的适配器
   */
  static getAdapter(platform: PlatformName): BasePlatformAdapter | null {
    // 检查缓存
    if (this.adapters.has(platform)) {
      return this.adapters.get(platform)!;
    }

    // 创建新的适配器实例
    let adapter: BasePlatformAdapter | null = null;

    switch (platform) {
      case 'chaoxing':
        adapter = new ChaoxingAdapter();
        break;
      case 'zhihuishu':
        adapter = new ZhihuishuAdapter();
        break;
      case 'welearn':
        adapter = new WeLearnAdapter();
        break;
      default:
        logger.warn(`No adapter available for platform: ${platform}`);
        return null;
    }

    // 验证适配器是否匹配当前页面
    if (adapter && adapter.isMatchCurrentPage()) {
      this.adapters.set(platform, adapter);
      logger.info(`Adapter created for platform: ${platform}`);
      return adapter;
    }

    logger.warn(`Adapter for ${platform} does not match current page`);
    return null;
  }

  /**
   * 自动检测并获取适配器
   */
  static getAdapterForCurrentPage(): BasePlatformAdapter | null {
    const platform = this.detectPlatform();
    return this.getAdapter(platform);
  }

  /**
   * 获取所有可用的平台名称
   */
  static getAvailablePlatforms(): PlatformName[] {
    return ['chaoxing', 'zhihuishu', 'welearn'];
  }

  /**
   * 清理所有适配器
   */
  static cleanup(): void {
    logger.info('Cleaning up all adapters');

    for (const adapter of this.adapters.values()) {
      try {
        adapter.cleanup();
      } catch (error) {
        logger.error('Error cleaning up adapter:', error);
      }
    }

    this.adapters.clear();
  }

  /**
   * 检查是否支持某个平台
   */
  static isSupportedPlatform(platform: string): boolean {
    return ['chaoxing', 'zhihuishu', 'welearn'].includes(platform);
  }
}

export default PlatformAdapterFactory;
