/**
 * 截图搜题工具 - 负责截图捕获和处理
 */

import { logger } from '../shared/utils/logger';

/**
 * 截图工具类
 */
export class ScreenshotCapture {
  /**
   * 捕获当前标签页的截图
   */
  async captureCurrentTab(): Promise<string> {
    try {
      // 获取当前活动标签页
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (!tab.id) {
        throw new Error('No active tab found');
      }

      // 捕获可见区域
      const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId!, {
        format: 'png',
        quality: 100,
      });

      logger.info('Screenshot captured successfully');
      return dataUrl;
    } catch (error) {
      logger.error('Failed to capture screenshot:', error);
      throw error;
    }
  }

  /**
   * 捕获选定区域的截图
   * @param rect 选择区域的坐标
   */
  async captureRegion(rect: { x: number; y: number; width: number; height: number }): Promise<string> {
    try {
      // 首先捕获整个页面
      const fullScreenshot = await this.captureCurrentTab();

      // 使用 Canvas 裁剪选定区域
      const croppedImage = await this.cropImage(fullScreenshot, rect);

      logger.info('Region screenshot captured and cropped');
      return croppedImage;
    } catch (error) {
      logger.error('Failed to capture region screenshot:', error);
      throw error;
    }
  }

  /**
   * 裁剪图片
   */
  private async cropImage(
    dataUrl: string,
    rect: { x: number; y: number; width: number; height: number }
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();

      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = rect.width;
        canvas.height = rect.height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Failed to get canvas context'));
          return;
        }

        // 绘制裁剪后的图片
        ctx.drawImage(
          img,
          rect.x,
          rect.y,
          rect.width,
          rect.height,
          0,
          0,
          rect.width,
          rect.height
        );

        resolve(canvas.toDataURL('image/png'));
      };

      img.onerror = () => {
        reject(new Error('Failed to load image'));
      };

      img.src = dataUrl;
    });
  }

  /**
   * 压缩图片
   * @param dataUrl 原始图片 Data URL
   * @param maxWidth 最大宽度
   * @param quality 压缩质量 (0-1)
   */
  async compressImage(dataUrl: string, maxWidth: number = 1920, quality: number = 0.8): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();

      img.onload = () => {
        const canvas = document.createElement('canvas');

        // 计算缩放比例
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Failed to get canvas context'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };

      img.onerror = () => {
        reject(new Error('Failed to load image for compression'));
      };

      img.src = dataUrl;
    });
  }
}

// 单例实例
export const screenshotCapture = new ScreenshotCapture();
