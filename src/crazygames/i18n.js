/**
 * UI strings. English is the fallback; Traditional Chinese is used when the
 * SDK (or the browser) reports a zh locale.
 */
const STRINGS = {
  title: { en: 'Glimmer Flip', zh: '流光翻石' },
  tagline: { en: 'Flip the forest to sunlight, one stone at a time.', zh: '一顆一顆，把森林翻成陽光。' },
  play: { en: 'Play', zh: '開始' },
  playNext: { en: 'Next: {name}', zh: '下一位：{name}' },
  ladder: { en: 'Grove Ladder', zh: '林地段位' },
  puzzles: { en: 'Puzzles', zh: '殘局解謎' },
  daily: { en: 'Daily', zh: '每日' },
  stones: { en: 'Stones', zh: '石子收藏' },
  back: { en: 'Back', zh: '返回' },
  menu: { en: 'Menu', zh: '選單' },
  stars: { en: '{n} stars', zh: '{n} 顆星' },
  streak: { en: '{n}-day streak', zh: '連續 {n} 天' },
  locked: { en: 'Locked', zh: '未解鎖' },
  beatToUnlock: { en: 'Beat the previous rival to unlock', zh: '打贏上一位對手才能解鎖' },
  challenge: { en: 'Challenge', zh: '挑戰' },
  you: { en: 'You', zh: '你' },
  yourTurn: { en: 'Your move', zh: '輪到你' },
  theirTurn: { en: '{name} is thinking…', zh: '{name} 思考中…' },
  youPass: { en: 'No moves for you — pass.', zh: '你沒有可下的位置，跳過。' },
  theyPass: { en: '{name} has no move and passes.', zh: '{name} 無處可下，跳過。' },
  hint: { en: 'Hint', zh: '提示' },
  undo: { en: 'Undo', zh: '悔一步' },
  adTag: { en: 'Ad', zh: '廣告' },
  usedUp: { en: 'Used', zh: '已用' },
  cooldown: { en: 'Ready in {s}s', zh: '{s} 秒後可用' },
  adFailed: { en: 'The ad was not available. Try again later.', zh: '廣告暫時無法播放，稍後再試。' },
  hintShown: { en: 'The glowing square is the strongest move.', zh: '發光的格子是最強的一步。' },
  win: { en: 'You win!', zh: '你贏了！' },
  lose: { en: 'Defeat', zh: '輸了' },
  draw: { en: 'Draw', zh: '平手' },
  score: { en: '{a} – {b}', zh: '{a} – {b}' },
  retry: { en: 'Try again', zh: '再挑戰' },
  next: { en: 'Continue', zh: '繼續' },
  newUnlock: { en: 'New rival unlocked: {name}', zh: '解鎖新對手：{name}' },
  starRules: { en: '★ win · ★★ win by 10+ · ★★★ win by 10+ without hint or undo', zh: '★ 獲勝 · ★★ 贏 10 子以上 · ★★★ 贏 10 子以上且沒用提示或悔棋' },
  puzzleGoal: { en: 'Sun to move and win. The Moon answers perfectly.', zh: '太陽先下並獲勝。月亮會完美應對。' },
  puzzleSolved: { en: 'Solved!', zh: '解開了！' },
  puzzleFailed: { en: 'The Moon held on.', zh: '月亮守住了。' },
  puzzleN: { en: 'Puzzle {n}', zh: '第 {n} 題' },
  dailyPuzzle: { en: 'Daily puzzle', zh: '每日殘局' },
  dailyDone: { en: 'Solved today — come back tomorrow for a new one.', zh: '今天已解開，明天會有新題目。' },
  dailyGoals: { en: 'Daily goals', zh: '每日目標' },
  goalWin: { en: 'Win a ladder match', zh: '贏一場段位賽' },
  goalPuzzle: { en: 'Solve a puzzle', zh: '解開一題殘局' },
  goalCorner: { en: 'Take 2 corners in one match', zh: '一局拿下 2 個角' },
  cornerTaken: { en: 'Corner!', zh: '搶到角！' },
  goalReward: { en: '+1 ★ each', zh: '每項 +1 ★' },
  dailyNew: { en: 'New goals every day', zh: '每天換新目標' },
  equip: { en: 'Use', zh: '使用' },
  equipped: { en: 'In use', zh: '使用中' },
  needStars: { en: '{n} ★ to unlock', zh: '需要 {n} ★' },
  nextSkin: { en: 'Next stone at {n} ★', zh: '{n} ★ 解鎖下一款石子' },
  allSkins: { en: 'All stones collected!', zh: '石子全部收集完成！' },
  tutorial1: { en: 'Place a Sun stone so a line of Moon stones sits between it and another Sun stone. They flip!', zh: '把太陽石下在能夾住月亮石的位置，被夾住的就會翻過來！' },
  tutorial2: { en: 'Glowing dots show legal moves. Corners can never be flipped back — grab them.', zh: '發光的小點是可下的位置。角落永遠翻不回去，搶到就賺到。' },
  tutorial3: { en: 'Rocks block lines. Stuck? Use Hint. Most stones at the end wins.', zh: '岩石會擋住連線。卡住時可以用提示。結束時石子多的一方獲勝。' },
  tutorialNext: { en: 'Got it', zh: '知道了' },
  skip: { en: 'Skip', zh: '跳過' },
  keysDesktop: { en: 'Arrows move · Enter places · H hint · U undo · Esc menu', zh: '方向鍵移動 · Enter 落子 · H 提示 · U 悔棋 · Esc 選單' },
  keysTouch: { en: 'Tap a glowing square to place a stone.', zh: '點發光的格子落子。' },
  sound: { en: 'Sound', zh: '音效' },
  on: { en: 'On', zh: '開' },
  off: { en: 'Off', zh: '關' },
  rank0: { en: 'Sprout League', zh: '嫩芽聯盟' },
  puzzlesProgress: { en: '{a}/{b} solved', zh: '已解 {a}/{b}' },
  ladderProgress: { en: '{a}/{b} rivals beaten', zh: '已擊敗 {a}/{b} 位對手' },
  champion: { en: 'You are the Grove Champion! Replay rivals for 3 stars.', zh: '你是林地冠軍！可以重打對手拿滿 3 星。' },
  boardLabel: { en: 'Game board', zh: '棋盤' },
  cellLabel: { en: 'Row {r}, column {c}', zh: '第 {r} 列第 {c} 行' },
};

let lang = 'en';

export function setLang(next) {
  lang = next === 'zh' ? 'zh' : 'en';
}

export function getLang() {
  return lang;
}

/** Looks up a string and fills {placeholders}. Unknown keys return the key itself. */
export function t(key, vars = {}) {
  const entry = STRINGS[key];
  const text = entry ? entry[lang] || entry.en : key;
  return text.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

/** Picks the current language from an {en, zh} object. */
export function pickText(obj) {
  return obj[lang] || obj.en;
}

export const STRING_KEYS = Object.keys(STRINGS);
export { STRINGS };
