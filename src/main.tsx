import React from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './index.css';

// Register service worker — 'prompt' mode handled via UpdatePrompt component
// The returned updateSW function is exposed on window for the UpdatePrompt to call
const updateSW = registerSW({
    onNeedRefresh() {
        window.dispatchEvent(new CustomEvent('sw-update-available'));
    },
    onOfflineReady() {
        window.dispatchEvent(new CustomEvent('sw-offline-ready'));
    },
});

// Expose for UpdatePrompt component
(window as unknown as Record<string, unknown>).__updateSW = updateSW;

const container = document.getElementById('root');
const root = createRoot(container!);
root.render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
);
