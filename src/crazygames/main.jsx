import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { bridge } from './platform.js';
import { setLang } from './i18n.js';
import CgApp from './ui/CgApp.jsx';
import './ui/cg.css';

async function boot() {
  const b = bridge();
  await b.init();
  b.loadingStart();
  setLang(b.lang);
  document.title = b.lang === 'zh' ? '流光翻石 Glimmer Flip' : 'Glimmer Flip';
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <CgApp />
    </StrictMode>,
  );
  requestAnimationFrame(() => b.loadingStop());
}

boot();
