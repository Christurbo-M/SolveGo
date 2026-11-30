import React from 'react';
import ReactDOM from 'react-dom/client';
import { Sidebar } from './components/Sidebar';
import './styles/global.css';

function Popup() {
  return (
    <div className="w-[480px] h-[600px] overflow-hidden">
      <Sidebar />
    </div>
  );
}

const root = document.getElementById('root');
if (root) {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <Popup />
    </React.StrictMode>
  );
}
