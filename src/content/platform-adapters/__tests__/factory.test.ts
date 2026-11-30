/**
 * 平台适配器工厂测试
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { PlatformAdapterFactory } from '../factory';

describe('PlatformAdapterFactory', () => {
  describe('Platform Detection', () => {
    beforeEach(() => {
      // 重置适配器缓存
      PlatformAdapterFactory.cleanup();
    });

    afterEach(() => {
      PlatformAdapterFactory.cleanup();
    });

    it('should detect chaoxing platform', () => {
      Object.defineProperty(window, 'location', {
        value: { hostname: 'chaoxing.com' },
        configurable: true,
      });
      const platform = PlatformAdapterFactory.detectPlatform();
      expect(platform).toBe('chaoxing');
    });

    it('should detect zhihuishu platform', () => {
      Object.defineProperty(window, 'location', {
        value: { hostname: 'zhihuishu.com' },
        configurable: true,
      });
      const platform = PlatformAdapterFactory.detectPlatform();
      expect(platform).toBe('zhihuishu');
    });

    it('should detect welearn platform', () => {
      Object.defineProperty(window, 'location', {
        value: { hostname: 'welearn.com' },
        configurable: true,
      });
      const platform = PlatformAdapterFactory.detectPlatform();
      expect(platform).toBe('welearn');
    });

    it('should return unknown for unsupported platforms', () => {
      Object.defineProperty(window, 'location', {
        value: { hostname: 'unknown.com' },
        configurable: true,
      });
      const platform = PlatformAdapterFactory.detectPlatform();
      expect(platform).toBe('unknown');
    });
  });

  describe('Adapter Creation', () => {
    beforeEach(() => {
      // 为每个测试设置对应的域名
      Object.defineProperty(window, 'location', {
        value: { hostname: 'chaoxing.com' },
        configurable: true,
      });
      PlatformAdapterFactory.cleanup();
    });

    afterEach(() => {
      PlatformAdapterFactory.cleanup();
    });

    it('should create chaoxing adapter', () => {
      const adapter = PlatformAdapterFactory.getAdapter('chaoxing');
      expect(adapter).not.toBeNull();
      expect(adapter?.platformName).toContain('Chaoxing');
    });

    it('should return null for unknown platform', () => {
      const adapter = PlatformAdapterFactory.getAdapter('unknown');
      expect(adapter).toBeNull();
    });

    it('should cache adapter instances', () => {
      const adapter1 = PlatformAdapterFactory.getAdapter('chaoxing');
      const adapter2 = PlatformAdapterFactory.getAdapter('chaoxing');
      expect(adapter1).toBe(adapter2);
    });
  });

  describe('Available Platforms', () => {
    it('should list all available platforms', () => {
      const platforms = PlatformAdapterFactory.getAvailablePlatforms();
      expect(platforms).toContain('chaoxing');
      expect(platforms).toContain('zhihuishu');
      expect(platforms).toContain('welearn');
    });
  });
});
