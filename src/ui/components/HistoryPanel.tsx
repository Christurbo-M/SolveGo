import { useState, useEffect } from 'react';
import type { HistoryItem } from '../../shared/types';
import { ResultCard } from './ResultCard';

interface HistoryPanelProps {
  onSelect?: (item: HistoryItem) => void;
  className?: string;
}

export function HistoryPanel({ onSelect, className = '' }: HistoryPanelProps) {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [filteredHistory, setFilteredHistory] = useState<HistoryItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterProvider, setFilterProvider] = useState<string>('all');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  const PAGE_SIZE = 20;

  useEffect(() => {
    loadHistory();
  }, [page, filterProvider, showFavoritesOnly]);

  useEffect(() => {
    filterHistoryItems();
  }, [history, searchQuery, filterProvider, showFavoritesOnly]);

  const loadHistory = async () => {
    setIsLoading(true);
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'GET_HISTORY',
        id: `${Date.now()}`,
        timestamp: Date.now(),
        data: {
          limit: PAGE_SIZE,
          offset: page * PAGE_SIZE,
          provider: filterProvider === 'all' ? undefined : filterProvider,
          favoriteOnly: showFavoritesOnly,
        },
      });

      if (response && response.items) {
        if (page === 0) {
          setHistory(response.items);
        } else {
          setHistory((prev) => [...prev, ...response.items]);
        }
        setHasMore(response.items.length === PAGE_SIZE);
      }
    } catch (error) {
      console.error('Failed to load history:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filterHistoryItems = () => {
    let filtered = history;

    // 搜索过滤
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.question.toLowerCase().includes(query) ||
          item.answer.toLowerCase().includes(query) ||
          item.tags?.some((tag) => tag.toLowerCase().includes(query))
      );
    }

    setFilteredHistory(filtered);
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setPage(0);
  };

  const handleProviderFilter = (provider: string) => {
    setFilterProvider(provider);
    setPage(0);
    setHistory([]);
  };

  const handleToggleFavorites = () => {
    setShowFavoritesOnly(!showFavoritesOnly);
    setPage(0);
    setHistory([]);
  };

  const handleClearHistory = async () => {
    if (!confirm('确定要清空所有历史记录吗？此操作不可恢复。')) {
      return;
    }

    try {
      await chrome.runtime.sendMessage({
        type: 'CLEAR_HISTORY',
        id: `${Date.now()}`,
        timestamp: Date.now(),
      });

      setHistory([]);
      setFilteredHistory([]);
      setPage(0);
    } catch (error) {
      console.error('Failed to clear history:', error);
    }
  };

  const loadMore = () => {
    if (!isLoading && hasMore) {
      setPage(page + 1);
    }
  };

  return (
    <div className={`history-panel flex flex-col h-full ${className}`}>
      {/* Header */}
      <div className="p-4 border-b border-primary">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-primary">搜索历史</h2>
          <button
            onClick={handleClearHistory}
            className="text-sm text-secondary hover:text-error transition-colors"
            disabled={history.length === 0}
          >
            清空历史
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="搜索历史记录..."
            className="w-full input pl-10"
          />
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5 absolute left-3 top-1/2 -translate-y-1/2 text-tertiary"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
              clipRule="evenodd"
            />
          </svg>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleToggleFavorites}
            className={`px-3 py-1 rounded text-sm transition-all ${
              showFavoritesOnly
                ? 'bg-warning text-white'
                : 'bg-secondary text-secondary hover:bg-hover'
            }`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4 inline mr-1"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
            收藏
          </button>

          <select
            value={filterProvider}
            onChange={(e) => handleProviderFilter(e.target.value)}
            className="px-3 py-1 rounded text-sm bg-secondary text-primary border border-primary"
          >
            <option value="all">所有模型</option>
            <option value="openai">OpenAI</option>
            <option value="claude">Claude</option>
            <option value="deepseek">DeepSeek</option>
            <option value="ollama">Ollama</option>
          </select>
        </div>
      </div>

      {/* History List */}
      <div className="flex-1 overflow-y-auto p-4">
        {isLoading && page === 0 ? (
          <div className="flex items-center justify-center py-8">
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
        ) : filteredHistory.length === 0 ? (
          <div className="text-center py-8 text-secondary">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-12 w-12 mx-auto mb-3 text-tertiary"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            <p>暂无历史记录</p>
            <p className="text-sm mt-1">开始搜索问题，历史记录会显示在这里</p>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {filteredHistory.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onSelect?.(item)}
                  className="cursor-pointer"
                >
                  <ResultCard
                    result={item}
                    onFavorite={() => {
                      // 刷新列表
                      loadHistory();
                    }}
                  />
                </div>
              ))}
            </div>

            {/* Load More */}
            {hasMore && (
              <div className="mt-4 text-center">
                <button
                  onClick={loadMore}
                  disabled={isLoading}
                  className="btn btn-secondary"
                >
                  {isLoading ? '加载中...' : '加载更多'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
