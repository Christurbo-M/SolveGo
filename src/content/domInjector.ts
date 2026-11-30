/**
 * DOM 注入器
 * 负责将侧边栏 UI 注入到页面中
 */

import { logger } from '../shared/utils/logger';

export interface SidebarOptions {
  position?: 'right' | 'left';
  width?: number;
  zIndex?: number;
}

export class DOMInjector {
  private sidebarContainer: HTMLElement | null = null;
  private readonly defaultOptions: Required<SidebarOptions> = {
    position: 'right',
    width: 400,
    zIndex: 999999,
  };

  /**
   * 创建并注入侧边栏容器
   */
  injectSidebar(options: SidebarOptions = {}): HTMLElement {
    const finalOptions = { ...this.defaultOptions, ...options };

    // 检查是否已经存在
    if (this.sidebarContainer) {
      logger.debug('Sidebar already exists');
      return this.sidebarContainer;
    }

    try {
      // 创建侧边栏容器
      const container = document.createElement('div');
      container.id = 'solvego-sidebar';
      container.style.cssText = `
        position: fixed;
        ${finalOptions.position}: 0;
        top: 0;
        width: ${finalOptions.width}px;
        height: 100vh;
        background: white;
        box-shadow: -2px 0 8px rgba(0, 0, 0, 0.15);
        z-index: ${finalOptions.zIndex};
        overflow: hidden;
        display: flex;
        flex-direction: column;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      `;

      // 创建侧边栏内容容器
      const content = document.createElement('div');
      content.id = 'solvego-sidebar-content';
      content.style.cssText = `
        flex: 1;
        overflow-y: auto;
        overflow-x: hidden;
      `;

      container.appendChild(content);

      // 创建控制栏（关闭按钮等）
      const controlBar = this.createControlBar();
      container.insertBefore(controlBar, content);

      // 添加到页面
      document.body.appendChild(container);

      this.sidebarContainer = container;
      logger.info('Sidebar injected successfully', {
        position: finalOptions.position,
        width: finalOptions.width,
      });

      return container;
    } catch (error) {
      logger.error('Failed to inject sidebar:', error);
      throw error;
    }
  }

  /**
   * 创建控制栏
   */
  private createControlBar(): HTMLElement {
    const controlBar = document.createElement('div');
    controlBar.id = 'solvego-control-bar';
    controlBar.style.cssText = `
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 16px;
      border-bottom: 1px solid #e5e7eb;
      background: #f9fafb;
      min-height: 44px;
    `;

    // 标题
    const title = document.createElement('div');
    title.textContent = 'SolveGo';
    title.style.cssText = `
      font-weight: 600;
      font-size: 14px;
      color: #1f2937;
    `;

    // 关闭按钮
    const closeBtn = document.createElement('button');
    closeBtn.textContent = '✕';
    closeBtn.style.cssText = `
      background: none;
      border: none;
      font-size: 18px;
      color: #6b7280;
      cursor: pointer;
      padding: 4px 8px;
      border-radius: 4px;
      transition: all 0.2s ease;
    `;

    closeBtn.addEventListener('mouseover', () => {
      closeBtn.style.backgroundColor = '#e5e7eb';
    });

    closeBtn.addEventListener('mouseout', () => {
      closeBtn.style.backgroundColor = 'transparent';
    });

    closeBtn.addEventListener('click', () => {
      this.removeSidebar();
    });

    controlBar.appendChild(title);
    controlBar.appendChild(closeBtn);

    return controlBar;
  }

  /**
   * 获取侧边栏内容容器
   */
  getContentContainer(): HTMLElement | null {
    return document.getElementById('solvego-sidebar-content');
  }

  /**
   * 设置侧边栏内容
   */
  setContent(html: string): void {
    const container = this.getContentContainer();

    if (!container) {
      logger.warn('Sidebar content container not found');
      return;
    }

    container.innerHTML = html;
  }

  /**
   * 添加内容到侧边栏
   */
  appendContent(element: HTMLElement): void {
    const container = this.getContentContainer();

    if (!container) {
      logger.warn('Sidebar content container not found');
      return;
    }

    container.appendChild(element);
  }

  /**
   * 清空侧边栏内容
   */
  clearContent(): void {
    const container = this.getContentContainer();

    if (container) {
      container.innerHTML = '';
    }
  }

  /**
   * 显示侧边栏
   */
  showSidebar(): void {
    if (this.sidebarContainer) {
      this.sidebarContainer.style.display = 'flex';
      logger.debug('Sidebar shown');
    }
  }

  /**
   * 隐藏侧边栏
   */
  hideSidebar(): void {
    if (this.sidebarContainer) {
      this.sidebarContainer.style.display = 'none';
      logger.debug('Sidebar hidden');
    }
  }

  /**
   * 切换侧边栏显示状态
   */
  toggleSidebar(): void {
    if (this.sidebarContainer) {
      const isVisible = this.sidebarContainer.style.display !== 'none';
      if (isVisible) {
        this.hideSidebar();
      } else {
        this.showSidebar();
      }
    }
  }

  /**
   * 移除侧边栏
   */
  removeSidebar(): void {
    if (this.sidebarContainer) {
      this.sidebarContainer.remove();
      this.sidebarContainer = null;
      logger.info('Sidebar removed');
    }
  }

  /**
   * 检查侧边栏是否存在
   */
  sidebarExists(): boolean {
    return this.sidebarContainer !== null && document.body.contains(this.sidebarContainer);
  }

  /**
   * 创建加载状态 HTML
   */
  createLoadingHTML(): string {
    return `
      <div style="
        display: flex;
        justify-content: center;
        align-items: center;
        height: 200px;
        color: #6b7280;
      ">
        <div style="
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
        ">
          <div style="
            width: 32px;
            height: 32px;
            border: 3px solid #e5e7eb;
            border-top-color: #3b82f6;
            border-radius: 50%;
            animation: spin 1s linear infinite;
          "></div>
          <div style="font-size: 14px;">加载中...</div>
        </div>
        <style>
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        </style>
      </div>
    `;
  }

  /**
   * 创建错误状态 HTML
   */
  createErrorHTML(message: string): string {
    return `
      <div style="
        display: flex;
        justify-content: center;
        align-items: center;
        height: 200px;
        padding: 16px;
      ">
        <div style="
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          text-align: center;
        ">
          <div style="
            font-size: 32px;
            color: #ef4444;
          ">⚠️</div>
          <div style="
            font-size: 14px;
            color: #6b7280;
            line-height: 1.5;
          ">${message}</div>
          <button onclick="location.reload()" style="
            margin-top: 8px;
            padding: 6px 12px;
            background: #3b82f6;
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 12px;
          ">重试</button>
        </div>
      </div>
    `;
  }

  /**
   * 创建空状态 HTML
   */
  createEmptyHTML(message: string = '暂无内容'): string {
    return `
      <div style="
        display: flex;
        justify-content: center;
        align-items: center;
        height: 200px;
        color: #9ca3af;
      ">
        <div style="text-align: center;">
          <div style="font-size: 32px; margin-bottom: 8px;">📭</div>
          <div>${message}</div>
        </div>
      </div>
    `;
  }
}

export const domInjector = new DOMInjector();
