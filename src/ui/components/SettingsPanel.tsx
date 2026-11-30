import { useState, useEffect } from 'react';
import type { LLMProviderType, LLMConfig, ExtensionSettings, CostStats } from '../../shared/types';
import { DEFAULT_LLM_CONFIGS } from '../../shared/constants';
import { LLMSelector } from './LLMSelector';
import { CostDisplay } from './CostDisplay';
import { KeyRecorder } from './KeyRecorder';

interface SettingsPanelProps {
  onClose?: () => void;
  className?: string;
}

export function SettingsPanel({ onClose, className = '' }: SettingsPanelProps) {
  const [settings, setSettings] = useState<ExtensionSettings | null>(null);
  const [llmConfigs, setLlmConfigs] = useState<Record<string, LLMConfig>>({});
  const [costStats, setCostStats] = useState<CostStats>({});
  const [activeTab, setActiveTab] = useState<'llm' | 'general' | 'shortcuts' | 'costs'>('llm');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  // LLM 配置表单状态
  const [editingProvider, setEditingProvider] = useState<LLMProviderType>('openai');
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [model, setModel] = useState('');

  // 快捷键编辑状态
  const [editingShortcuts, setEditingShortcuts] = useState({ screenshot: '', textSearch: '' });

  useEffect(() => {
    loadSettings();
  }, []);

  useEffect(() => {
    {
      const config = llmConfigs[editingProvider] || {};
      setApiKey(config.apiKey || '');
      setBaseUrl(config.baseUrl || DEFAULT_LLM_CONFIGS[editingProvider]?.baseUrl || '');
      setModel(config.model || DEFAULT_LLM_CONFIGS[editingProvider]?.model || '');
    }
  }, [editingProvider, llmConfigs]);

  useEffect(() => {
    if (settings) {
      setEditingShortcuts(settings.shortcuts);
    }
  }, [settings]);

  const loadSettings = async () => {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'GET_CONFIG',
        id: `${Date.now()}`,
        timestamp: Date.now(),
      });

      if (!response?.success) throw new Error(response?.error || '无法读取配置');
      {
        setSettings(response.settings || {});
        setLlmConfigs(response.llmConfigs || {});
        setCostStats(response.costStats || {});
      }
    } catch (error) {
      setSaveMessage(String(error));
    }
  };

  const clearCostStats = async () => {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'CLEAR_COST_STATS',
        id: `${Date.now()}`,
        timestamp: Date.now(),
      });
      if (!response?.success) throw new Error(response?.error || '清空失败');
      setCostStats({});
      setSaveMessage('成本统计已清空');
      setTimeout(() => setSaveMessage(''), 2000);
    } catch (error) {
      setSaveMessage('清空失败，请重试');
      console.error('Failed to clear cost stats:', error);
    }
  };

  const saveLLMConfig = async () => {
    setIsSaving(true);
    setSaveMessage('');

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'SET_LLM_CONFIG',
        id: `${Date.now()}`,
        timestamp: Date.now(),
        data: {
          provider: editingProvider,
          config: {
            provider: editingProvider,
            apiKey: apiKey.trim(),
            baseUrl: baseUrl.trim().replace(/\/+$/, '') || DEFAULT_LLM_CONFIGS[editingProvider].baseUrl,
            model: model.trim() || DEFAULT_LLM_CONFIGS[editingProvider].model,
            enabled: true,
          },
        },
      });

      if (!response?.success) throw new Error(response?.error || '保存失败');
      setSaveMessage('保存成功！');
      await loadSettings();

      setTimeout(() => setSaveMessage(''), 2000);
    } catch (error) {
      setSaveMessage(`保存失败：${String(error)}`);
      console.error('Failed to save LLM config:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const saveGeneralSettings = async () => {
    if (!settings) return;

    setIsSaving(true);
    setSaveMessage('');

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'SET_CONFIG',
        id: `${Date.now()}`,
        timestamp: Date.now(),
        data: { settings },
      });

      if (!response?.success) throw new Error(response?.error || '保存失败');
      setSaveMessage('保存成功！');
      setTimeout(() => setSaveMessage(''), 2000);
    } catch (error) {
      setSaveMessage(`保存失败：${String(error)}`);
      console.error('Failed to save settings:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const saveShortcuts = async () => {
    if (!settings) return;

    setIsSaving(true);
    setSaveMessage('');

    try {
      const updatedSettings = {
        ...settings,
        shortcuts: editingShortcuts,
      };

      const response = await chrome.runtime.sendMessage({
        type: 'SET_CONFIG',
        id: `${Date.now()}`,
        timestamp: Date.now(),
        data: { settings: updatedSettings },
      });

      if (!response?.success) throw new Error(response?.error || '保存失败');
      setSettings(updatedSettings);
      setSaveMessage('快捷键保存成功！');
      setTimeout(() => setSaveMessage(''), 2000);
    } catch (error) {
      setSaveMessage(`保存失败：${String(error)}`);
      console.error('Failed to save shortcuts:', error);
    } finally {
      setIsSaving(false);
    }
  };

  if (!settings && saveMessage) return <p role="alert">{saveMessage}</p>;
  if (!settings) {
    return (
      <div className={`settings-panel flex items-center justify-center p-8 ${className}`}>
        <svg
          className="animate-spin h-8 w-8 text-accent-primary"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      </div>
    );
  }

  return (
    <div className={`settings-panel flex flex-col h-full ${className}`}>
      {/* Header */}
      <div className="p-4 border-b border-primary flex items-center justify-between">
        <h2 className="text-lg font-semibold text-primary">设置</h2>
        {onClose && (
          <button
            onClick={onClose}
            className="p-2 hover:bg-hover rounded transition-colors"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 text-secondary"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-primary overflow-x-auto">
        <button
          onClick={() => setActiveTab('llm')}
          className={`px-4 py-3 font-medium transition-colors whitespace-nowrap ${
            activeTab === 'llm'
              ? 'text-accent-primary border-b-2 border-accent-primary'
              : 'text-secondary hover:text-primary'
          }`}
        >
          AI 模型
        </button>
        <button
          onClick={() => setActiveTab('general')}
          className={`px-4 py-3 font-medium transition-colors whitespace-nowrap ${
            activeTab === 'general'
              ? 'text-accent-primary border-b-2 border-accent-primary'
              : 'text-secondary hover:text-primary'
          }`}
        >
          通用设置
        </button>
        <button
          onClick={() => setActiveTab('shortcuts')}
          className={`px-4 py-3 font-medium transition-colors whitespace-nowrap ${
            activeTab === 'shortcuts'
              ? 'text-accent-primary border-b-2 border-accent-primary'
              : 'text-secondary hover:text-primary'
          }`}
        >
          快捷键
        </button>
        <button
          onClick={() => setActiveTab('costs')}
          className={`px-4 py-3 font-medium transition-colors whitespace-nowrap ${
            activeTab === 'costs'
              ? 'text-accent-primary border-b-2 border-accent-primary'
              : 'text-secondary hover:text-primary'
          }`}
        >
          成本统计
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* LLM Settings */}
        {activeTab === 'llm' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-medium text-primary mb-3">选择 AI 模型</h3>
              <LLMSelector
                value={settings.activeLLM}
                onChange={(provider) => {
                  setSettings({ ...settings, activeLLM: provider });
                }}
              />
            </div>

            <div className="border-t border-primary pt-6">
              <h3 className="text-sm font-medium text-primary mb-3">配置 API 密钥</h3>

              {/* Provider Selector */}
              <div className="mb-4">
                <label className="text-sm text-secondary mb-2 block">选择服务商</label>
                <select
                  value={editingProvider}
                  onChange={(e) => setEditingProvider(e.target.value as LLMProviderType)}
                  className="w-full input"
                >
                  <option value="openai">OpenAI</option>
                  <option value="claude">Claude (Anthropic)</option>
                  <option value="deepseek">DeepSeek</option>
                  <option value="ollama">Ollama (本地)</option>
                </select>
              </div>

              {/* API Key */}
              <div className="mb-4">
                <label className="text-sm text-secondary mb-2 block">API Key</label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="输入 API Key"
                  className="w-full input"
                />
              </div>

              {/* Base URL (Optional) */}
              <div className="mb-4">
                <label className="text-sm text-secondary mb-2 block">
                  Base URL (可选)
                </label>
                <input
                  type="text"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder={DEFAULT_LLM_CONFIGS[editingProvider]?.baseUrl || ''}
                  className="w-full input"
                />
                <p className="text-xs text-tertiary mt-1">
                  留空使用默认值，支持第三方 API 中转
                </p>
              </div>

              {/* Model (Optional) */}
              <div className="mb-4">
                <label className="text-sm text-secondary mb-2 block">
                  模型名称 (可选)
                </label>
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder={DEFAULT_LLM_CONFIGS[editingProvider]?.model || ''}
                  className="w-full input"
                />
                <p className="text-xs text-tertiary mt-1">
                  留空使用默认模型
                </p>
              </div>

              <button
                onClick={saveLLMConfig}
                disabled={isSaving || !apiKey}
                className="btn btn-primary w-full"
              >
                {isSaving ? '保存中...' : '保存配置'}
              </button>
            </div>
          </div>
        )}

        {/* General Settings */}
        {activeTab === 'general' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-medium text-primary mb-3">自动化功能</h3>

              <div className="space-y-3">
                <label className="flex items-center justify-between p-3 bg-secondary rounded">
                  <div>
                    <div className="text-sm font-medium text-primary">自动填充答案</div>
                    <div className="text-xs text-secondary mt-1">
                      搜索后自动填充答案到题目框
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.autoFill}
                    onChange={(e) =>
                      setSettings({ ...settings, autoFill: e.target.checked })
                    }
                    className="h-5 w-5"
                  />
                </label>

                <label className="flex items-center justify-between p-3 bg-secondary rounded">
                  <div>
                    <div className="text-sm font-medium text-primary">自动播放视频</div>
                    <div className="text-xs text-secondary mt-1">
                      自动播放课程视频，完成学习任务
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.autoPlay}
                    onChange={(e) =>
                      setSettings({ ...settings, autoPlay: e.target.checked })
                    }
                    className="h-5 w-5"
                  />
                </label>
              </div>
            </div>

            <div className="border-t border-primary pt-6">
              <h3 className="text-sm font-medium text-primary mb-3">主题</h3>

              <select
                value={settings.theme}
                onChange={(e) =>
                  setSettings({ ...settings, theme: e.target.value as 'light' | 'dark' | 'auto' })
                }
                className="w-full input"
              >
                <option value="auto">跟随系统</option>
                <option value="light">浅色</option>
                <option value="dark">深色</option>
              </select>
            </div>

            <button
              onClick={saveGeneralSettings}
              disabled={isSaving}
              className="btn btn-primary w-full"
            >
              {isSaving ? '保存中...' : '保存设置'}
            </button>
          </div>
        )}

        {/* Shortcuts Settings */}
        {activeTab === 'shortcuts' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-medium text-primary mb-4">自定义快捷键</h3>

              <div className="space-y-5">
                <KeyRecorder
                  value={editingShortcuts.screenshot}
                  onChange={(key) =>
                    setEditingShortcuts({ ...editingShortcuts, screenshot: key })
                  }
                  label="截图搜索"
                  description="用快捷键快速截图并搜索题目"
                />

                <KeyRecorder
                  value={editingShortcuts.textSearch}
                  onChange={(key) =>
                    setEditingShortcuts({ ...editingShortcuts, textSearch: key })
                  }
                  label="文本搜索"
                  description="用快捷键打开文本搜索框"
                />
              </div>

              <button
                onClick={saveShortcuts}
                disabled={isSaving}
                className="btn btn-primary w-full mt-6"
              >
                {isSaving ? '保存中...' : '保存快捷键'}
              </button>

              <div className="mt-4 p-3 bg-secondary rounded text-xs text-secondary space-y-2">
                <div className="font-semibold text-primary mb-2">💡 快捷键说明：</div>
                <div>• 需要使用组合键（如 Ctrl+Shift+S）</div>
                <div>• 修饰键：Ctrl, Alt, Shift</div>
                <div>• 普通键：A-Z, 0-9, 方向键等</div>
                <div>• 修改后需要重启扩展才能生效</div>
              </div>
            </div>
          </div>
        )}

        {/* Cost Stats */}
        {activeTab === 'costs' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-primary">API 成本统计</h3>
              <button
                onClick={clearCostStats}
                className="text-xs text-error hover:text-error/80 transition-colors"
              >
                清空
              </button>
            </div>
            <CostDisplay
              costStats={costStats}
              onRefresh={loadSettings}
            />
          </div>
        )}
      </div>

      {/* Save Message */}
      {saveMessage && (
        <div
          className={`mx-4 mb-4 p-3 rounded text-sm ${
            saveMessage.includes('成功')
              ? 'bg-success/10 text-success'
              : 'bg-error/10 text-error'
          }`}
        >
          {saveMessage}
        </div>
      )}
    </div>
  );
}
