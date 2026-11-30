import React, { useState, useRef, KeyboardEvent } from 'react';
import { useEffect } from 'react';

interface SearchBoxProps {
  onSearch?: (query: string, type: 'text' | 'image') => void;
  onScreenshot?: () => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

export function SearchBox({
  onSearch,
  onScreenshot,
  disabled = false,
  placeholder = '输入问题或粘贴题目...',
  className = '',
}: SearchBoxProps) {
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSearch = async () => {
    if (!query.trim() || disabled || isSearching) return;

    onSearch?.(query.trim(), 'text');
  };

  const [image, setImage] = useState('');
  const [captureError, setCaptureError] = useState('');
  const handleScreenshot = async () => {
    setIsSearching(true); setCaptureError(''); setImage('');
    try {
      const reply = await chrome.runtime.sendMessage({ type: 'CAPTURE_SCREENSHOT' });
      if (!reply?.image) throw new Error(reply?.error || '截图失败');
      setImage(reply.image); onScreenshot?.();
    } catch (error) { setCaptureError(String(error)); }
    finally { setIsSearching(false); }
  };
  const started = useRef(false);
  useEffect(() => {
    if (!started.current && location.search === '?capture=1') { started.current = true; void handleScreenshot(); }
  }, []);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Ctrl/Cmd + Enter 触发搜索
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSearch();
    }
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
    // 检查是否粘贴了图片
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        e.preventDefault();
        const file = items[i].getAsFile();
        if (file) {
          // 将图片转换为 base64
          const reader = new FileReader();
          reader.onload = async (event) => {
            const base64 = event.target?.result as string;
            setImage(base64);
          };
          reader.readAsDataURL(file);
        }
        break;
      }
    }
  };

  return (
    <div className={`search-box ${className}`}>
      {captureError && <p role="alert">{captureError}</p>}
      {image && <div><img src={image} alt="待发送的截图" /><button disabled={disabled} onClick={() => onSearch?.(image, 'image')}>发送给当前模型搜题</button> · <button onClick={() => setImage('')}>取消</button></div>}
      <div className="flex flex-col gap-2">
        <div className="relative">
          <textarea
            ref={textareaRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={placeholder}
            disabled={disabled || isSearching}
            rows={3}
            className="w-full input resize-none pr-10"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-2 top-2 text-secondary hover:text-primary transition-colors"
              disabled={disabled || isSearching}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          )}
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleSearch}
            disabled={!query.trim() || disabled || isSearching}
            className="btn btn-primary flex-1 flex items-center justify-center gap-2"
          >
            {isSearching ? (
              <>
                <svg
                  className="animate-spin h-4 w-4"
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
                <span>搜索中...</span>
              </>
            ) : (
              <>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>搜索</span>
              </>
            )}
          </button>

          <button
            onClick={handleScreenshot}
            disabled={disabled || isSearching}
            className="btn btn-secondary flex items-center justify-center gap-2 px-4"
            title="截图搜索 (Alt+Shift+S)"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586a1 1 0 01-.707-.293l-1.121-1.121A2 2 0 0011.172 3H8.828a2 2 0 00-1.414.586L6.293 4.707A1 1 0 015.586 5H4zm6 9a3 3 0 100-6 3 3 0 000 6z"
                clipRule="evenodd"
              />
            </svg>
            <span>截图</span>
          </button>
        </div>

        <div className="text-xs text-secondary">
          提示: 支持粘贴图片搜索，或按 Ctrl/Cmd+Enter 快速搜索
        </div>
      </div>
    </div>
  );
}
