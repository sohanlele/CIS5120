import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/dm-sans/700.css';
import '@fontsource/dm-sans/900.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/screens.css';
import App from './App.tsx';

// Hosted previews only pass a plain "#name" through their links, so "#hello-world" opens "#/hello-world".
if (import.meta.env.VITE_ROUTER === 'hash' && /^#[A-Za-z0-9-]+$/.test(window.location.hash)) {
  window.location.replace('#/' + window.location.hash.slice(1));
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
