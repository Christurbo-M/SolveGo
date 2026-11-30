import { useState, useRef, useEffect } from 'react';

interface KeyRecorderProps {
  value: string;
  onChange: (key: string) => void;
  label: string;
  description?: string;
  className?: string;
}

export function KeyRecorder({ value, onChange, label, description, className = '' }: KeyRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordedKeys, setRecordedKeys] = useState<string[]>([]);
  const recordingTimeoutRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (!isRecording) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();

      const keys: string[] = [];
      if (e.ctrlKey) keys.push('Ctrl');
      if (e.altKey) keys.push('Alt');
      if (e.shiftKey) keys.push('Shift');

      // 获取键名
      let keyName = e.key.toUpperCase();

      // 特殊键处理
      if (e.code.startsWith('Key')) {
        keyName = e.code.slice(3);
      } else if (e.code.startsWith('Digit')) {
        keyName = e.code.slice(5);
      } else {
        const specialKeys: Record<string, string> = {
          ' ': 'Space',
          'Enter': 'Enter',
          'Tab': 'Tab',
          'Escape': 'Esc',
          'Backspace': 'Backspace',
          'Delete': 'Delete',
          'ArrowUp': 'Up',
          'ArrowDown': 'Down',
          'ArrowLeft': 'Left',
          'ArrowRight': 'Right',
        };
        keyName = specialKeys[e.key] || keyName;
      }

      if (keyName && !['Ctrl', 'Alt', 'Shift'].includes(keyName)) {
        keys.push(keyName);
      }

      if (keys.length >= 2) {
        // 至少需要一个修饰键 + 一个普通键
        const combination = keys.join('+');
        setRecordedKeys(keys);
        onChange(combination);

        // 2秒后自动停止录制
        if (recordingTimeoutRef.current) {
          clearTimeout(recordingTimeoutRef.current);
        }
        recordingTimeoutRef.current = setTimeout(() => {
          setIsRecording(false);
        }, 2000);
      } else {
        setRecordedKeys(keys);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isRecording, onChange]);

  const startRecording = () => {
    setIsRecording(true);
    setRecordedKeys([]);
  };

  const cancelRecording = () => {
    setIsRecording(false);
    setRecordedKeys([]);
    if (recordingTimeoutRef.current) {
      clearTimeout(recordingTimeoutRef.current);
    }
  };

  return (
    <div className={`key-recorder ${className}`}>
      <label className="block mb-2">
        <span className="text-sm font-medium text-primary">{label}</span>
        {description && <p className="text-xs text-secondary mt-1">{description}</p>}
      </label>

      <div className="flex gap-2">
        <div className="flex-1 p-3 bg-secondary rounded border-2 border-transparent">
          {isRecording ? (
            <div className="flex items-center gap-2">
              <span className="inline-flex h-2 w-2 bg-red-500 rounded-full animate-pulse" />
              <span className="text-sm text-primary">
                按快捷键组合... {recordedKeys.length > 0 && `(${recordedKeys.join(' + ')})`}
              </span>
            </div>
          ) : (
            <span className="text-sm font-mono text-accent-primary">{value || '未设置'}</span>
          )}
        </div>

        {!isRecording ? (
          <button
            onClick={startRecording}
            className="btn btn-secondary px-4"
          >
            修改
          </button>
        ) : (
          <button
            onClick={cancelRecording}
            className="btn bg-error/10 text-error hover:bg-error/20 px-4"
          >
            取消
          </button>
        )}
      </div>

      <p className="text-xs text-tertiary mt-2">
        提示：需要组合键（如 Ctrl+Shift+Key）
      </p>
    </div>
  );
}
