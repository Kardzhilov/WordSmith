import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// Just use basic types without extensive interfaces to avoid conflicts
declare global {
    interface Window {
        gapi: any;
        google: any;
    }
}

const container = document.getElementById('root');
const root = createRoot(container!);
root.render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
);
