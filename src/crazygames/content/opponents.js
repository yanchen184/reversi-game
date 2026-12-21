/**
 * The Grove Ladder: twelve forest rivals in four ranks. Beating one unlocks the next.
 * ai = engine level from utils/gameUtils (easy < medium < hard < hell).
 */
export const RANKS = [
  { id: 'sprout', en: 'Sprout League', zh: '嫩芽聯盟' },
  { id: 'thicket', en: 'Thicket League', zh: '樹叢聯盟' },
  { id: 'elder', en: 'Elder League', zh: '古木聯盟' },
  { id: 'moon', en: 'Moon Court', zh: '月之殿' },
];

export const OPPONENTS = [
  { id: 'pip', rank: 0, avatar: '🌱', ai: 'easy', arena: 'meadow', name: { en: 'Pip the Sprout', zh: '小芽皮普' },
    line: { en: 'I just learned the rules too!', zh: '我也才剛學會規則！' } },
  { id: 'bramble', rank: 0, avatar: '🦔', ai: 'easy', arena: 'pebbles', name: { en: 'Bramble', zh: '刺刺布蘭' },
    line: { en: 'Mind the pebbles. They block every line.', zh: '小心石頭，它會擋住連線。' } },
  { id: 'nutmeg', rank: 0, avatar: '🐿️', ai: 'medium', arena: 'meadow', name: { en: 'Nutmeg', zh: '松鼠肉豆蔻' },
    line: { en: 'I hoard corners like acorns.', zh: '我收集角落，就像收集橡果。' } },
  { id: 'moss', rank: 1, avatar: '🐢', ai: 'medium', arena: 'hollow', name: { en: 'Old Moss', zh: '老苔龜' },
    line: { en: 'No corners here. Slow and steady.', zh: '這裡沒有角，慢慢來。' } },
  { id: 'fennel', rank: 1, avatar: '🦊', ai: 'medium', arena: 'ford', name: { en: 'Fennel Fox', zh: '茴香狐' },
    line: { en: 'Four stones in the stream. Plan around them.', zh: '溪裡有四顆石頭，繞著它們想。' } },
  { id: 'hoot', rank: 1, avatar: '🦉', ai: 'hard', arena: 'meadow', name: { en: 'Hoot', zh: '貓頭鷹胡特' },
    line: { en: 'I see every edge you leave open.', zh: '你留下的每條邊我都看得見。' } },
  { id: 'badger', rank: 2, avatar: '🦡', ai: 'hard', arena: 'thicket', name: { en: 'Root Badger', zh: '根鬚獾' },
    line: { en: 'My thicket has teeth.', zh: '我的樹叢會咬人。' } },
  { id: 'willow', rank: 2, avatar: '🦌', ai: 'hard', arena: 'diamond', name: { en: 'Willow', zh: '柳鹿' },
    line: { en: 'A diamond glade. Its corners are new.', zh: '菱形林地，角落都換了位置。' } },
  { id: 'ember', rank: 2, avatar: '🦋', ai: 'hell', arena: 'meadow', name: { en: 'Ember Moth', zh: '餘燼蛾' },
    line: { en: 'I read four moves ahead.', zh: '我會看四步以後。' } },
  { id: 'oak', rank: 3, avatar: '🐻', ai: 'hell', arena: 'crossroads', name: { en: 'Oakheart', zh: '橡心熊' },
    line: { en: 'The crossroads favour the patient.', zh: '十字路口獎勵有耐心的人。' } },
  { id: 'raven', rank: 3, avatar: '🐦‍⬛', ai: 'hell', arena: 'pebbles', name: { en: 'Nightwing', zh: '夜翼鴉' },
    line: { en: 'Every pebble is a trap.', zh: '每顆石頭都是陷阱。' } },
  { id: 'warden', rank: 3, avatar: '🌙', ai: 'hell', arena: 'moonwell', name: { en: 'The Moonwarden', zh: '守月者' },
    line: { en: 'Take the moonwell if you can.', zh: '有本事就拿下月井。' } },
];

export const STARS_PER_MATCH = 3;
