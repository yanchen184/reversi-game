import { readFileSync } from 'node:fs';

export const LOBBY_ORIGIN = 'https://game.yanchen.app';
export const GAME_ORIGIN = 'https://reversi.yanchen.app';
export const ENTRY = process.env.ENTRY === 'direct' ? 'direct' : 'card';

for (const name of ['LIVE_ACCOUNTS_FILE', 'SCREENSHOT_DIR']) {
  if (!process.env[name]) throw new Error(`${name} is required`);
}

// 帳號檔格式：{ "a": { name, email, password }, "b": { ... } }，放在 repo 外
const accounts = JSON.parse(readFileSync(process.env.LIVE_ACCOUNTS_FILE, 'utf8'));
export const accountFor = (key) => {
  const account = accounts[key];
  if (!account?.email || !account?.password || !account?.name) throw new Error(`帳號檔缺少 ${key} 的 name／email／password`);
  return account;
};
export const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR;
