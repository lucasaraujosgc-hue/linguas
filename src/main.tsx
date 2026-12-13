import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './fontes.css';
import './styles.css';
import App from './App';
import { liberarSom } from './lib/sons';
import { getProgresso } from './lib/store';

// tema antes do primeiro desenho, para não piscar
document.documentElement.dataset.tema = getProgresso().ajustes.tema ?? 'auto';
// no iPhone o som só funciona depois de um toque
document.addEventListener('pointerdown', liberarSom, { passive: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Service worker: só em produção (o Vite gera dist/sw.js)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
