import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';

// Settings kept under the app's former name, FlowForge, are carried over once.
for (const key of Object.keys(localStorage)) {
  const renamed = key.replace(/^flowforge\./, 'reqo.');
  if (renamed !== key && localStorage.getItem(renamed) === null) localStorage.setItem(renamed, localStorage.getItem(key));
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
