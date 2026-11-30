import React from 'react';
import ReactDOM from 'react-dom/client';
import { SettingsPanel } from './components/SettingsPanel';
import './styles/global.css';

function Options() {
  return (
    <div className="min-h-screen bg-primary">
      <div className="max-w-4xl mx-auto py-8">
        <div className="mb-6 px-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-accent-primary rounded-lg flex items-center justify-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6 text-white"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-primary">SolveGo</h1>
              <p className="text-sm text-secondary">AI 智能搜题助手</p>
            </div>
          </div>
        </div>

        <div className="bg-primary border border-primary rounded-lg shadow-lg overflow-hidden">
          <SettingsPanel />
        </div>

        <div className="mt-6 px-4 text-center text-xs text-tertiary">
          <p>SolveGo v1.0.0 - 开源 AI 搜题扩展</p>
          <p className="mt-1">
            <a
              href="https://github.com/yourusername/solvego"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent-primary hover:underline"
            >
              GitHub
            </a>
            {' · '}
            <a
              href="https://github.com/yourusername/solvego/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent-primary hover:underline"
            >
              报告问题
            </a>
            {' · '}
            <a
              href="https://github.com/yourusername/solvego/blob/main/docs/FAQ.md"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent-primary hover:underline"
            >
              常见问题
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}

const root = document.getElementById('root');
if (root) {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <Options />
    </React.StrictMode>
  );
}
