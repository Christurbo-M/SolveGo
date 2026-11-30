import { useState, useEffect } from 'react';
import type { CostStats } from '../../shared/types';

interface CostDisplayProps {
  costStats?: CostStats;
  className?: string;
  onRefresh?: () => void;
}

export function CostDisplay({ costStats = {}, className = '', onRefresh }: CostDisplayProps) {
  const [totalCost, setTotalCost] = useState(0);
  const [totalRequests, setTotalRequests] = useState(0);
  const [expandedProvider, setExpandedProvider] = useState<string | null>(null);

  useEffect(() => {
    // 计算总成本和总请求数
    let total = 0;
    let requests = 0;

    Object.values(costStats).forEach((stats) => {
      total += stats.totalCost || 0;
      requests += stats.requestCount || 0;
    });

    setTotalCost(total);
    setTotalRequests(requests);
  }, [costStats]);

  const formatCost = (cost: number) => {
    if (cost < 0.01) {
      return '$0.00';
    }
    return `$${cost.toFixed(4)}`;
  };

  const formatTokens = (tokens: number) => {
    if (tokens >= 1_000_000) {
      return `${(tokens / 1_000_000).toFixed(2)}M`;
    }
    if (tokens >= 1_000) {
      return `${(tokens / 1_000).toFixed(2)}K`;
    }
    return tokens.toString();
  };

  const getProviderName = (provider: string): string => {
    const names: Record<string, string> = {
      openai: 'OpenAI',
      claude: 'Claude',
      deepseek: 'DeepSeek',
      ollama: 'Ollama',
    };
    return names[provider] || provider;
  };

  const getProviderColor = (provider: string): string => {
    const colors: Record<string, string> = {
      openai: 'bg-green-50 border-green-200',
      claude: 'bg-blue-50 border-blue-200',
      deepseek: 'bg-purple-50 border-purple-200',
      ollama: 'bg-orange-50 border-orange-200',
    };
    return colors[provider] || 'bg-gray-50 border-gray-200';
  };

  const getProviderTextColor = (provider: string): string => {
    const colors: Record<string, string> = {
      openai: 'text-green-700',
      claude: 'text-blue-700',
      deepseek: 'text-purple-700',
      ollama: 'text-orange-700',
    };
    return colors[provider] || 'text-gray-700';
  };

  return (
    <div className={`cost-display space-y-4 ${className}`}>
      {/* 总计卡片 */}
      <div className="bg-primary rounded-lg border border-secondary p-4">
        <div className="grid grid-cols-3 gap-4">
          <div>
            <div className="text-xs text-secondary mb-1">总成本</div>
            <div className="text-xl font-bold text-accent-primary">
              {formatCost(totalCost)}
            </div>
          </div>
          <div>
            <div className="text-xs text-secondary mb-1">请求数</div>
            <div className="text-xl font-bold text-accent-primary">{totalRequests}</div>
          </div>
          <div>
            <div className="text-xs text-secondary mb-1">平均成本</div>
            <div className="text-xl font-bold text-accent-primary">
              {totalRequests > 0 ? formatCost(totalCost / totalRequests) : '$0.00'}
            </div>
          </div>
        </div>
      </div>

      {/* 按 Provider 分类 */}
      <div className="space-y-2">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-primary">按服务商统计</h3>
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="text-xs text-accent-primary hover:text-accent-primary/80 transition-colors"
            >
              刷新
            </button>
          )}
        </div>

        {Object.entries(costStats).length === 0 ? (
          <div className="text-center p-4 text-secondary text-sm">
            暂无成本数据
          </div>
        ) : (
          Object.entries(costStats).map(([provider, stats]) => (
            <div
              key={provider}
              className={`border rounded-lg p-3 cursor-pointer transition-all ${getProviderColor(
                provider
              )}`}
              onClick={() =>
                setExpandedProvider(expandedProvider === provider ? null : provider)
              }
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className={`text-sm font-semibold ${getProviderTextColor(provider)}`}>
                    {getProviderName(provider)}
                  </div>
                  <div className="text-xs text-secondary mt-1">
                    {stats.requestCount} 请求 • {formatCost(stats.totalCost)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-secondary mb-1">平均成本</div>
                  <div className={`text-sm font-semibold ${getProviderTextColor(provider)}`}>
                    {formatCost(stats.totalCost / stats.requestCount)}
                  </div>
                </div>
              </div>

              {/* 展开详情 */}
              {expandedProvider === provider && (
                <div className="mt-3 pt-3 border-t border-current border-opacity-20 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-secondary">总 Tokens：</span>
                    <span className="font-mono text-primary">
                      {formatTokens(stats.totalTokens)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-secondary">总成本：</span>
                    <span className="font-mono text-primary">
                      {formatCost(stats.totalCost)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-secondary">请求次数：</span>
                    <span className="font-mono text-primary">{stats.requestCount}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-secondary">平均 Tokens：</span>
                    <span className="font-mono text-primary">
                      {Math.round(stats.totalTokens / stats.requestCount)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* 价格提示 */}
      <div className="bg-secondary rounded p-3 text-xs text-secondary space-y-1">
        <div className="font-semibold text-primary mb-2">定价参考 (USD per 1M tokens)：</div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <div className="text-green-700 font-mono">OpenAI: $2.5-10</div>
            <div className="text-blue-700 font-mono">Claude: $3-15</div>
          </div>
          <div>
            <div className="text-purple-700 font-mono">DeepSeek: $0.14-0.28</div>
            <div className="text-orange-700 font-mono">Ollama: $0</div>
          </div>
        </div>
      </div>
    </div>
  );
}
