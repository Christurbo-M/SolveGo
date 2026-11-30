import { useState, useEffect } from 'react';
import type { LLMProviderType } from '../../shared/types';
import { MessageType } from '../../shared/messages';

interface LLMSelectorProps {
  value?: LLMProviderType;
  onChange?: (provider: LLMProviderType) => void;
  disabled?: boolean;
  className?: string;
}

const LLM_OPTIONS: { value: LLMProviderType; label: string; description: string }[] = [
  {
    value: 'openai',
    label: 'OpenAI GPT-4',
    description: '视觉能力最强，准确率高',
  },
  {
    value: 'claude',
    label: 'Claude 3.5',
    description: '文本理解最好，推理能力强',
  },
  {
    value: 'deepseek',
    label: 'DeepSeek',
    description: '推理能力强，成本极低',
  },
  {
    value: 'ollama',
    label: 'Ollama',
    description: '本地运行，完全免费',
  },
];

export function LLMSelector({ value, onChange, disabled, className = '' }: LLMSelectorProps) {
  const [activeLLM, setActiveLLM] = useState<LLMProviderType>(value || 'deepseek');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (value) setActiveLLM(value);
    else {
      // 从存储中获取当前激活的 LLM
      chrome.runtime.sendMessage(
        {
          type: MessageType.GET_CONFIG,
          id: `${Date.now()}`,
          timestamp: Date.now(),
        },
        (response) => {
          if (response && response.settings?.activeLLM) {
            setActiveLLM(response.settings?.activeLLM);
          }
        }
      );
    }
  }, [value]);

  const handleChange = async (provider: LLMProviderType) => {
    if (disabled || isLoading) return;

    setIsLoading(true);
    try {
      // 发送切换 LLM 的消息
      const response = await chrome.runtime.sendMessage({
        type: MessageType.LLM_SWITCH,
        id: `${Date.now()}`,
        timestamp: Date.now(),
        data: { provider },
      });

      if (!response?.success) throw new Error(response?.error || '请先保存该模型配置');
      setActiveLLM(provider);
      onChange?.(provider);
    } catch (error) {
      console.error('Failed to switch LLM:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={`llm-selector ${className}`}>
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-secondary">选择 AI 模型</label>
        <div className="grid grid-cols-2 gap-2">
          {LLM_OPTIONS.map((option) => (
            <button
              key={option.value}
              onClick={() => handleChange(option.value)}
              disabled={disabled || isLoading}
              className={`
                p-3 rounded-lg border transition-all text-left
                ${
                  activeLLM === option.value
                    ? 'border-accent-primary bg-accent-light'
                    : 'border-primary bg-primary hover:bg-hover'
                }
                ${disabled || isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
              `}
            >
              <div className="font-medium text-sm text-primary">{option.label}</div>
              <div className="text-xs text-secondary mt-1">{option.description}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
