import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Sync persisted theme preference immediately before first paint
if (window.localStorage.getItem('scholaris_theme') === 'dark') {
  document.documentElement.classList.add('dark');
}

createRoot(document.getElementById('root')!).render(<App />);
