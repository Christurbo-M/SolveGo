import { useState, useEffect } from 'react';
import type { SearchResult } from '../../shared/types';

interface ResultCardProps {
  result?: SearchResult;
  isLoading?: boolean;
  error?: string;
  onCopy?: () => void;
  onFavorite?: (id: string) => void;
  className?: string;
}

export function ResultCard({
  result,
  isLoading = false,
  error,
  onCopy,
  onFavorite,
  className = '',
}: ResultCardProps) {
  const [isFavorited, setIsFavorited] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (result) {
      // 从历史记录中获取收藏状态
      chrome.runtime.sendMessage(
        {
          type: 'GET_HISTORY_ITEM',
          id: `${Date.now()}`,
          timestamp: Date.now(),
          data: { id: result.id },
        },
        (response) => {
          if (response && response.favorite) {
            setIsFavorited(true);
          }
        }
      );
    }
  }, [result]);

  const handleCopy = async () => {
    if (!result) return;

    try {
      await navigator.clipboard.writeText(result.answer);
      setCopied(true);
      onCopy?.();
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const handleFavorite = async () => {
    if (!result) return;

    try {
      await chrome.runtime.sendMessage({
        type: 'TOGGLE_FAVORITE',
        id: `${Date.now()}`,
        timestamp: Date.now(),
        data: { id: result.id },
      });

      setIsFavorited(!isFavorited);
      onFavorite?.(result.id);
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
    }
  };

  if (isLoading) {
    return (
      <div className={`result-card card ${className}`}>
        <div className="flex items-center gap-3">
          <svg
            className="animate-spin h-5 w-5 text-accent-primary"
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
          <span className="text-secondary">正在思考...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`result-card card border-error ${className}`}>
        <div className="flex items-start gap-3">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5 text-error flex-shrink-0 mt-0.5"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clipRule="evenodd"
            />
          </svg>
          <div>
            <div className="font-medium text-error">搜索失败</div>
            <div className="text-sm text-secondary mt-1">{error}</div>
          </div>
        </div>
      </div>
    );
  }

  if (!result) {
    return null;
  }

  return (
    <div className={`result-card card ${className}`}>
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-medium text-accent-primary uppercase">
              {result.provider}
            </span>
            {result.confidence && (
              <span className="text-xs text-secondary">
                置信度: {(result.confidence * 100).toFixed(0)}%
              </span>
            )}
          </div>
          <div className="text-sm text-tertiary">
            {new Date(result.timestamp).toLocaleString('zh-CN')}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          <button
            onClick={handleCopy}
            className="p-2 hover:bg-hover rounded transition-colors"
            title="复制答案"
          >
            {copied ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 text-success"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 text-secondary"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
                <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
              </svg>
            )}
          </button>

          <button
            onClick={handleFavorite}
            className="p-2 hover:bg-hover rounded transition-colors"
            title={isFavorited ? '取消收藏' : '收藏'}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className={`h-5 w-5 ${isFavorited ? 'text-warning fill-current' : 'text-secondary'}`}
              viewBox="0 0 20 20"
              fill={isFavorited ? 'currentColor' : 'none'}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={isFavorited ? 0 : 2}
                d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Question */}
      {result.question && (
        <div className="mb-3 pb-3 border-b border-primary">
          <div className="text-sm font-medium text-secondary mb-1">问题</div>
          <div className="text-primary whitespace-pre-wrap">{result.question}</div>
        </div>
      )}

      {/* Answer */}
      <div className="mb-3">
        <div className="text-sm font-medium text-secondary mb-1">答案</div>
        <div className="text-primary whitespace-pre-wrap leading-relaxed">{result.answer}</div>
      </div>

      {/* Explanation */}
      {result.explanation && (
        <div className="mb-3 p-3 bg-secondary rounded">
          <div className="text-sm font-medium text-secondary mb-1">解析</div>
          <div className="text-sm text-primary whitespace-pre-wrap">{result.explanation}</div>
        </div>
      )}

      {/* Footer - Cost & Tokens */}
      {(result.cost || result.tokens) && (
        <div className="flex items-center gap-4 text-xs text-tertiary pt-3 border-t border-primary">
          {result.tokens && (
            <div className="flex items-center gap-1">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
              </svg>
              <span>
                {result.tokens.input + result.tokens.output} tokens
              </span>
            </div>
          )}
          {result.cost && (
            <div className="flex items-center gap-1">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z"
                  clipRule="evenodd"
                />
              </svg>
              <span>${result.cost.toFixed(4)}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
