import { useState, useEffect } from 'react';
import { SearchBox } from './SearchBox';
import { ResultCard } from './ResultCard';
import { HistoryPanel } from './HistoryPanel';
import { SettingsPanel } from './SettingsPanel';
import { LLMSelector } from './LLMSelector';
import type { SearchResult, HistoryItem } from '../../shared/types';
import { MessageType } from '../../shared/messages';

interface SidebarProps {
  onClose?: () => void;
  className?: string;
}

type ViewMode = 'search' | 'history' | 'settings';

export function Sidebar({ onClose, className = '' }: SidebarProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('search');
  const [currentResult, setCurrentResult] = useState<SearchResult | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // 监听来自 background 的搜索结果
    const handleMessage = (message: any) => {
      if (message.type === MessageType.SEARCH_RESULT) {
        setCurrentResult(message.data);
        setIsSearching(false);
        setError(null);
      } else if (message.type === MessageType.ERROR) {
        setError(message.error);
        setIsSearching(false);
      }
    };

    chrome.runtime.onMessage.addListener(handleMessage);

    return () => {
      chrome.runtime.onMessage.removeListener(handleMessage);
    };
  }, []);

  const handleSearch = async (query: string, type: 'text' | 'image') => {
    setIsSearching(true);
    setError(null);
    setCurrentResult(null);
    try {
      const reply = await chrome.runtime.sendMessage(type === 'text'
        ? {type:MessageType.SEARCH_TEXT, data:{content:query}}
        : {type:MessageType.SEARCH_IMAGE, data:{image:query}});
      if (!reply?.success) throw new Error(reply?.error || '搜题失败');
      setCurrentResult(reply.result);
    } catch (err) { setError(String(err)); }
    finally { setIsSearching(false); }
  };

  const handleHistorySelect = (item: HistoryItem) => {
    setCurrentResult(item);
    setViewMode('search');
  };

  return (
    <div className={`sidebar flex flex-col h-full bg-primary ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-primary">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-accent-primary rounded-lg flex items-center justify-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 text-white"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z" />
            </svg>
          </div>
          <div>
            <h1 className="text-lg font-semibold text-primary">SolveGo</h1>
            <p className="text-xs text-secondary">AI 智能搜题助手</p>
          </div>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className="p-2 hover:bg-hover rounded transition-colors"
            title="关闭"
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

      {/* Navigation Tabs */}
      <div className="flex border-b border-primary">
        <button
          onClick={() => setViewMode('search')}
          className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
            viewMode === 'search'
              ? 'text-accent-primary border-b-2 border-accent-primary'
              : 'text-secondary hover:text-primary'
          }`}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4 inline mr-2"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
              clipRule="evenodd"
            />
          </svg>
          搜索
        </button>

        <button
          onClick={() => setViewMode('history')}
          className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
            viewMode === 'history'
              ? 'text-accent-primary border-b-2 border-accent-primary'
              : 'text-secondary hover:text-primary'
          }`}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4 inline mr-2"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
            <path
              fillRule="evenodd"
              d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z"
              clipRule="evenodd"
            />
          </svg>
          历史
        </button>

        <button
          onClick={() => setViewMode('settings')}
          className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
            viewMode === 'settings'
              ? 'text-accent-primary border-b-2 border-accent-primary'
              : 'text-secondary hover:text-primary'
          }`}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4 inline mr-2"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z"
              clipRule="evenodd"
            />
          </svg>
          设置
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto">
        {viewMode === 'search' && (
          <div className="p-4 space-y-4">
            {/* LLM Selector */}
            <LLMSelector />

            {/* Search Box */}
            <SearchBox onSearch={handleSearch} disabled={isSearching} />

            {/* Result Display */}
            {isSearching && (
              <ResultCard isLoading={true} />
            )}

            {error && (
              <ResultCard error={error} />
            )}

            {currentResult && !isSearching && (
              <ResultCard result={currentResult} />
            )}

            {!currentResult && !isSearching && !error && (
              <div className="text-center py-12 text-secondary">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-16 w-16 mx-auto mb-4 text-tertiary"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
                <p className="text-sm">输入问题或截图开始搜索</p>
                <p className="text-xs text-tertiary mt-2">
                  支持文本、图片搜索
                </p>
              </div>
            )}
          </div>
        )}

        {viewMode === 'history' && (
          <HistoryPanel onSelect={handleHistorySelect} />
        )}

        {viewMode === 'settings' && (
          <SettingsPanel onClose={() => setViewMode('search')} />
        )}
      </div>
    </div>
  );
}
