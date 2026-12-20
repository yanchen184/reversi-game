/**
 * PROD_VIDEO=1 時給驗收片用：每頁底部加字幕、遮住帳號名稱與 email，並記下每段字幕的時間點。
 * 帳號只在記憶體裡傳給頁面腳本，不寫進任何檔案。
 */
import { writeFileSync } from 'node:fs';

export const RECORDING = Boolean(process.env.PROD_VIDEO);

const MASK = '玩家';

function pageScript({ secrets, mask }) {
  if (window !== window.top) return;
  const stored = () => {
    try { return sessionStorage.getItem('vdd-caption') ?? ''; } catch { return ''; }
  };
  const scrub = (root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      // #account-name 用下面的 CSS 蓋住，文字留著給測試比對
      if (!node.parentElement?.closest('#account-name') && secrets.some((s) => node.nodeValue.includes(s))) {
        node.nodeValue = secrets.reduce((text, s) => text.split(s).join(mask), node.nodeValue);
      }
    }
  };
  const install = () => {
    const style = document.createElement('style');
    style.textContent = `
      #account-name, [data-testid=lobby-player-name], input[name=email] {
        color: transparent !important; caret-color: transparent !important;
        background: #444 !important; border-radius: 4px; }
      #vdd-caption { position: fixed; left: 50%; bottom: 16px; transform: translateX(-50%);
        z-index: 2147483647; max-width: calc(100vw - 24px); box-sizing: border-box;
        padding: 8px 16px; border-radius: 8px; background: rgba(0,0,0,.78); color: #fff;
        font: 600 16px/1.4 system-ui, sans-serif; text-align: center; pointer-events: none; }
      #vdd-caption:empty { display: none; }
      @media (max-width: 480px) { #vdd-caption { top: 8px; bottom: auto; font-size: 14px; padding: 6px 10px; } }`;
    document.head.append(style);
    const caption = document.createElement('div');
    caption.id = 'vdd-caption';
    caption.textContent = stored();
    document.body.append(caption);
    scrub(document.body);
    new MutationObserver((records) => records.forEach((r) => r.addedNodes.forEach((n) => {
      if (n.nodeType === Node.TEXT_NODE || n.nodeType === Node.ELEMENT_NODE) scrub(n.parentNode ?? n);
    }))).observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
}

export function startRecording(context, account) {
  const markers = [];
  const pages = new Map();
  if (!RECORDING) return { caption: async () => {}, pause: async () => {}, save: () => {} };
  context.addInitScript(pageScript, { secrets: [account.name, account.email], mask: MASK });
  const remember = (page) => pages.set(page, { openedAt: Date.now(), video: page.video()?.path() });
  context.pages().forEach(remember);
  context.on('page', remember);
  return {
    caption: async (page, text) => {
      markers.push({ video: pages.get(page)?.video, atMs: Date.now() - (pages.get(page)?.openedAt ?? Date.now()), text });
      await page.evaluate((t) => {
        try { sessionStorage.setItem('vdd-caption', t); } catch { /* 沒有 sessionStorage 時只更新畫面 */ }
        const el = document.getElementById('vdd-caption');
        if (el) el.textContent = t;
      }, text);
    },
    pause: (page, ms) => page.waitForTimeout(ms),
    save: (file) => writeFileSync(file, `${JSON.stringify(markers, null, 2)}\n`),
  };
}
