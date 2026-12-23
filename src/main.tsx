import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { registerLiquidGlassElement } from './lib/liquidGlassElement';
import App from './App.tsx';
import './index.css';

// Register PWA service worker for app-shell caching and seamless updates
registerSW({ immediate: true });

// Tier 1: Register early Google Maps Platform quota & auth failure listeners before React mounts
(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};

const originalConsoleError = console.error;
console.error = (...args: unknown[]) => {
  originalConsoleError.apply(console, args);
  const message = args.map((item) => String(item)).join(' ');
  if (message.includes('OverQuotaMapError') || message.includes('QuotaExceededError')) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
};

// Register upgraded <glass-element> Web Component
registerLiquidGlassElement();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
