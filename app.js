'use strict';

/* =========================================================
   养成 2027 · a tiny personal "grow yourself" game
   Vanilla JS, no dependencies, local-first.
   ========================================================= */

const APP_ID = 'yangcheng-2027';
const YEAR = 2027;
const STORAGE_KEY = 'yangcheng2027.state.v1';
const ONB_DRAFT_KEY = 'yangcheng2027.onboarding.v1';
const BINGO_FREE_INDEX = 12;
const BINGO_XP = 10;
const MILESTONE_XP = 20;
const QUEST_XP = 60;
const MICRO_XP = 5;
const HABIT_XP_TIERS = [5, 8, 12];

const DEFAULT_STATS = [
  { id: 'body', name: '身体', desc: '精力与体力', emoji: '🏃', color: '#FF6B4A', bg: '#FFE3DA' },
  { id: 'mind', name: '心智', desc: '专注与情绪', emoji: '🧠', color: '#2445DF', bg: '#DDE4FF' },
  { id: 'craft', name: '事业', desc: '创造与推进', emoji: '🧭', color: '#D99A11', bg: '#FFEDC2' },
  { id: 'bonds', name: '关系', desc: '连接与表达', emoji: '💌', color: '#D64881', bg: '#FFE1EC' },
  { id: 'wealth', name: '财富', desc: '金钱与选择', emoji: '💎', color: '#17865D', bg: '#D9F2E8' },
  { id: 'life', name: '生活', desc: '趣味与照料', emoji: '🌱', color: '#7B55D9', bg: '#E9E0FF' }
];

const STAT_MAP = Object.fromEntries(DEFAULT_STATS.map((stat) => [stat.id, stat]));

const QUEST_SEASONS = {
  0: { name: '预备季', line: '先把地图摊开' },
  1: { name: '开局季', line: '让系统先跑起来' },
  2: { name: '生长季', line: '把优势练成肌肉' },
  3: { name: '突破季', line: '打一场漂亮的硬仗' },
  4: { name: '收官季', line: '把这一年变成作品' }
};

const PLAYER_TITLES = [
  '新手冒险者',
  '节奏学徒',
  '行动派',
  '自我塑造者',
  '长期主义者',
  '生活炼金术士',
  '韧性玩家',
  '自己的导演',
  '时间的朋友',
  '年度创作者',
  '继续生长的人',
  '把生活过成作品的人'
];

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'];

const BINGO_DEFAULT = [
  '看一次日出',
  '读完 12 本书',
  '一个人看电影',
  '学会一道拿手菜',
  '去一座新城市',
  '连续早睡 7 天',
  '给爸妈打 10 次电话',
  '断舍离 50 件',
  '养好一盆植物',
  '拍一张年度照片',
  '做一次年度体检',
  '亲手做份礼物',
  '成为自己',
  '看一场现场演出',
  '关掉一周通知',
  '写下 50 条感恩',
  '一个人去旅行',
  '学会一个新技能',
  '尝试一种新运动',
  '完成一次深度复盘',
  '请自己吃顿好的',
  '学会对事情说不',
  '整理个人作品集',
  '给三年后的自己写信',
  '存下一笔「随便花」'
];

const MICRO_POOL = [
  { text: '喝一杯水，站起来伸个懒腰', statId: 'body' },
  { text: '做 20 个深蹲', statId: 'body' },
  { text: '晒 5 分钟太阳，不看手机', statId: 'body' },
  { text: '把桌面收拾出一块空地', statId: 'life' },
  { text: '写下今天最重要的 3 件事', statId: 'mind' },
  { text: '读 2 页书，只读 2 页', statId: 'mind' },
  { text: '删掉一个让你分心的通知', statId: 'mind' },
  { text: '给一个想念的人发条消息', statId: 'bonds' },
  { text: '对一个人说句具体的谢谢', statId: 'bonds' },
  { text: '把一直拖着的事做出第一步', statId: 'craft' },
  { text: '记下今天的一笔支出', statId: 'wealth' },
  { text: '给未来的自己留一句提醒', statId: 'mind' },
  { text: '整理 10 张手机废图', statId: 'life' },
  { text: '把明天要带的东西先放好', statId: 'life' },
  { text: '写下一件今天值得感谢的小事', statId: 'mind' },
  { text: '关掉屏幕，安静坐 1 分钟', statId: 'mind' },
  { text: '给自己倒一杯喜欢的饮料', statId: 'life' },
  { text: '打开记账 App，核对一次余额', statId: 'wealth' }
];

const ACHIEVEMENTS = [
  { id: 'first_action', mark: '01', name: '迈出第一步', desc: '记录第一张行动卡', test: (m) => m.actionsCount >= 1 },
  { id: 'first_micro', mark: '5′', name: '五分钟魔法', desc: '完成一张 5 分钟行动卡', test: (m) => m.actions.some((a) => a.type === 'micro' || (a.minutes > 0 && a.minutes <= 5)) },
  { id: 'streak_3', mark: '3d', name: '三天不熄', desc: '连续行动 3 天', test: (m) => m.streak.longest >= 3 },
  { id: 'streak_7', mark: '7d', name: '一周不熄', desc: '连续行动 7 天', test: (m) => m.streak.longest >= 7 },
  { id: 'streak_21', mark: '21d', name: '习惯成形', desc: '连续行动 21 天', test: (m) => m.streak.longest >= 21 },
  { id: 'actions_30', mark: '30', name: '三十次投票', desc: '累计完成 30 次行动', test: (m) => m.actionsCount >= 30 },
  { id: 'actions_100', mark: '100', name: '百炼成钢', desc: '累计完成 100 次行动', test: (m) => m.actionsCount >= 100 },
  { id: 'deep_60', mark: '60′', name: '深潜一次', desc: '完成一次 60 分钟以上的行动', test: (m) => m.actions.some((a) => a.minutes >= 60) },
  { id: 'stat_up', mark: 'L2', name: '属性觉醒', desc: '任意一项属性升到 Lv.2', test: (m) => m.statItems.some((s) => s.level.level >= 2) },
  { id: 'all_round', mark: '6L', name: '六边形战士', desc: '每一项属性都升到 Lv.2', test: (m) => m.statItems.every((s) => s.level.level >= 2) },
  { id: 'first_quest', mark: 'Q1', name: '主线启程', desc: '完成第一条主线任务', test: (m) => m.questsDone >= 1 },
  { id: 'three_quests', mark: 'Q3', name: '三线并进', desc: '完成 3 条主线任务', test: (m) => m.questsDone >= 3 },
  { id: 'bingo_line', mark: 'B!', name: 'BINGO!', desc: '在心愿宾果上连成一条线', test: (m) => m.bingo.lines.length >= 1 },
  { id: 'wishes_10', mark: '10', name: '心愿收集家', desc: '完成 10 个 2027 心愿', test: (m) => m.bingo.doneCount >= 10 },
  { id: 'letter', mark: '✉', name: '写给未来的信', desc: '给 2027 年底的自己写一封信', test: (m) => m.letterLength >= 30 },
  { id: 'xp_1000', mark: '1K', name: '第一座里程碑', desc: '累计获得 1000 XP', test: (m) => m.totalXp >= 1000 },
  { id: 'xp_5000', mark: '5K', name: '五千点成长', desc: '累计获得 5000 XP', test: (m) => m.totalXp >= 5000 }
];

const ICONS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z"/><path d="m13.5 7.5 3 3"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  upload: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
  share: '<path d="M12 16V4M7 9l5-5 5 5M5 13v7h14v-7"/>',
  install: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2M12 7v6M9 10l3 3 3-3"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/>',
  arrowRight: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"/>',
  flag: '<path d="M5 21V4M5 4c3.5-2 6 2 10 0v9c-4 2-6.5-2-10 0"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  star: '<path d="m12 3 2.75 5.75L21 9.55l-4.6 4.35 1.2 6.2L12 17.1l-5.6 3 1.2-6.2L3 9.55l6.25-.8L12 3Z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.4 8-6.4s8 2.4 8 6.4"/>',
  letter: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  refresh: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 9a7 7 0 0 1 11.4-2L20 12M4 12l2.5 5a7 7 0 0 0 11.4-2"/>'
};

const NAV_ITEMS = [
  { id: 'today', label: '今天', icon: 'sun' },
  { id: 'quests', label: '主线', icon: 'flag' },
  { id: 'stats', label: '属性', icon: 'chart' },
  { id: 'wishes', label: '心愿', icon: 'star' },
  { id: 'me', label: '我的', icon: 'user' }
];
const VIEW_IDS = NAV_ITEMS.map((item) => item.id);

/* =========================================================
   Small utilities
   ========================================================= */

const pad2 = (n) => String(n).padStart(2, '0');
const pad3 = (n) => String(n).padStart(3, '0');
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const uid = (prefix = 'id') => `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function str(value) {
  return typeof value === 'string' ? value : value == null ? '' : String(value);
}

function cleanText(value, maxLength = 200) {
  return str(value).replace(/\u0000/g, '').trim().slice(0, maxLength);
}

function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] || ICONS.info}</svg>`;
}

function $(selector, root = document) {
  return root.querySelector(selector);
}

function $$(selector, root = document) {
  return Array.from(root.querySelectorAll(selector));
}

/* =========================================================
   Dates — all calendar math uses date keys in the phone's
   local timezone, while arithmetic happens in UTC to avoid
   daylight-saving surprises.
   ========================================================= */

function todayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

function parseKey(key) {
  const [year, month, day] = String(key).split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

function keyFromUTC(ms) {
  const date = new Date(ms);
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

function addDays(key, amount) {
  return keyFromUTC(parseKey(key) + amount * 86400000);
}

function dayDiff(fromKey, toKey) {
  return Math.round((parseKey(toKey) - parseKey(fromKey)) / 86400000);
}

function weekdayOfKey(key) {
  return new Date(parseKey(key)).getUTCDay();
}

function startOfWeekKey(key) {
  const weekday = weekdayOfKey(key);
  return addDays(key, weekday === 0 ? -6 : 1 - weekday);
}

function isValidDateKey(key) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(key)) && Number.isFinite(parseKey(key));
}

function dateParts(key) {
  const [year, month, day] = String(key).split('-').map(Number);
  return { year, month, day };
}

function formatActionDate(action) {
  const today = todayKey();
  if (action.date === today) return '今天';
  if (action.date === addDays(today, -1)) return '昨天';
  const { year, month, day } = dateParts(action.date);
  return year === String(YEAR) ? `${month}月${day}日` : `${year}.${month}.${day}`;
}

function formatClock(ts) {
  const date = new Date(Number(ts) || Date.now());
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function yearPosition() {
  const key = todayKey();
  const { year, month } = dateParts(key);
  if (year < YEAR) {
    return {
      phase: 'before',
      day: 0,
      daysToStart: Math.max(0, dayDiff(key, `${YEAR}-01-01`)),
      progress: 0,
      season: 0
    };
  }
  if (year > YEAR) {
    return { phase: 'after', day: 365, daysToStart: 0, progress: 100, season: 4 };
  }
  const day = dayDiff(`${YEAR}-01-01`, key) + 1;
  return {
    phase: 'during',
    day,
    daysToStart: 0,
    progress: clamp((day / 365) * 100, 0, 100),
    season: Math.floor((month - 1) / 3) + 1
  };
}

function seasonMeta(season) {
  const number = [1, 2, 3, 4].includes(Number(season)) ? Number(season) : 0;
  const info = QUEST_SEASONS[number] || QUEST_SEASONS[0];
  return {
    number,
    name: info.name,
    line: info.line,
    label: `S${number} · ${info.name}`
  };
}

function formSeason() {
  const current = yearPosition().season;
  return current >= 1 ? current : 1;
}

/* =========================================================
   Runtime state (browser only)
   ========================================================= */

let state = null;

const ui = {
  onboarding: null,
  modal: null,
  confirm: null,
  questFilter: 'all',
  bingoEdit: false,
  lastDay: todayKey(),
  animateNext: true,
  deferredInstallPrompt: null,
  pendingImport: null,
  storageWarned: false
};

/* =========================================================
   Defaults, normalisation and storage
   ========================================================= */

function makeDefaultBingo() {
  return BINGO_DEFAULT.map((text, index) => ({
    id: uid('w'),
    text,
    done: index === BINGO_FREE_INDEX,
    free: index === BINGO_FREE_INDEX
  }));
}

function createOnboardingDraft() {
  return {
    step: 0,
    name: '',
    keyword: '',
    identity: '',
    statIds: DEFAULT_STATS.map((stat) => stat.id),
    questTitle: '',
    questWhy: '',
    questStatId: 'mind',
    firstStep: ''
  };
}

function cleanOnboardingDraft(raw) {
  const draft = createOnboardingDraft();
  if (!raw || typeof raw !== 'object') return draft;
  draft.step = clamp(Number(raw.step) || 0, 0, 3);
  draft.name = cleanText(raw.name, 24);
  draft.keyword = cleanText(raw.keyword, 12);
  draft.identity = cleanText(raw.identity, 120);
  const ids = Array.isArray(raw.statIds) ? raw.statIds.filter((id) => STAT_MAP[id]) : [];
  if (ids.length >= 3) draft.statIds = Array.from(new Set(ids));
  else draft.statIds = DEFAULT_STATS.map((stat) => stat.id);
  draft.questTitle = cleanText(raw.questTitle, 80);
  draft.questWhy = cleanText(raw.questWhy, 200);
  draft.questStatId = draft.statIds.includes(raw.questStatId) ? raw.questStatId : draft.statIds[0];
  draft.firstStep = cleanText(raw.firstStep, 80);
  return draft;
}

function loadOnboardingDraft() {
  try {
    const raw = sessionStorage.getItem(ONB_DRAFT_KEY);
    if (!raw) return null;
    return cleanOnboardingDraft(JSON.parse(raw));
  } catch (error) {
    return null;
  }
}

function saveOnboardingDraft() {
  if (!ui.onboarding) return;
  try {
    sessionStorage.setItem(ONB_DRAFT_KEY, JSON.stringify(ui.onboarding));
  } catch (error) {
    /* Session storage is a convenience, not a requirement. */
  }
}

function clearOnboardingDraft() {
  try {
    sessionStorage.removeItem(ONB_DRAFT_KEY);
  } catch (error) {
    /* ignore */
  }
}

function normalizeState(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const src = raw.data && typeof raw.data === 'object' ? raw.data : raw;
  if (!src || typeof src !== 'object') return null;
  if (!src.profile || typeof src.profile !== 'object') return null;
  if (!Array.isArray(src.stats) || !Array.isArray(src.actions) || !Array.isArray(src.quests)) return null;

  const selectedIds = [];
  for (const item of src.stats) {
    const id = typeof item === 'string' ? item : item && item.id;
    if (STAT_MAP[id] && !selectedIds.includes(id)) selectedIds.push(id);
  }
  if (!selectedIds.length) selectedIds.push(...DEFAULT_STATS.map((stat) => stat.id));
  for (const stat of DEFAULT_STATS) {
    if (selectedIds.length >= 3) break;
    if (!selectedIds.includes(stat.id)) selectedIds.push(stat.id);
  }

  const stats = selectedIds.map((id) => ({ ...STAT_MAP[id] }));
  const statSet = new Set(selectedIds);
  const fallbackStat = selectedIds[0];

  const profile = {
    name: cleanText(src.profile.name, 24) || '我',
    keyword: cleanText(src.profile.keyword, 12) || '生长',
    identity: cleanText(src.profile.identity, 120) || '我在成为自己的路上。'
  };

  const letter = str(src.letter).slice(0, 12000);

  let bingo;
  if (Array.isArray(src.bingo) && src.bingo.length === 25) {
    bingo = Array.from({ length: 25 }, (_, index) => {
      const isFree = index === BINGO_FREE_INDEX;
      const item = src.bingo[index] && typeof src.bingo[index] === 'object' ? src.bingo[index] : {};
      return {
        id: typeof item.id === 'string' && item.id ? item.id : uid('w'),
        text: isFree ? '成为自己' : (cleanText(item.text, 24) || BINGO_DEFAULT[index]),
        done: isFree ? true : Boolean(item.done),
        free: isFree
      };
    });
  } else {
    bingo = makeDefaultBingo();
  }

  const quests = [];
  for (const rawQuest of src.quests) {
    if (!rawQuest || typeof rawQuest !== 'object') continue;
    const title = cleanText(rawQuest.title, 80);
    if (!title) continue;
    const statId = statSet.has(rawQuest.statId) ? rawQuest.statId : fallbackStat;
    const milestones = Array.isArray(rawQuest.milestones)
      ? rawQuest.milestones
          .map((milestone) => ({
            id: milestone && typeof milestone.id === 'string' && milestone.id ? milestone.id : uid('m'),
            text: cleanText(milestone && milestone.text, 80),
            done: Boolean(milestone && milestone.done)
          }))
          .filter((milestone) => milestone.text)
      : [];
    quests.push({
      id: typeof rawQuest.id === 'string' && rawQuest.id ? rawQuest.id : uid('q'),
      title,
      why: cleanText(rawQuest.why, 200),
      statId,
      season: clamp(Math.round(Number(rawQuest.season) || 1), 1, 4),
      done: Boolean(rawQuest.done),
      milestones,
      createdAt: str(rawQuest.createdAt) || new Date().toISOString()
    });
  }

  const habits = [];
  for (const rawHabit of src.habits || []) {
    if (!rawHabit || typeof rawHabit !== 'object') continue;
    const title = cleanText(rawHabit.title, 60);
    if (!title) continue;
    const rawXp = Number(rawHabit.xp);
    habits.push({
      id: typeof rawHabit.id === 'string' && rawHabit.id ? rawHabit.id : uid('h'),
      title,
      statId: statSet.has(rawHabit.statId) ? rawHabit.statId : fallbackStat,
      xp: HABIT_XP_TIERS.includes(rawXp) ? rawXp : 8,
      createdAt: str(rawHabit.createdAt) || new Date().toISOString()
    });
  }

  const actions = [];
  for (const rawAction of src.actions) {
    if (!rawAction || typeof rawAction !== 'object') continue;
    const title = cleanText(rawAction.title, 160);
    if (!title) continue;
    const rawXp = Math.round(Number(rawAction.xp) || 0);
    if (rawXp <= 0) continue;
    const date = isValidDateKey(rawAction.date) ? rawAction.date : todayKey();
    const type = ['custom', 'micro', 'habit', 'milestone', 'bingo', 'quest'].includes(rawAction.type)
      ? rawAction.type
      : 'custom';
    actions.push({
      id: typeof rawAction.id === 'string' && rawAction.id ? rawAction.id : uid('a'),
      date,
      ts: Number.isFinite(Number(rawAction.ts)) ? Number(rawAction.ts) : Date.now(),
      title,
      dimensionId: statSet.has(rawAction.dimensionId) ? rawAction.dimensionId : fallbackStat,
      minutes: clamp(Math.round(Number(rawAction.minutes) || 0), 0, 1440),
      xp: clamp(rawXp, 1, 2000),
      type,
      refId: typeof rawAction.refId === 'string' ? rawAction.refId : '',
      note: cleanText(rawAction.note, 240)
    });
  }

  const validAchievements = new Set(ACHIEVEMENTS.map((achievement) => achievement.id));
  const achievements = Array.isArray(src.achievements)
    ? Array.from(new Set(src.achievements.filter((id) => validAchievements.has(id))))
    : [];

  return {
    version: 1,
    createdAt: str(src.createdAt) || new Date().toISOString(),
    profile,
    stats,
    quests,
    habits,
    bingo,
    actions,
    achievements,
    letter
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return normalizeState(JSON.parse(raw));
  } catch (error) {
    return null;
  }
}

function saveState() {
  if (!state) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    if (!ui.storageWarned) {
      ui.storageWarned = true;
      showToast('浏览器没有允许保存数据，请退出无痕模式，或尽快导出备份。', { mark: '注意', tone: 'warn' });
    }
  }
}

function saveOnbDraftSilently() {
  saveOnboardingDraft();
}

/* =========================================================
   Metrics — XP, levels, streaks, quests, bingo
   ========================================================= */

function levelInfo(xp, base) {
  const safeXp = Math.max(0, Number(xp) || 0);
  let level = 1;
  let floorXp = 0;
  let need = base;
  while (safeXp >= floorXp + need && level < 99) {
    floorXp += need;
    level += 1;
    need = base * level;
  }
  return {
    level,
    current: safeXp - floorXp,
    need,
    pct: need > 0 ? clamp(((safeXp - floorXp) / need) * 100, 0, 100) : 0,
    total: safeXp
  };
}

function playerTitle(level) {
  return PLAYER_TITLES[Math.min(Math.max(level, 1) - 1, PLAYER_TITLES.length - 1)];
}

function statById(id) {
  return state ? state.stats.find((stat) => stat.id === id) || null : null;
}

function resolveStat(id) {
  return statById(id) || (state && state.stats[0]) || { ...DEFAULT_STATS[0] };
}

function statXp(statId) {
  if (!state) return 0;
  return state.actions.reduce((sum, action) => sum + (action.dimensionId === statId ? action.xp : 0), 0);
}

function streakFromDays(daySet) {
  const today = todayKey();
  const pastDays = Array.from(daySet).filter((day) => day <= today).sort();
  let current = 0;
  let cursor = daySet.has(today) ? today : addDays(today, -1);
  while (daySet.has(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }
  let longest = 0;
  let run = 0;
  let previous = null;
  for (const day of pastDays) {
    if (previous && dayDiff(previous, day) === 1) run += 1;
    else run = 1;
    longest = Math.max(longest, run);
    previous = day;
  }
  return { current, longest };
}

function habitStreak(habitId) {
  if (!state) return { current: 0, longest: 0 };
  return streakFromDays(new Set(state.actions.filter((action) => action.type === 'habit' && action.refId === habitId).map((action) => action.date)));
}

function getBingoInfo() {
  const items = state ? state.bingo : [];
  const lines = [
    [0, 1, 2, 3, 4],
    [5, 6, 7, 8, 9],
    [10, 11, 12, 13, 14],
    [15, 16, 17, 18, 19],
    [20, 21, 22, 23, 24],
    [0, 5, 10, 15, 20],
    [1, 6, 11, 16, 21],
    [2, 7, 12, 17, 22],
    [3, 8, 13, 18, 23],
    [4, 9, 14, 19, 24],
    [0, 6, 12, 18, 24],
    [4, 8, 12, 16, 20]
  ];
  const completedLines = lines.filter((line) => line.every((index) => items[index] && items[index].done));
  const highlighted = new Set();
  for (const line of completedLines) for (const index of line) highlighted.add(index);
  return {
    lines: completedLines,
    highlighted,
    doneCount: items.filter((item, index) => index !== BINGO_FREE_INDEX && item.done).length
  };
}

function computeMetrics() {
  const actions = state ? state.actions : [];
  const totalXp = actions.reduce((sum, action) => sum + action.xp, 0);
  const activeDays = new Set(actions.filter((action) => action.date <= todayKey()).map((action) => action.date));
  const statItems = (state ? state.stats : []).map((stat) => {
    const xp = statXp(stat.id);
    return { ...stat, xp, level: levelInfo(xp, 60) };
  });
  const bingo = getBingoInfo();
  return {
    totalXp,
    player: levelInfo(totalXp, 100),
    title: playerTitle(levelInfo(totalXp, 100).level),
    statItems,
    actions,
    actionsCount: actions.length,
    activeDays,
    streak: streakFromDays(activeDays),
    questsDone: state ? state.quests.filter((quest) => quest.done).length : 0,
    questsTotal: state ? state.quests.length : 0,
    bingo,
    letterLength: state ? str(state.letter).trim().length : 0
  };
}

function collectAchievements() {
  if (!state) return [];
  const metrics = computeMetrics();
  const unlocked = new Set(state.achievements);
  const fresh = [];
  for (const achievement of ACHIEVEMENTS) {
    if (!unlocked.has(achievement.id) && achievement.test(metrics)) {
      state.achievements.push(achievement.id);
      fresh.push(achievement);
    }
  }
  return fresh;
}

function questProgress(quest) {
  const total = quest.milestones.length;
  const done = quest.milestones.filter((milestone) => milestone.done).length;
  const pct = quest.done ? 100 : total > 0 ? (done / total) * 100 : 0;
  return { total, done, pct };
}

function weekData() {
  const today = todayKey();
  const start = startOfWeekKey(today);
  const days = Array.from({ length: 7 }, (_, index) => {
    const key = addDays(start, index);
    const xp = state ? state.actions.filter((action) => action.date === key).reduce((sum, action) => sum + action.xp, 0) : 0;
    return { key, xp, isToday: key === today, label: WEEKDAYS[index] };
  });
  return { start, days, total: days.reduce((sum, day) => sum + day.xp, 0) };
}

/* =========================================================
   Event / view constants used by the templates below
   ========================================================= */

const ACTION_TYPE_LABELS = {
  custom: '行动卡',
  micro: '5 分钟',
  habit: '习惯',
  milestone: '下一步',
  bingo: '心愿',
  quest: '主线'
};

/* =========================================================
   XP helpers
   ========================================================= */

function xpForMinutes(minutes) {
  const amount = Number(minutes) || 0;
  if (amount <= 5) return 5;
  return Math.round(5 + (amount - 5) * 0.65);
}

function currentTodayHabitAction(habitId) {
  if (!state) return null;
  const today = todayKey();
  return state.actions.find((action) => action.type === 'habit' && action.refId === habitId && action.date === today) || null;
}

function findQuest(questId) {
  return state ? state.quests.find((quest) => quest.id === questId) || null : null;
}

function findHabit(habitId) {
  return state ? state.habits.find((habit) => habit.id === habitId) || null : null;
}

/* =========================================================
   DOM roots and device capabilities
   ========================================================= */

const appRoot = document.getElementById('app');
const overlayRoot = document.getElementById('overlay-root');
const toastRoot = document.getElementById('toast-root');
const confettiRoot = document.getElementById('confetti-root');
const importInput = document.getElementById('import-file');

const USER_AGENT = navigator.userAgent || '';
const IS_IOS = /iPhone|iPad|iPod/i.test(USER_AGENT) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const IS_ANDROID = /Android/i.test(USER_AGENT);
const IS_IN_APP = /MicroMessenger|XiaoHongShu|\bxhs\b|Weibo|QQ\/|DingTalk|AlipayClient|Instagram|FBAN|FBAV/i.test(USER_AGENT);
const KEYWORD_CHIPS = ['专注', '松弛', '生长', '勇敢', '清醒', '自由', '扎根', '笃定'];
const QUEST_SUGGESTIONS = [
  { title: '读完 12 本书', statId: 'mind' },
  { title: '连续运动 100 天', statId: 'body' },
  { title: '完成一个个人作品', statId: 'craft' },
  { title: '存下一笔「底气钱」', statId: 'wealth' },
  { title: '每月认真陪家人一次', statId: 'bonds' },
  { title: '学会一项新技能', statId: 'craft' }
];

function isStandaloneMode() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function isInAppBrowser() {
  return IS_IN_APP;
}

function platformLabel() {
  if (isInAppBrowser()) return 'app';
  if (IS_IOS) return 'ios';
  if (IS_ANDROID) return 'android';
  return 'desktop';
}

/* =========================================================
   Shared template pieces
   ========================================================= */

function desktopDeco() {
  return `
    <div class="desktop-deco" aria-hidden="true">
      <div class="deco-year">2027</div>
      <p class="deco-note">把今年，<br>玩成你的<br>代表作。</p>
      <span class="deco-en">BECOMING 2027<br>YOUR YEAR, YOUR GAME</span>
    </div>
  `;
}

function brandMarkup(link = true) {
  const tag = link ? 'a' : 'div';
  const attributes = link ? ' href="#today" aria-label="养成 2027，回到今天"' : '';
  return `
    <${tag} class="brand"${attributes}>
      <span class="brand-mark">27</span>
      <span class="brand-copy"><strong>养成 2027</strong><small>YOUR YEAR, YOUR GAME</small></span>
    </${tag}>
  `;
}

function statChip(stat, extraClass = '') {
  return `<span class="stat-chip ${extraClass}" style="--stat-bg:${stat.bg}"><span class="stat-emoji">${stat.emoji}</span>${esc(stat.name)}</span>`;
}

function seasonPill(season) {
  const meta = seasonMeta(season);
  const current = yearPosition().season;
  return `<span class="pill ${season === current ? 'yellow' : ''}">${esc(meta.label)}</span>`;
}

function yearTeaserText() {
  const position = yearPosition();
  if (position.phase === 'before') return position.daysToStart > 0 ? `距 2027 开局还有 ${position.daysToStart} 天` : '2027 明天开始';
  if (position.phase === 'during') return `2027 已过 ${position.day} 天`;
  return '2027 已收官';
}

function yearStatusText() {
  const position = yearPosition();
  if (position.phase === 'before') return `距开局 ${position.daysToStart} 天`;
  if (position.phase === 'during') return `第 ${pad3(position.day)} 天 / 365`;
  return '2027 已收官';
}

function pageHead(eyebrow, title, lead, action = '') {
  return `
    <header class="page-head">
      <div class="page-head-copy">
        <span class="eyebrow">${eyebrow}</span>
        <h1 class="page-title">${title}</h1>
        ${lead ? `<p class="page-lead">${lead}</p>` : ''}
      </div>
      ${action}
    </header>
  `;
}

function emptyCard({ iconName = 'info', title, text, action = '' }) {
  return `
    <div class="empty-card">
      <span class="empty-icon">${icon(iconName)}</span>
      <h3>${title}</h3>
      ${text ? `<p>${text}</p>` : ''}
      ${action}
    </div>
  `;
}

function installInAppNote() {
  return `
    <div class="install-note">
      ${icon('info')}
      <div>
        <strong>你正在 App 内打开这个页面</strong>
        请点右上角菜单，选择「在浏览器中打开」。这样进度才更安稳，也能把游戏添加到主屏幕。
      </div>
    </div>
  `;
}

/* =========================================================
   Onboarding
   ========================================================= */

function normalizeOnbDestination(draft) {
  if (draft.step < 1 || draft.step > 3) draft.step = 0;
  if (!draft.statIds.includes(draft.questStatId)) draft.questStatId = draft.statIds[0];
  return draft;
}

function readOnbProfileFields() {
  if (!ui.onboarding) return;
  const name = $('#onb-name');
  const keyword = $('#onb-keyword');
  const identity = $('[name="onb-identity"]');
  if (name) ui.onboarding.name = cleanText(name.value, 24);
  if (keyword) ui.onboarding.keyword = cleanText(keyword.value, 12);
  if (identity) ui.onboarding.identity = cleanText(identity.value, 120);
}

function readOnbQuestFields() {
  if (!ui.onboarding) return;
  const title = $('[name="onb-quest-title"]');
  const why = $('[name="onb-quest-why"]');
  const firstStep = $('[name="onb-first-step"]');
  const stat = $('[name="onb-quest-stat"]');
  if (title) ui.onboarding.questTitle = cleanText(title.value, 80);
  if (why) ui.onboarding.questWhy = cleanText(why.value, 200);
  if (firstStep) ui.onboarding.firstStep = cleanText(firstStep.value, 80);
  if (stat && ui.onboarding.statIds.includes(stat.value)) ui.onboarding.questStatId = stat.value;
}

function goOnbStep(step) {
  if (!ui.onboarding) return;
  ui.onboarding.step = clamp(Number(step) || 0, 0, 3);
  normalizeOnbDestination(ui.onboarding);
  saveOnbDraftSilently();
  renderAll({ scrollTop: true });
}

function onboardingProgressTop(step) {
  return `
    <header class="onb-top">
      <button class="icon-btn small onb-back" type="button" data-action="onb-back" aria-label="返回上一步">${icon('arrowRight')}</button>
      <div class="onb-progress" aria-label="第 ${step} 步，共 3 步">
        ${[1, 2, 3].map((number) => `<i class="${number <= step ? 'on' : ''}"></i>`).join('')}
      </div>
      <span class="onb-top-note">0${step} / 03</span>
    </header>
  `;
}

function onboardingWelcome() {
  return `
    <div class="onb onb-welcome">
      <header class="onb-top">
        ${brandMarkup(false)}
        <span class="onb-top-note">2027<br>自我养成计划</span>
      </header>
      <main class="onb-main">
        <span class="eyebrow">A GAME CALLED YOUR 2027</span>
        <div class="year-ghost" aria-hidden="true">2027</div>
        <h1>把自己，<br><span class="hl">再养一遍。</span></h1>
        <p class="onb-lead">把 2027 当成一场养成游戏：每天做一件小事，攒经验、升属性、过主线。到了年底，你会收获一个比年初更像自己的自己。</p>

        <div class="onb-mechanics" aria-label="游戏玩法">
          <span class="mechanic-chip"><b>NOW</b>${esc(yearTeaserText())}</span>
          <span class="mechanic-chip"><b>01</b>主线任务</span>
          <span class="mechanic-chip"><b>02</b>属性升级</span>
          <span class="mechanic-chip"><b>03</b>5 分钟启动</span>
          <span class="mechanic-chip"><b>04</b>心愿宾果</span>
        </div>

        <div class="onb-actions">
          <button class="btn primary large block" type="button" data-action="onb-start">开始创建我的 2027 ${icon('arrowRight')}</button>
          <button class="btn ghost block" type="button" data-action="onb-import">${icon('upload')} 导入旧存档</button>
        </div>
        <p class="onb-privacy">无需注册 · 数据只保存在这台设备里 · 可以添加到主屏幕</p>
        ${isStandaloneMode() ? '' : `<button class="onb-install-button" type="button" data-action="install">${icon('install')} 先安装到主屏幕，再开始</button>`}

        ${isInAppBrowser() ? installInAppNote() : ''}

        <div class="onb-preview" aria-label="示例玩家卡片">
          <div class="preview-head"><span>示例玩家卡片 · PLAYER PROFILE</span><span class="preview-level">LV.07</span></div>
          <div class="preview-name">把日子过成作品的人</div>
          <div class="preview-sub">一个说到做到、把生活过得有意思的人。</div>
          <div class="preview-bar"><i></i></div>
          <div class="preview-chips">
            <span class="preview-chip">+5 XP 已入账</span>
            <span class="preview-chip">连续 21 天</span>
            <span class="preview-chip">主线 3 / 5</span>
          </div>
        </div>
      </main>
    </div>
  `;
}

function onboardingProfileStep(draft) {
  return `
    <div class="onb onb-step">
      ${onboardingProgressTop(1)}
      <main class="onb-main">
        <div class="onb-step-head">
          <span class="eyebrow">STEP 01 / 03 — PLAYER PROFILE</span>
          <h1>先给自己，<br>建个档案。</h1>
          <p>不是实名登记。只是让这场游戏，有一个属于你的称呼。</p>
        </div>
        <form class="onb-form" data-form="ob-profile">
          <label class="field" for="onb-name">
            <span class="field-label">玩家昵称</span>
            <input class="input" id="onb-name" name="onb-name" type="text" maxlength="24" value="${esc(draft.name)}" placeholder="怎么称呼你？" autocomplete="nickname" required>
          </label>
          <div class="field">
            <label class="field-label" for="onb-keyword">2027 年的关键词 <small>选填</small></label>
            <input class="input" id="onb-keyword" name="onb-keyword" type="text" maxlength="12" value="${esc(draft.keyword)}" placeholder="比如：专注、松弛、生长" autocomplete="off">
            <div class="chip-row">
              ${KEYWORD_CHIPS.map((keyword) => `<button class="chip-btn ${draft.keyword === keyword ? 'on' : ''}" type="button" data-action="onb-keyword" data-value="${keyword}">${keyword}</button>`).join('')}
            </div>
          </div>
          <label class="field" for="onb-identity">
            <span class="field-label">你今年的身份设定 <small>选填</small></span>
            <textarea class="textarea" id="onb-identity" name="onb-identity" maxlength="120" rows="2" placeholder="我是一个……的人">${esc(draft.identity)}</textarea>
          </label>
          <div class="form-note">只是给这一年定个调。之后都能在「我的」里改。</div>
          <div class="form-actions">
            <button class="btn primary block" type="submit">下一步：选属性 ${icon('arrowRight')}</button>
          </div>
        </form>
      </main>
    </div>
  `;
}

function onboardingStatsStep(draft) {
  const count = draft.statIds.length;
  return `
    <div class="onb onb-step">
      ${onboardingProgressTop(2)}
      <main class="onb-main">
        <div class="onb-step-head">
          <span class="eyebrow">STEP 02 / 03 — ATTRIBUTES</span>
          <h1>今年，<br>想养哪几项？</h1>
          <p>至少选 3 项。你做的每件小事，都会变成它们的经验值。</p>
        </div>
        <div class="stat-pick-grid">
          ${DEFAULT_STATS.map((stat) => {
            const selected = draft.statIds.includes(stat.id);
            return `
              <button class="stat-pick ${selected ? 'on' : ''}" type="button" data-action="onb-toggle-stat" data-id="${stat.id}" aria-pressed="${selected}">
                <span class="stat-pick-icon" style="--stat-bg:${stat.bg}">${stat.emoji}</span>
                <span class="stat-pick-copy"><strong>${stat.name}</strong><small>${stat.desc}</small></span>
                <span class="pick-mark">${selected ? icon('check') : ''}</span>
              </button>
            `;
          }).join('')}
        </div>
        <div class="onb-toolbar">
          <span class="onb-count">已选 <strong>${count}</strong> 项 · 至少 3 项</span>
          <button class="btn primary" type="button" data-action="onb-next-stat" ${count < 3 ? 'disabled' : ''}>继续：定主线 ${icon('arrowRight')}</button>
        </div>
        <p class="form-note" style="margin-top:12px">选上的属性，会出现在你之后的「养成面板」里。</p>
      </main>
    </div>
  `;
}

function onboardingQuestStep(draft) {
  return `
    <div class="onb onb-step">
      ${onboardingProgressTop(3)}
      <main class="onb-main">
        <div class="onb-step-head">
          <span class="eyebrow">STEP 03 / 03 — MAIN QUEST</span>
          <h1>给今年，<br>挖一条主线。</h1>
          <p>不用定得完美。写下一件你真心想完成的事，再给它拆一个很小的下一步。</p>
        </div>
        <form class="onb-form" data-form="ob-quest">
          <div class="field">
            <span class="field-label">先挑一个灵感 <small>或者自己写</small></span>
            <div class="onb-suggest">
              ${QUEST_SUGGESTIONS.map((suggestion) => `<button class="chip-btn" type="button" data-action="onb-suggest-quest" data-title="${esc(suggestion.title)}" data-stat="${suggestion.statId}">${esc(suggestion.title)}</button>`).join('')}
            </div>
          </div>
          <label class="field" for="onb-quest-title">
            <span class="field-label">主线任务 <small>可以先跳过</small></span>
            <input class="input" id="onb-quest-title" name="onb-quest-title" type="text" maxlength="80" value="${esc(draft.questTitle)}" placeholder="例如：读完 12 本书" autocomplete="off">
          </label>
          <label class="field" for="onb-quest-why">
            <span class="field-label">为什么是这件事？ <small>选填</small></span>
            <textarea class="textarea" id="onb-quest-why" name="onb-quest-why" maxlength="200" rows="2" placeholder="写一句真正能推动你的理由。">${esc(draft.questWhy)}</textarea>
          </label>
          <div class="form-row">
            <label class="field" for="onb-quest-stat">
              <span class="field-label">它属于哪项属性</span>
              <select class="select" id="onb-quest-stat" name="onb-quest-stat">
                ${draft.statIds.map((id) => {
                  const stat = STAT_MAP[id];
                  return `<option value="${id}" ${draft.questStatId === id ? 'selected' : ''}>${stat.emoji} ${stat.name}</option>`;
                }).join('')}
              </select>
            </label>
            <label class="field" for="onb-first-step">
              <span class="field-label">第一步 <small>选填</small></span>
              <input class="input" id="onb-first-step" name="onb-first-step" type="text" maxlength="80" value="${esc(draft.firstStep)}" placeholder="例如：今晚读第一章" autocomplete="off">
            </label>
          </div>
          <div class="onb-quest-tip">主线可以先进去再改。真正重要的是：先有一个想去的方向。</div>
          <div class="form-actions">
            <button class="btn primary block" type="submit">开始我的 2027 ${icon('arrowRight')}</button>
            <button class="onb-back-text" type="button" data-action="onb-back">返回上一步</button>
          </div>
        </form>
      </main>
    </div>
  `;
}

function renderOnboarding(options = {}) {
  if (!ui.onboarding) ui.onboarding = loadOnboardingDraft() || createOnboardingDraft();
  normalizeOnbDestination(ui.onboarding);
  const draft = ui.onboarding;
  let content;
  if (draft.step === 1) content = onboardingProfileStep(draft);
  else if (draft.step === 2) content = onboardingStatsStep(draft);
  else if (draft.step === 3) content = onboardingQuestStep(draft);
  else content = onboardingWelcome();

  appRoot.innerHTML = `${desktopDeco()}<div class="shell onb-shell">${content}</div>`;
  renderOverlay();
  document.body.classList.toggle('locked', Boolean(ui.modal || ui.confirm));
  if (options.scrollTop) window.scrollTo(0, 0);
}

function scoreOnboardingState(draft) {
  const stats = draft.statIds.map((id) => ({ ...STAT_MAP[id] }));
  const statIds = new Set(draft.statIds);
  const quests = [];
  if (draft.questTitle) {
    const milestones = [];
    if (draft.firstStep) {
      milestones.push({ id: uid('m'), text: cleanText(draft.firstStep, 80), done: false });
    }
    quests.push({
      id: uid('q'),
      title: cleanText(draft.questTitle, 80),
      why: cleanText(draft.questWhy, 200),
      statId: statIds.has(draft.questStatId) ? draft.questStatId : stats[0].id,
      season: formSeason(),
      done: false,
      milestones,
      createdAt: new Date().toISOString()
    });
  }
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    profile: {
      name: cleanText(draft.name, 24) || '我',
      keyword: cleanText(draft.keyword, 12) || '生长',
      identity: cleanText(draft.identity, 120) || '我在成为自己的路上。'
    },
    stats,
    quests,
    habits: [],
    bingo: makeDefaultBingo(),
    actions: [],
    achievements: [],
    letter: ''
  };
}

function finishOnboarding() {
  if (!ui.onboarding) return;
  const draft = ui.onboarding;
  readOnbProfileFields();
  readOnbQuestFields();
  if (draft.statIds.length < 3) {
    showToast('至少保留 3 项属性，再开始你的 2027。', { mark: '等等', tone: 'warn' });
    goOnbStep(2);
    return;
  }
  state = scoreOnboardingState(draft);
  saveState();
  clearOnboardingDraft();
  ui.onboarding = null;
  ui.questFilter = 'all';
  ui.bingoEdit = false;
  history.replaceState(null, '', '#today');
  ui.animateNext = true;
  renderAll({ scrollTop: true, animate: true });
  showToast(`开局成功。欢迎你，${state.profile.name}。`, { mark: '2027', tone: 'gold' });
}

function importedStateIntoApp(nextState) {
  state = nextState;
  collectAchievements();
  saveState();
  clearOnboardingDraft();
  ui.onboarding = null;
  ui.modal = null;
  ui.confirm = null;
  ui.pendingImport = null;
  ui.questFilter = 'all';
  ui.bingoEdit = false;
  history.replaceState(null, '', '#today');
  ui.animateNext = true;
  renderAll({ scrollTop: true, animate: true });
  showToast('备份已恢复，进度回来了。', { mark: '已导入', tone: 'good' });
}

/* =========================================================
   App shell
   ========================================================= */

function topbarMarkup() {
  return `
    <header class="topbar">
      <div class="topbar-inner">
        ${brandMarkup()}
        <div class="topbar-actions">
          <button class="topbar-add" type="button" data-action="open-action" aria-label="记录一次行动">${icon('plus')}<span>行动</span></button>
        </div>
      </div>
    </header>
  `;
}

function tabbarMarkup(activeView) {
  return `
    <nav class="tabbar" aria-label="主导航">
      <div class="tabbar-inner">
        ${NAV_ITEMS.map((item) => `
          <a class="tab" href="#${item.id}" ${activeView === item.id ? 'aria-current="page"' : ''}>
            <span class="tab-icon">${icon(item.icon)}</span>
            <span>${item.label}</span>
          </a>
        `).join('')}
      </div>
    </nav>
  `;
}

function getRoute() {
  const hash = (location.hash || '').replace(/^#/, '').split('?')[0];
  return VIEW_IDS.includes(hash) ? hash : 'today';
}

function renderApp(options = {}) {
  const view = getRoute();
  const views = { today: viewToday, quests: viewQuests, stats: viewStats, wishes: viewWishes, me: viewMe };
  const content = (views[view] || viewToday)();
  const animate = Boolean(options.animate);
  appRoot.innerHTML = `
    ${desktopDeco()}
    <div class="shell app-shell">
      ${topbarMarkup()}
      <main id="main" class="page view view-${view} ${animate ? 'page-enter' : ''}">
        ${content}
      </main>
      ${tabbarMarkup(view)}
    </div>
  `;
  renderOverlay({ sheetScrollTop: options.sheetScrollTop || 0 });
  document.body.classList.toggle('locked', Boolean(ui.modal || ui.confirm));
}

function renderAll(options = {}) {
  const currentY = window.scrollY;
  if (!state) {
    renderOnboarding(options);
    return;
  }
  renderApp(options);
  if (options.scrollTop) window.scrollTo(0, 0);
  else window.scrollTo(0, currentY);
  ui.lastDay = todayKey();
}

/* =========================================================
   View: Today
   ========================================================= */

function pickFocusQuest(season) {
  const active = state.quests.filter((quest) => !quest.done);
  if (!active.length) return null;
  let pool = active.filter((quest) => quest.season === season);
  if (season === 0) pool = active.filter((quest) => quest.season === 1);
  if (!pool.length) pool = active;
  return pool.slice().sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))[0];
}

function questCardMarkup(quest) {
  const stat = resolveStat(quest.statId);
  const progress = questProgress(quest);
  const next = quest.milestones.find((milestone) => !milestone.done);
  let nextText;
  if (quest.done) nextText = '这条主线已经完成。';
  else if (next) nextText = `下一步：${next.text}`;
  else if (quest.milestones.length) nextText = '下一步都完成了，去给它盖章。';
  else nextText = '还没有拆下一步，先拆一个。';

  return `
    <button class="quest-card" type="button" data-action="open-quest-detail" data-id="${esc(quest.id)}" aria-label="查看主线任务：${esc(quest.title)}">
      <span class="quest-card-top">
        ${seasonPill(quest.season)}
        ${statChip(stat)}
      </span>
      <span class="quest-card-title">${esc(quest.title)}</span>
      <span class="quest-next">${esc(nextText)}</span>
      <span class="bar"><i style="width:${progress.pct.toFixed(1)}%;--bar-color:${stat.color}"></i></span>
      <span class="quest-card-foot">
        <span>${quest.done ? '已通关' : `${progress.done}/${progress.total} 步`}</span>
        <span>${quest.done ? '已盖章' : `查看 ${icon('arrowRight')}`}</span>
      </span>
    </button>
  `;
}

function habitRowMarkup(habit) {
  const stat = resolveStat(habit.statId);
  const done = Boolean(currentTodayHabitAction(habit.id));
  const streak = habitStreak(habit.id).current;
  return `
    <div class="habit-row ${done ? 'is-done' : ''}">
      <button class="habit-main" type="button" data-action="toggle-habit" data-id="${esc(habit.id)}" aria-pressed="${done}">
        <span class="check ${done ? 'on' : ''}">${done ? icon('check') : ''}</span>
        <span class="habit-copy">
          <strong>${esc(habit.title)}</strong>
          <small>${stat.emoji} ${esc(stat.name)} · ${streak > 0 ? `连续 ${streak} 天` : '今天开始'}</small>
        </span>
        <span class="habit-reward">+${habit.xp}</span>
      </button>
      <button class="icon-btn habit-edit" type="button" data-action="open-habit" data-id="${esc(habit.id)}" aria-label="编辑习惯：${esc(habit.title)}">${icon('edit')}</button>
    </div>
  `;
}

function weekCardMarkup() {
  const week = weekData();
  const maxXp = Math.max(1, ...week.days.map((day) => day.xp));
  return `
    <section class="card week-card" aria-label="本周能量">
      <div class="panel-head">
        <div><span class="eyebrow">THIS WEEK</span><h3>本周能量</h3></div>
        <span class="pill">${week.total} XP</span>
      </div>
      <div class="week-strip">
        ${week.days.map((day) => {
          const height = day.xp > 0 ? Math.max(10, Math.round((day.xp / maxXp) * 100)) : 0;
          return `
            <div class="week-day ${day.isToday ? 'today' : ''}" aria-label="${day.key}，${day.xp} XP">
              <span class="week-xp">${day.xp > 0 ? day.xp : ''}</span>
              <span class="week-bar">${day.xp > 0 ? `<i style="height:${height}%"></i>` : ''}</span>
              <small>${day.label}</small>
            </div>
          `;
        }).join('')}
      </div>
    </section>
  `;
}

function viewToday() {
  const metrics = computeMetrics();
  const position = yearPosition();
  const season = seasonMeta(position.season);
  const doneHabits = state.habits.filter((habit) => currentTodayHabitAction(habit.id)).length;
  const sortedHabits = state.habits.slice().sort((a, b) => {
    const aDone = currentTodayHabitAction(a.id) ? 1 : 0;
    const bDone = currentTodayHabitAction(b.id) ? 1 : 0;
    return aDone - bDone || String(a.createdAt).localeCompare(String(b.createdAt));
  });
  const activeQuests = state.quests.filter((quest) => !quest.done).length;
  const focusQuest = pickFocusQuest(position.season);
  const progressPct = clamp(metrics.player.pct, 0, 100);
  const name = state.profile.name || '我';
  const keyword = state.profile.keyword || '生长';
  const identity = state.profile.identity || '我在成为自己的路上。';

  const habitsContent = state.habits.length
    ? `<div class="card habit-card">
        ${sortedHabits.map(habitRowMarkup).join('')}
        ${doneHabits === state.habits.length ? '<p class="habit-complete">今日委托全部完成。给自己留一点掌声。</p>' : ''}
      </div>`
    : emptyCard({
        iconName: 'sun',
        title: '今天，只做一件小事',
        text: '把它变成一个 5 分钟就能完成的每日委托。点一下，就收经验。',
        action: `<button class="btn small primary" type="button" data-action="open-habit">${icon('plus')} 添加第一个习惯</button>`
      });

  const questContent = focusQuest
    ? questCardMarkup(focusQuest)
    : state.quests.length
      ? emptyCard({
          iconName: 'flag',
          title: '主线全部通关',
          text: '这一年的主线都被你拿下了。要不要再开一条新的？',
          action: `<button class="btn small primary" type="button" data-action="open-quest">${icon('plus')} 新主线</button>`
        })
      : emptyCard({
          iconName: 'flag',
          title: '给 2027 定一条主线',
          text: '它可以很大，但下一步要小到今天就做得完。',
          action: `<button class="btn small primary" type="button" data-action="open-quest">${icon('plus')} 新建主线</button>`
        });

  return `
    <div class="year-strip">
      <div class="year-strip-top">
        <span>2027 · ${season.name}</span>
        <span>${yearStatusText()}</span>
      </div>
      <div class="bar"><i style="width:${position.progress.toFixed(1)}%"></i></div>
    </div>

    <section class="hero-card" aria-label="玩家档案">
      <div class="hero-watermark" aria-hidden="true">2027</div>
      <div class="hero-top">
        <span class="eyebrow">PLAYER PROFILE</span>
        <div class="level-seal" aria-label="玩家等级 ${metrics.player.level}">
          <span class="level-kicker">LEVEL</span>
          <strong>${pad2(metrics.player.level)}</strong>
        </div>
      </div>
      <h1 class="hero-name">${esc(name)}</h1>
      <div class="hero-keyword"><span class="spark" aria-hidden="true">✦</span>YEAR WORD · ${esc(keyword)}</div>
      <blockquote class="hero-quote">“${esc(identity)}”</blockquote>
      <div class="hero-rank">${esc(metrics.title)}</div>
      <div class="xp-line">
        <span>${metrics.totalXp} XP</span>
        <span>距 Lv.${metrics.player.level + 1} 还差 ${Math.max(0, metrics.player.need - metrics.player.current)} XP</span>
      </div>
      <div class="bar light"><i style="width:${progressPct}%"></i></div>
      <div class="hero-metrics">
        <div><strong>${metrics.streak.current}</strong><span>连续行动天数</span></div>
        <div><strong>${metrics.actionsCount}</strong><span>已完成行动</span></div>
        <div><strong>${metrics.questsDone}</strong><span>主线已通关</span></div>
      </div>
    </section>

    <section class="section" aria-labelledby="today-habits-title">
      <div class="section-head">
        <div>
          <span class="eyebrow">DAILY QUESTS</span>
          <h2 id="today-habits-title">今日委托</h2>
        </div>
        <div class="section-meta">
          ${state.habits.length ? `<span>${doneHabits}/${state.habits.length}</span>` : ''}
          <button class="icon-btn small" type="button" data-action="open-habit" aria-label="添加每日习惯">${icon('plus')}</button>
        </div>
      </div>
      ${habitsContent}
    </section>

    <section class="section" aria-labelledby="today-quest-title">
      <div class="section-head">
        <div>
          <span class="eyebrow">MAIN QUEST</span>
          <h2 id="today-quest-title">年度主线</h2>
        </div>
        <div class="section-meta">
          ${activeQuests ? `<span>${activeQuests} 条进行中</span>` : ''}
          <button class="icon-btn small" type="button" data-action="open-quest" aria-label="新建主线任务">${icon('plus')}</button>
        </div>
      </div>
      ${questContent}
    </section>

    <button class="five-card" type="button" data-action="open-micro" aria-label="打开 5 分钟行动卡">
      <span class="five-number">5′</span>
      <span class="five-copy">
        <span class="eyebrow">FIVE-MINUTE START</span>
        <strong>先动一下，只要五分钟。</strong>
        <small>抽一张行动卡，做完就收经验。</small>
      </span>
      <span class="five-arrow" aria-hidden="true">→</span>
    </button>

    ${weekCardMarkup()}

    <p class="app-footer">每一次行动，都是在给想成为的自己投票。</p>
  `;
}

/* =========================================================
   View: Main quests
   ========================================================= */

function questItemMarkup(quest) {
  const stat = resolveStat(quest.statId);
  const progress = questProgress(quest);
  const previewMilestones = !quest.done ? quest.milestones.slice(0, 2) : [];
  return `
    <article class="card quest-item ${quest.done ? 'is-done' : ''}">
      <div class="quest-item-top">
        ${seasonPill(quest.season)}
        ${statChip(stat)}
        ${quest.done ? '<span class="done-stamp">CLEARED</span>' : ''}
      </div>
      <button class="quest-title-btn" type="button" data-action="open-quest-detail" data-id="${esc(quest.id)}">
        <span class="quest-title-text">${esc(quest.title)}</span>
      </button>
      ${quest.why ? `<p class="quest-why">${esc(quest.why)}</p>` : ''}
      <div class="bar"><i style="width:${progress.pct.toFixed(1)}%;--bar-color:${stat.color}"></i></div>
      <div class="quest-progress-meta">
        <span>${progress.total ? `${progress.done}/${progress.total} 个下一步` : '还没有拆下一步'}</span>
        <span>${Math.round(progress.pct)}%</span>
      </div>
      ${previewMilestones.length ? `
        <div class="quest-step-preview">
          ${previewMilestones.map((milestone) => `
            <button class="step-row ${milestone.done ? 'is-done' : ''}" type="button" data-action="toggle-milestone" data-quest="${esc(quest.id)}" data-id="${esc(milestone.id)}" aria-pressed="${milestone.done}">
              <span class="check ${milestone.done ? 'on' : ''}">${milestone.done ? icon('check') : ''}</span>
              <span class="step-text">${esc(milestone.text)}</span>
              <span class="step-xp">+${MILESTONE_XP}</span>
            </button>
          `).join('')}
        </div>
      ` : ''}
      <div class="quest-item-foot">
        <span class="quest-foot-count">${quest.done ? '已完成' : progress.total ? `还有 ${Math.max(0, progress.total - progress.done)} 步` : '等待拆解'}</span>
        <div class="row">
          <button class="btn small" type="button" data-action="open-quest-detail" data-id="${esc(quest.id)}">详情</button>
          <button class="btn small ${quest.done ? 'ghost' : 'primary'}" type="button" data-action="toggle-quest" data-id="${esc(quest.id)}">${quest.done ? '重开' : '完成'}</button>
        </div>
      </div>
    </article>
  `;
}

function viewQuests() {
  const currentSeason = yearPosition().season;
  const filter = ui.questFilter === 'all' ? 'all' : Number(ui.questFilter);
  const filtered = state.quests.filter((quest) => filter === 'all' || quest.season === filter);
  const sorted = filtered.slice().sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    if (filter === 'all') {
      const aCurrent = a.season === (currentSeason || 1) ? 0 : 1;
      const bCurrent = b.season === (currentSeason || 1) ? 0 : 1;
      if (aCurrent !== bCurrent) return aCurrent - bCurrent;
    }
    return String(a.createdAt).localeCompare(String(b.createdAt));
  });
  const activeCount = state.quests.filter((quest) => !quest.done).length;
  const completedCount = state.quests.filter((quest) => quest.done).length;

  const emptyContent = state.quests.length
    ? emptyCard({
        iconName: 'flag',
        title: '这个赛季还没有主线',
        text: '把一条真正在意的事，放进这个赛季里。',
        action: `<button class="btn small primary" type="button" data-action="open-quest">${icon('plus')} 在这个赛季新建</button>`
      })
    : emptyCard({
        iconName: 'flag',
        title: '主线任务，等一条真正想走的路',
        text: '先写下一件你想在 2027 完成的事。它不必完美，只要足够真实。',
        action: `<button class="btn small primary" type="button" data-action="open-quest">${icon('plus')} 新建主线任务</button>`
      });

  return `
    ${pageHead(
      'MAIN QUEST BOARD',
      '主线任务',
      '把大事，拆成今天能走的一步。',
      `<button class="btn primary small" type="button" data-action="open-quest">${icon('plus')} 新主线</button>`
    )}
    <div class="seg" role="group" aria-label="按赛季筛选主线任务">
      <button class="seg-btn" type="button" aria-pressed="${filter === 'all'}" data-action="set-quest-filter" data-value="all">全部</button>
      ${[1, 2, 3, 4].map((season) => `
        <button class="seg-btn" type="button" aria-pressed="${filter === season}" data-action="set-quest-filter" data-value="${season}">
          S${season} ${QUEST_SEASONS[season].name}
        </button>
      `).join('')}
    </div>
    <div class="quest-count">进行中 ${activeCount} 条 · 已通关 ${completedCount} 条</div>
    <div class="quest-list">
      ${sorted.length ? sorted.map(questItemMarkup).join('') : emptyContent}
    </div>
  `;
}

/* =========================================================
   View: Attributes
   ========================================================= */

function radarSvg() {
  const items = state.stats.map((stat) => {
    const xp = statXp(stat.id);
    return { ...stat, xp, level: levelInfo(xp, 60) };
  });
  const count = items.length;
  const cx = 180;
  const cy = 168;
  const radius = 104;
  const maxValue = Math.max(5, ...items.map((item) => item.level.level + item.level.pct / 100));
  const scale = Math.ceil(maxValue);
  const angleFor = (index) => -Math.PI / 2 + (index * 2 * Math.PI) / count;
  const pointFor = (index, value) => {
    const angle = angleFor(index);
    const r = radius * clamp(value / scale, 0, 1);
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
  };
  const polygonFor = (value) => items.map((_, index) => pointFor(index, value).map((coordinate) => coordinate.toFixed(1)).join(',')).join(' ');

  let svg = `<svg class="radar-svg" viewBox="0 0 360 336" role="img" aria-label="能力雷达图，共 ${count} 项属性">`;
  for (let ring = 1; ring <= 5; ring += 1) {
    svg += `<polygon class="radar-grid" points="${polygonFor((scale * ring) / 5)}"/>`;
  }
  items.forEach((_, index) => {
    const point = pointFor(index, scale);
    svg += `<line class="radar-axis" x1="${cx}" y1="${cy}" x2="${point[0].toFixed(1)}" y2="${point[1].toFixed(1)}"/>`;
  });
  const dataPoints = items.map((item, index) => pointFor(index, item.level.level + item.level.pct / 100));
  svg += `<polygon class="radar-shape" points="${dataPoints.map((point) => point.map((coordinate) => coordinate.toFixed(1)).join(',')).join(' ')}"/>`;
  dataPoints.forEach((point) => {
    svg += `<circle class="radar-dot" cx="${point[0].toFixed(1)}" cy="${point[1].toFixed(1)}" r="3.2"/>`;
  });
  items.forEach((item, index) => {
    const angle = angleFor(index);
    const dx = Math.cos(angle);
    const labelX = cx + dx * (radius + 35);
    const labelY = cy + Math.sin(angle) * (radius + 35);
    const anchor = dx > 0.25 ? 'start' : dx < -0.25 ? 'end' : 'middle';
    svg += `<text class="radar-label" x="${labelX.toFixed(1)}" y="${(labelY - 4).toFixed(1)}" text-anchor="${anchor}">${esc(item.name)}</text>`;
    svg += `<text class="radar-level" x="${labelX.toFixed(1)}" y="${(labelY + 8).toFixed(1)}" text-anchor="${anchor}">Lv.${item.level.level}</text>`;
  });
  svg += '</svg>';
  return svg;
}

function yearCalendarMarkup(activeDays) {
  const monthLengths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const today = todayKey();
  const activeInYear = Array.from(activeDays).filter((day) => day.startsWith(`${YEAR}-`)).length;
  return `
    <div class="card calendar-card">
      <div class="cal-rows" role="img" aria-label="2027 年行动日历，${activeInYear} 天有行动">
        ${monthLengths.map((length, monthIndex) => {
          let dots = '';
          for (let day = 1; day <= 31; day += 1) {
            if (day > length) {
              dots += '<i class="cal-dot is-empty" aria-hidden="true"></i>';
              continue;
            }
            const key = `${YEAR}-${pad2(monthIndex + 1)}-${pad2(day)}`;
            const active = activeDays.has(key);
            const classes = ['cal-dot', active ? 'is-active' : '', key === today ? 'is-today' : '', key > today ? 'is-future' : ''].filter(Boolean).join(' ');
            dots += `<i class="${classes}" title="${monthIndex + 1}月${day}日${active ? ' · 有行动' : ''}"></i>`;
          }
          return `<div class="cal-row"><span class="cal-month">${monthIndex + 1}月</span><span class="cal-days">${dots}</span></div>`;
        }).join('')}
      </div>
      <p class="cal-note">每一个蓝点，都是一次对自己的投票。</p>
    </div>
  `;
}

function statCardMarkup(stat) {
  const xp = statXp(stat.id);
  const level = levelInfo(xp, 60);
  return `
    <article class="card stat-card" style="--stat-bg:${stat.bg};--stat-color:${stat.color}">
      <div class="stat-top">
        <span class="stat-icon">${stat.emoji}</span>
        <span class="stat-name"><strong>${esc(stat.name)}</strong><small>${esc(stat.desc)}</small></span>
        <span class="stat-level">Lv.${level.level}</span>
      </div>
      <div class="bar"><i style="width:${level.pct.toFixed(1)}%;--bar-color:${stat.color}"></i></div>
      <div class="stat-meta">
        <span>${xp} XP</span>
        <span>距 Lv.${level.level + 1} 还需 ${Math.max(0, level.need - level.current)} XP</span>
      </div>
    </article>
  `;
}

function viewStats() {
  const metrics = computeMetrics();
  const statItems = metrics.statItems;
  const maxStat = statItems.slice().sort((a, b) => b.xp - a.xp)[0];
  const minStat = statItems.slice().sort((a, b) => a.xp - b.xp)[0];
  let insights;
  if (!metrics.totalXp) {
    insights = '<p class="insight-text">六项都还在起点。先完成一张行动卡，形状就会长出来。</p>';
  } else {
    insights = `
      <span class="insight-pill">最常照顾 · ${esc(maxStat.name)} ${maxStat.xp} XP</span>
      ${maxStat.xp === minStat.xp
        ? '<span class="insight-pill">六边形很均衡</span>'
        : `<span class="insight-pill">${minStat.xp ? '最少照顾' : '还在起点'} · ${esc(minStat.name)}</span>`}
    `;
  }

  const sortedActions = state.actions.slice().sort((a, b) => b.ts - a.ts).slice(0, 20);
  const unlocked = new Set(state.achievements);
  const sortedAchievements = ACHIEVEMENTS.slice().sort((a, b) => Number(unlocked.has(b.id)) - Number(unlocked.has(a.id)));
  const activeDaysInYear = Array.from(metrics.activeDays).filter((day) => day.startsWith(`${YEAR}-`)).length;

  return `
    ${pageHead('ATTRIBUTES & GROWTH', '养成面板', '看见自己，正在长成什么形状。')}

    <section class="card radar-card" aria-label="能力雷达">
      <div class="panel-head">
        <div><span class="eyebrow">ABILITY RADAR</span><h3>能力雷达</h3></div>
        <span class="pill">${metrics.totalXp} XP</span>
      </div>
      <div class="radar-wrap">${radarSvg()}</div>
      <div class="insight-row">${insights}</div>
    </section>

    <section class="section">
      <div class="section-head">
        <div><span class="eyebrow">YOUR YEAR IN DAYS</span><h2>2027 行动日历</h2></div>
        <span class="section-meta">${activeDaysInYear} / 365 天有行动</span>
      </div>
      ${yearCalendarMarkup(metrics.activeDays)}
    </section>

    <section class="section">
      <div class="section-head">
        <div><span class="eyebrow">YOUR STATS</span><h2>我的属性</h2></div>
        <span class="section-meta">每次行动都会加经验</span>
      </div>
      <div class="stat-list">
        ${statItems.map(statCardMarkup).join('')}
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div><span class="eyebrow">RECENT ACTIONS</span><h2>成长记录</h2></div>
        <span class="section-meta">${state.actions.length} 条</span>
      </div>
      <div class="card activity-card">
        ${sortedActions.length ? sortedActions.map((action) => {
          const stat = resolveStat(action.dimensionId);
          const canDelete = action.type === 'custom' || action.type === 'micro';
          return `
            <div class="activity-row">
              <span class="activity-dot" style="--dot-color:${stat.color}"></span>
              <span class="activity-copy">
                <strong>${esc(action.title)}</strong>
                <small>${formatActionDate(action)} ${formatClock(action.ts)} · ${ACTION_TYPE_LABELS[action.type] || '行动'}${action.minutes > 0 ? ` · ${action.minutes} 分钟` : ''} · ${esc(stat.name)} · +${action.xp} XP</small>
              </span>
              ${canDelete ? `<button class="icon-btn ghost small" type="button" data-action="delete-action" data-id="${esc(action.id)}" aria-label="删除这张行动卡">${icon('close')}</button>` : ''}
            </div>
          `;
        }).join('') : '<p class="empty-card" style="margin:10px 0">还没有行动记录。去做一件 5 分钟的小事吧。</p>'}
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div><span class="eyebrow">BADGES</span><h2>勋章墙</h2></div>
        <span class="section-meta">${state.achievements.length}/${ACHIEVEMENTS.length}</span>
      </div>
      <div class="badge-grid">
        ${sortedAchievements.map((achievement) => {
          const isUnlocked = unlocked.has(achievement.id);
          return `
            <div class="badge-card ${isUnlocked ? '' : 'locked'}" aria-label="${isUnlocked ? '已解锁' : '未解锁'}：${esc(achievement.name)}">
              <span class="badge-seal">${achievement.mark}</span>
              <span class="badge-copy"><strong>${esc(achievement.name)}</strong><small>${esc(achievement.desc)}</small></span>
            </div>
          `;
        }).join('')}
      </div>
    </section>
  `;
}

/* =========================================================
   View: Wish bingo
   ========================================================= */

function viewWishes() {
  const info = getBingoInfo();
  const editing = ui.bingoEdit;
  const cells = state.bingo.map((item, index) => {
    const isFree = index === BINGO_FREE_INDEX;
    const isDone = isFree ? true : Boolean(item.done);
    const inLine = info.highlighted.has(index);
    const classes = ['bingo-cell', isFree ? 'is-free' : '', isDone ? 'is-done' : '', inLine ? 'in-line' : ''].filter(Boolean).join(' ');

    if (isFree) {
      return `
        <div class="${classes}" aria-label="免费格：成为自己">
          <span class="bingo-check" aria-hidden="true">✓</span>
          <span class="free-mark">FREE</span>
          <span class="bingo-center-word">${esc(item.text)}</span>
        </div>
      `;
    }

    if (editing) {
      return `
        <button class="${classes}" type="button" data-action="edit-bingo" data-index="${index}" aria-label="修改心愿：${esc(item.text)}">
          ${isDone ? '<span class="bingo-check" aria-hidden="true">✓</span>' : ''}
          <span class="edit-mark" aria-hidden="true">✎</span>
          <span class="bingo-text">${esc(item.text)}</span>
        </button>
      `;
    }

    return `
      <button class="${classes}" type="button" data-action="toggle-bingo" data-index="${index}" aria-label="${isDone ? '取消完成' : '标记完成'}心愿：${esc(item.text)}" aria-pressed="${isDone}">
        ${isDone ? '<span class="bingo-check" aria-hidden="true">✓</span>' : ''}
        <span class="bingo-text">${esc(item.text)}</span>
      </button>
    `;
  }).join('');

  return `
    ${pageHead(
      'WISH BINGO / 2027',
      '心愿宾果',
      '24 件想做的事。完成一件，就划掉一格，顺手收下 10 XP。',
      `<button class="btn small ${editing ? 'primary' : ''}" type="button" data-action="toggle-bingo-edit">${editing ? '完成编辑' : '编辑心愿'}</button>`
    )}
    <div class="bingo-summary" aria-label="心愿宾果统计">
      <div class="bingo-stat"><strong>${info.doneCount}</strong><span>/ 24 完成</span></div>
      <div class="bingo-stat"><strong>${info.lines.length}</strong><span>条 BINGO 连线</span></div>
    </div>
    <div class="bingo-grid" role="group" aria-label="2027 心愿宾果">
      ${cells}
    </div>
    <p class="bingo-hint">${editing ? '点格子修改文字，改好后点右上角“完成编辑”。' : '点格子标记完成，中间那格是免费的。连成一条线，就会响起 BINGO。'}</p>
  `;
}

/* =========================================================
   View: Me
   ========================================================= */

function viewMe() {
  const name = state.profile.name || '我';
  const initial = Array.from(name)[0] || '我';
  const letter = state.letter.trim();
  const standalone = isStandaloneMode();
  const installLabel = standalone ? '已安装' : '安装';

  return `
    ${pageHead('PLAYER & SAVE FILE', '我的', '这份存档，只属于你。')}
    ${isInAppBrowser() ? installInAppNote() : ''}

    <section class="card profile-card" aria-label="玩家档案">
      <div class="profile-avatar" aria-hidden="true">${esc(initial)}</div>
      <div class="profile-copy">
        <h2>${esc(name)}</h2>
        <div class="profile-keyword">YEAR WORD · ${esc(state.profile.keyword || '生长')}</div>
        <p>${esc(state.profile.identity || '我在成为自己的路上。')}</p>
      </div>
      <button class="btn small profile-edit" type="button" data-action="open-profile">编辑</button>
    </section>

    <section class="letter-card" aria-label="写给 2027 年底的自己">
      <div class="letter-label">
        <span class="eyebrow">LETTER TO DEC 2027</span>
        <span class="pill outline">✉ 2027.12.31</span>
      </div>
      <button class="letter-body-btn" type="button" data-action="open-letter">
        ${letter ? `<span class="letter-preview">${esc(letter)}</span>` : '<span class="letter-empty">写给 2027 年底的自己……</span>'}
        <span class="letter-cta">${letter ? '展开 / 编辑' : '写下第一句'} ${icon('arrowRight')}</span>
      </button>
    </section>

    <section class="section">
      <div class="section-head">
        <div><span class="eyebrow">YOUR SAVE</span><h2>存档与手机</h2></div>
      </div>
      <div class="card save-card">
        <div class="save-row">
          <span class="save-row-icon">${icon('download')}</span>
          <span class="save-copy"><strong>导出备份</strong><small>偶尔导出一份，给进度上保险。</small></span>
          <button class="btn small" type="button" data-action="export">导出</button>
        </div>
        <div class="save-row">
          <span class="save-row-icon">${icon('upload')}</span>
          <span class="save-copy"><strong>导入备份</strong><small>换手机或重装后，从这里恢复。</small></span>
          <button class="btn small" type="button" data-action="import">导入</button>
        </div>
        <div class="save-row">
          <span class="save-row-icon">${icon('install')}</span>
          <span class="save-copy"><strong>安装到主屏幕</strong><small>像 App 一样打开，还能离线用。</small></span>
          ${standalone
            ? `<button class="btn small" type="button" disabled>${installLabel}</button>`
            : `<button class="btn small yellow" type="button" data-action="install">${installLabel}</button>`}
        </div>
        <div class="save-row">
          <span class="save-row-icon">${icon('share')}</span>
          <span class="save-copy"><strong>复制我的战绩</strong><small>一段可以直接分享的年度总结。</small></span>
          <button class="btn small" type="button" data-action="share">复制</button>
        </div>
      </div>
    </section>

    <section class="reset-card card">
      <span class="eyebrow">DANGER ZONE</span>
      <h3>重新开始</h3>
      <p>会清空玩家档案、行动记录和勋章，重新进入开局。建议先导出备份。</p>
      <button class="btn small danger" type="button" data-action="reset-game">清空并重新开始</button>
    </section>

    <p class="app-footer">养成 2027 · v1.0<br>你的数据只保存在这台设备里。</p>
  `;
}

/* =========================================================
   Toasts, celebration and overlays
   ========================================================= */

function showToast(message, options = {}) {
  if (!toastRoot) return;
  const element = document.createElement('div');
  element.className = `toast${options.tone ? ` ${options.tone}` : ''}`;
  if (options.mark) {
    const mark = document.createElement('span');
    mark.className = 'toast-mark';
    mark.textContent = options.mark;
    element.appendChild(mark);
  }
  const text = document.createElement('span');
  text.className = 'toast-text';
  text.textContent = message;
  element.appendChild(text);
  toastRoot.appendChild(element);
  while (toastRoot.children.length > 4) toastRoot.firstElementChild.remove();
  window.setTimeout(() => {
    if (element.isConnected) element.remove();
  }, 2900);
}

function celebrate() {
  if (!confettiRoot || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  confettiRoot.innerHTML = '';
  const colors = ['#FFD84D', '#2445DF', '#FF6B4A', '#B9A7EF', '#FFFDF7', '#16875D'];
  for (let index = 0; index < 28; index += 1) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.background = colors[index % colors.length];
    piece.style.setProperty('--dx', `${Math.round((Math.random() - 0.5) * 220)}px`);
    piece.style.setProperty('--rot', `${Math.round(Math.random() * 900 - 450)}deg`);
    piece.style.animationDelay = `${Math.random() * 0.2}s`;
    piece.style.animationDuration = `${1.2 + Math.random() * 0.55}s`;
    piece.style.width = `${6 + Math.round(Math.random() * 5)}px`;
    piece.style.height = `${10 + Math.round(Math.random() * 8)}px`;
    confettiRoot.appendChild(piece);
  }
  window.setTimeout(() => {
    confettiRoot.innerHTML = '';
  }, 2100);
}

function captureSheetScroll() {
  const sheet = overlayRoot.querySelector('.sheet');
  return sheet ? sheet.scrollTop : 0;
}

function renderOverlay(options = {}) {
  const modalMarkup = ui.modal ? modalTemplate() : '';
  const confirmMarkup = ui.confirm ? confirmTemplate() : '';
  overlayRoot.innerHTML = `${modalMarkup}${confirmMarkup}`;
  const sheet = overlayRoot.querySelector('.sheet');
  if (sheet && options.sheetScrollTop) sheet.scrollTop = options.sheetScrollTop;
  if (options.entering === 'modal' || options.entering === true) {
    overlayRoot.querySelectorAll('.overlay[data-overlay="modal"], .overlay[data-overlay="modal"] .sheet').forEach((element) => element.classList.add('is-entering'));
  } else if (options.entering === 'confirm') {
    overlayRoot.querySelectorAll('.overlay-confirm, .overlay-confirm .dialog').forEach((element) => element.classList.add('is-entering'));
  }
  document.body.classList.toggle('locked', Boolean(ui.modal || ui.confirm));
  if (options.focus) {
    requestAnimationFrame(() => {
      const target = overlayRoot.querySelector('.dialog') || overlayRoot.querySelector('.sheet');
      if (target) target.focus({ preventScroll: true });
    });
  }
}

function openModal(type, data = {}) {
  if (ui.confirm) {
    ui.confirm = null;
  }
  ui.modal = { type, data };
  renderOverlay({ focus: true, entering: 'modal' });
}

function closeModal() {
  ui.modal = null;
  ui.confirm = null;
  renderOverlay();
}

function clearModalSilently() {
  ui.modal = null;
  ui.confirm = null;
}

function openConfirm({ title, message, label = '确认', danger = false, onConfirm }) {
  ui.confirm = {
    title: title || '确认一下',
    message: message || '',
    label,
    danger,
    onConfirm
  };
  renderOverlay({ focus: true, sheetScrollTop: captureSheetScroll(), entering: 'confirm' });
}

function cancelConfirm() {
  ui.confirm = null;
  ui.pendingImport = null;
  renderOverlay({ focus: true, sheetScrollTop: captureSheetScroll() });
}

function confirmYes() {
  const callback = ui.confirm && ui.confirm.onConfirm;
  ui.confirm = null;
  if (callback) callback();
  else renderOverlay();
  if (!ui.confirm && overlayRoot.querySelector('.overlay-confirm')) renderOverlay();
}

/* =========================================================
   Modal templates
   ========================================================= */

function statOptionsMarkup(selectedId) {
  return state.stats.map((stat) => `<option value="${stat.id}" ${stat.id === selectedId ? 'selected' : ''}>${stat.emoji} ${esc(stat.name)}</option>`).join('');
}

function seasonOptionsMarkup(selectedSeason) {
  return [1, 2, 3, 4].map((season) => `<option value="${season}" ${season === selectedSeason ? 'selected' : ''}>S${season} · ${QUEST_SEASONS[season].name}</option>`).join('');
}

function actionFormBody(data = {}) {
  const defaultStat = resolveStat(data.statId || state.stats[0].id).id;
  const minuteChoices = [5, 15, 30, 60, 90];
  const minutes = minuteChoices.includes(Number(data.minutes)) ? Number(data.minutes) : 15;
  const xp = xpForMinutes(minutes);
  return `
    <form class="form-grid" data-form="action">
      <label class="field" for="action-title">
        <span class="field-label">做了什么</span>
        <input class="input" id="action-title" name="title" type="text" maxlength="80" value="${esc(data.title || '')}" placeholder="例如：读完 20 页书" autocomplete="off" required>
      </label>
      <div class="form-row">
        <label class="field" for="action-stat">
          <span class="field-label">给哪项属性</span>
          <select class="select" id="action-stat" name="statId">${statOptionsMarkup(defaultStat)}</select>
        </label>
        <label class="field" for="action-minutes">
          <span class="field-label">投入多久</span>
          <select class="select" id="action-minutes" name="minutes">
            ${minuteChoices.map((minute) => `<option value="${minute}" ${minute === minutes ? 'selected' : ''}>${minute} 分钟</option>`).join('')}
          </select>
        </label>
      </div>
      <div class="row between">
        <span class="form-note">投入时间会换成经验值</span>
        <span class="xp-preview" id="action-xp-preview" aria-live="polite">+${xp} XP</span>
      </div>
      <label class="field" for="action-note">
        <span class="field-label">备注 <small>选填</small></span>
        <input class="input" id="action-note" name="note" type="text" maxlength="120" placeholder="留下一句给未来的线索。" autocomplete="off">
      </label>
      <div class="form-actions">
        <button class="btn ghost" type="button" data-action="close-modal">取消</button>
        <button class="btn primary" id="action-submit" type="submit">收下 +${xp} XP</button>
      </div>
    </form>
  `;
}

function questFormBody(data = {}) {
  const existing = data.questId ? findQuest(data.questId) : null;
  const statId = existing ? resolveStat(existing.statId).id : state.stats[0].id;
  const season = existing ? existing.season : clamp(Number(data.season) || formSeason(), 1, 4);
  return `
    <form class="form-grid" data-form="quest">
      ${existing ? `<input type="hidden" name="questId" value="${esc(existing.id)}">` : ''}
      <label class="field" for="quest-title">
        <span class="field-label">主线任务</span>
        <input class="input" id="quest-title" name="title" type="text" maxlength="80" value="${esc(existing ? existing.title : '')}" placeholder="例如：读完 12 本书" autocomplete="off" required>
      </label>
      <label class="field" for="quest-why">
        <span class="field-label">为什么是这件事？ <small>选填</small></span>
        <textarea class="textarea" id="quest-why" name="why" maxlength="200" rows="2" placeholder="写一句真正能推动你的理由。">${esc(existing ? existing.why : '')}</textarea>
      </label>
      <div class="form-row">
        <label class="field" for="quest-stat">
          <span class="field-label">它属于哪项属性</span>
          <select class="select" id="quest-stat" name="statId">${statOptionsMarkup(statId)}</select>
        </label>
        <label class="field" for="quest-season">
          <span class="field-label">放在哪个赛季</span>
          <select class="select" id="quest-season" name="season">${seasonOptionsMarkup(season)}</select>
        </label>
      </div>
      ${existing ? '' : `
        <label class="field" for="quest-first-step">
          <span class="field-label">第一步 <small>选填</small></span>
          <input class="input" id="quest-first-step" name="firstStep" type="text" maxlength="80" placeholder="例如：今晚读完第一章" autocomplete="off">
        </label>
      `}
      <div class="form-note">主线完成会 +${QUEST_XP} XP；拆出来的每个下一步 +${MILESTONE_XP} XP。</div>
      <div class="form-actions">
        <button class="btn ghost" type="button" data-action="close-modal">取消</button>
        <button class="btn primary" type="submit">${existing ? '保存修改' : '创建主线'}</button>
      </div>
    </form>
  `;
}

function habitFormBody(data = {}) {
  const existing = data.habitId ? findHabit(data.habitId) : null;
  const statId = existing ? resolveStat(existing.statId).id : state.stats[0].id;
  const xp = existing ? existing.xp : 8;
  return `
    <form class="form-grid" data-form="habit">
      ${existing ? `<input type="hidden" name="habitId" value="${esc(existing.id)}">` : ''}
      <label class="field" for="habit-title">
        <span class="field-label">每天的小动作</span>
        <input class="input" id="habit-title" name="title" type="text" maxlength="60" value="${esc(existing ? existing.title : '')}" placeholder="例如：喝一杯水 / 写出今天最重要的一件事" autocomplete="off" required>
      </label>
      <div class="form-row">
        <label class="field" for="habit-stat">
          <span class="field-label">加哪项属性</span>
          <select class="select" id="habit-stat" name="statId">${statOptionsMarkup(statId)}</select>
        </label>
        <label class="field" for="habit-xp">
          <span class="field-label">奖励</span>
          <select class="select" id="habit-xp" name="xp">
            <option value="5" ${xp === 5 ? 'selected' : ''}>轻松 · +5 XP</option>
            <option value="8" ${xp === 8 ? 'selected' : ''}>标准 · +8 XP</option>
            <option value="12" ${xp === 12 ? 'selected' : ''}>硬核 · +12 XP</option>
          </select>
        </label>
      </div>
      <div class="form-note">每天点一下就算完成。漏掉了也没关系，明天接着来。</div>
      <div class="form-actions">
        ${existing ? `<button class="btn small danger" type="button" data-action="delete-habit" data-id="${esc(existing.id)}">删除</button>` : ''}
        <button class="btn ghost" type="button" data-action="close-modal">取消</button>
        <button class="btn primary" type="submit">${existing ? '保存修改' : '加入今日委托'}</button>
      </div>
    </form>
  `;
}

function questDetailBody(questId) {
  const quest = findQuest(questId);
  if (!quest) return '<p class="form-note">这条主线不在了。</p>';
  const stat = resolveStat(quest.statId);
  const progress = questProgress(quest);
  const lastMilestoneDone = progress.total > 0 && progress.done === progress.total;
  return `
    <div class="quest-detail-meta">
      ${seasonPill(quest.season)}
      ${statChip(stat)}
      ${quest.done ? '<span class="pill done">已通关</span>' : ''}
    </div>
    ${quest.why ? `<blockquote class="why-box">${esc(quest.why)}</blockquote>` : ''}
    <div class="quest-detail-progress">
      <div class="row between">
        <span class="eyebrow">PROGRESS</span>
        <span class="mono tiny">${progress.total ? `${progress.done}/${progress.total} 个下一步` : '还没有下一步'}</span>
      </div>
      <div class="bar"><i style="width:${progress.pct.toFixed(1)}%;--bar-color:${stat.color}"></i></div>
      <p class="form-note" style="margin-top:8px">完成主线 +${QUEST_XP} XP · 每个下一步 +${MILESTONE_XP} XP。</p>
    </div>
    ${progress.total ? `
      <div class="milestone-list">
        ${quest.milestones.map((milestone) => `
          <div class="milestone-item">
            <button class="step-row ${milestone.done ? 'is-done' : ''}" type="button" data-action="toggle-milestone" data-quest="${esc(quest.id)}" data-id="${esc(milestone.id)}" aria-pressed="${milestone.done}" ${quest.done ? 'disabled' : ''}>
              <span class="check ${milestone.done ? 'on' : ''}">${milestone.done ? icon('check') : ''}</span>
              <span class="step-text">${esc(milestone.text)}</span>
              <span class="step-xp">+${MILESTONE_XP}</span>
            </button>
            ${quest.done ? '' : `<button class="icon-btn ghost small" type="button" data-action="delete-milestone" data-quest="${esc(quest.id)}" data-id="${esc(milestone.id)}" aria-label="删除下一步：${esc(milestone.text)}">${icon('close')}</button>`}
          </div>
        `).join('')}
      </div>
    ` : '<p class="milestone-empty">还没有下一步。把大事拆成第一个小动作，进度就会开始动起来。</p>'}
    ${quest.done
      ? '<p class="form-note">这条主线已经盖章。想继续调整，先重新打开它。</p>'
      : lastMilestoneDone
        ? '<p class="form-note">所有下一步都完成了，可以给主线盖章。</p>'
        : ''}
    ${quest.done ? '' : `
      <form class="milestone-add" data-form="milestone-add">
        <input type="hidden" name="questId" value="${esc(quest.id)}">
        <input class="input" name="text" type="text" maxlength="80" placeholder="再拆一个下一步……" aria-label="新的下一步" autocomplete="off" required>
        <button class="btn small primary" type="submit">${icon('plus')} 添加</button>
      </form>
    `}
    <div class="sheet-actions">
      <button class="btn small" type="button" data-action="open-quest" data-id="${esc(quest.id)}">编辑</button>
      <button class="btn small danger" type="button" data-action="delete-quest" data-id="${esc(quest.id)}">删除</button>
      <span class="spacer"></span>
      <button class="btn small ${quest.done ? '' : 'primary'}" type="button" data-action="toggle-quest" data-id="${esc(quest.id)}">${quest.done ? '重新打开' : '完成主线'}</button>
    </div>
  `;
}

function profileFormBody() {
  return `
    <form class="form-grid" data-form="profile">
      <label class="field" for="profile-name">
        <span class="field-label">玩家昵称</span>
        <input class="input" id="profile-name" name="name" type="text" maxlength="24" value="${esc(state.profile.name)}" autocomplete="nickname" required>
      </label>
      <label class="field" for="profile-keyword">
        <span class="field-label">2027 年的关键词</span>
        <input class="input" id="profile-keyword" name="keyword" type="text" maxlength="12" value="${esc(state.profile.keyword)}" autocomplete="off">
      </label>
      <label class="field" for="profile-identity">
        <span class="field-label">身份设定</span>
        <textarea class="textarea" id="profile-identity" name="identity" maxlength="120" rows="2">${esc(state.profile.identity)}</textarea>
      </label>
      <div class="form-note">档案只保存在这台设备里，不需要登录。</div>
      <div class="form-actions">
        <button class="btn ghost" type="button" data-action="close-modal">取消</button>
        <button class="btn primary" type="submit">保存档案</button>
      </div>
    </form>
  `;
}

function letterFormBody() {
  return `
    <form class="form-grid" data-form="letter">
      <label class="field" for="letter-text">
        <span class="field-label">写给 2027 年底的自己</span>
        <textarea class="textarea letter-sheet-text" id="letter-text" name="letter" maxlength="12000" placeholder="亲爱的 2027 年底的我：&#10;&#10;此刻我正站在年初，想对你说……">${esc(state.letter)}</textarea>
      </label>
      <div class="form-note">写不动的时候：现在最想解决的问题是什么？到年底，希望别人怎么描述你？想对现在的自己说什么？</div>
      <div class="form-actions">
        <button class="btn ghost" type="button" data-action="close-modal">取消</button>
        <button class="btn primary" type="submit">收好这封信</button>
      </div>
    </form>
  `;
}

function bingoEditBody(index) {
  const item = state.bingo[index];
  if (!item || index === BINGO_FREE_INDEX) return '<p class="form-note">这一格不能修改。</p>';
  return `
    <form class="form-grid" data-form="bingo-edit">
      <input type="hidden" name="index" value="${index}">
      <label class="field" for="bingo-text">
        <span class="field-label">这一格的 2027 心愿</span>
        <input class="input" id="bingo-text" name="text" type="text" maxlength="18" value="${esc(item.text)}" autocomplete="off" required>
      </label>
      <div class="form-note">字少一点，格子里更好看。完成这格会 +${BINGO_XP} XP。</div>
      <div class="form-actions">
        <button class="btn ghost" type="button" data-action="close-modal">取消</button>
        <button class="btn primary" type="submit">写到格子里</button>
      </div>
    </form>
  `;
}

function installHelpBody() {
  const platform = platformLabel();
  let steps;
  if (platform === 'app') {
    steps = [
      '点右上角的 ··· 或分享按钮。',
      '选择在浏览器中打开（Safari / Chrome）。',
      '在浏览器里打开后，再按下面的方法添加到主屏幕。'
    ];
  } else if (platform === 'ios') {
    steps = [
      '确认现在用的是 Safari。',
      '点底部的分享按钮（方框里向上的箭头）。',
      '往下滑，选择「添加到主屏幕」。',
      '点右上角「添加」。'
    ];
  } else if (platform === 'android') {
    steps = [
      '确认现在用的是 Chrome。',
      '点右上角的三点菜单。',
      '选择「安装应用」或「添加到主屏幕」。',
      '确认添加。'
    ];
  } else {
    steps = [
      '用 Chrome 或 Edge 打开这个页面。',
      '点地址栏右侧的安装图标。',
      '或从浏览器菜单里选择「安装应用」。'
    ];
  }
  return `
    <div class="center">
      <div class="install-app-icon"><img src="./icons/icon-192.png" alt="养成 2027 的图标"></div>
    </div>
    <p class="form-note center">装到主屏幕后，它会像一个 App 一样打开，断网也能继续用。</p>
    <div class="install-steps">
      ${steps.map((step, index) => `<div class="install-step"><b>${index + 1}</b><span>${step}</span></div>`).join('')}
    </div>
    <p class="form-note" style="margin-top:12px">如果已经在浏览器里记录了一些进度：先到「我的」导出备份，安装后再导入，避免进度留在旧窗口里。</p>
    <div class="form-actions">
      <button class="btn primary" type="button" data-action="close-modal">知道了</button>
    </div>
  `;
}

function microModalBody(prompt) {
  const stat = resolveStat(prompt.statId);
  return `
    <div class="micro-card">
      <span class="micro-badge">JUST FIVE MINUTES</span>
      <div class="micro-icon" style="--stat-bg:${stat.bg}">${stat.emoji}</div>
      <p class="micro-text">${esc(prompt.text)}</p>
      <div class="micro-meta">${esc(stat.name)} · +${MICRO_XP} XP</div>
    </div>
    ${prompt.source === 'habit' ? '<p class="micro-source">这是「只做 5 分钟」的启动版，不会替你的每日委托打卡。</p>' : ''}
    <div class="micro-actions">
      <button class="btn" type="button" data-action="micro-redraw">${icon('refresh')} 换一张</button>
      <button class="btn primary" type="button" data-action="micro-complete">做完了，收下 +${MICRO_XP} XP</button>
    </div>
    <p class="sheet-hint">不想开始时，就只做五分钟。做完回来收经验。</p>
  `;
}

function modalTemplate() {
  const modal = ui.modal;
  if (!modal) return '';
  let config = null;

  if (modal.type === 'action') {
    config = { eyebrow: 'ACTION CARD', title: '记录一张行动卡', body: actionFormBody(modal.data || {}) };
  } else if (modal.type === 'micro') {
    config = { eyebrow: 'FIVE-MINUTE START', title: '5 分钟行动卡', body: microModalBody(modal.data.prompt) };
  } else if (modal.type === 'quest') {
    const existing = modal.data.questId ? findQuest(modal.data.questId) : null;
    config = { eyebrow: 'MAIN QUEST', title: existing ? '编辑主线' : '新建主线', body: questFormBody(modal.data || {}) };
  } else if (modal.type === 'quest-detail') {
    const quest = findQuest(modal.data.questId);
    if (!quest) return '';
    config = { eyebrow: seasonMeta(quest.season).label, title: esc(quest.title), body: questDetailBody(quest.id) };
  } else if (modal.type === 'habit') {
    const existing = modal.data.habitId ? findHabit(modal.data.habitId) : null;
    config = { eyebrow: 'DAILY QUEST', title: existing ? '编辑每日委托' : '新建每日委托', body: habitFormBody(modal.data || {}) };
  } else if (modal.type === 'profile') {
    config = { eyebrow: 'PLAYER PROFILE', title: '玩家档案', body: profileFormBody() };
  } else if (modal.type === 'letter') {
    config = { eyebrow: 'LETTER TO DEC 2027', title: '写给 2027 年底的自己', body: letterFormBody() };
  } else if (modal.type === 'bingo-edit') {
    config = { eyebrow: 'WISH BINGO', title: '修改一格心愿', body: bingoEditBody(Number(modal.data.index)) };
  } else if (modal.type === 'install-help') {
    config = { eyebrow: 'INSTALL', title: '装到手机主屏幕', body: installHelpBody() };
  }

  if (!config) return '';
  return `
    <div class="overlay" data-overlay="modal">
      <section class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabindex="-1">
        <div class="sheet-grab" aria-hidden="true"></div>
        <header class="sheet-head">
          <div>
            <span class="eyebrow">${config.eyebrow}</span>
            <h2 id="sheet-title">${config.title}</h2>
          </div>
          <button class="icon-btn ghost" type="button" data-action="close-modal" aria-label="关闭">${icon('close')}</button>
        </header>
        <div class="sheet-body">${config.body}</div>
      </section>
    </div>
  `;
}

function confirmTemplate() {
  if (!ui.confirm) return '';
  return `
    <div class="overlay overlay-confirm" data-overlay="confirm">
      <section class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-desc" tabindex="-1">
        <span class="eyebrow">${ui.confirm.danger ? 'CAREFUL' : 'A QUICK CHECK'}</span>
        <h2 id="confirm-title">${esc(ui.confirm.title)}</h2>
        <p id="confirm-desc">${esc(ui.confirm.message)}</p>
        <div class="dialog-actions">
          <button class="btn small" type="button" data-action="cancel-confirm">再想想</button>
          <button class="btn small ${ui.confirm.danger ? 'danger' : 'primary'}" type="button" data-action="confirm-yes">${esc(ui.confirm.label)}</button>
        </div>
      </section>
    </div>
  `;
}

/* =========================================================
   XP changes and notifications
   ========================================================= */

function finishChange(beforeMetrics, options = {}) {
  const newAchievements = collectAchievements();
  saveState();
  const afterMetrics = computeMetrics();
  const sheetScrollTop = captureSheetScroll();
  renderAll({ sheetScrollTop });

  if (options.notice) showToast(options.notice.text, options.notice);
  if (beforeMetrics) {
    const beforeStats = new Map(beforeMetrics.statItems.map((stat) => [stat.id, stat.level.level]));
    for (const stat of afterMetrics.statItems) {
      const previousLevel = beforeStats.get(stat.id) || 1;
      if (stat.level.level > previousLevel) {
        showToast(`${stat.name} 升到 Lv.${stat.level.level}`, { mark: 'LEVEL UP', tone: 'gold' });
      }
    }
    if (afterMetrics.player.level > beforeMetrics.player.level) {
      showToast(`升级！Lv.${afterMetrics.player.level} · ${afterMetrics.title}`, { mark: 'LEVEL UP', tone: 'gold' });
      celebrate();
    }
  }
  for (const achievement of newAchievements) {
    showToast(`解锁勋章「${achievement.name}」`, { mark: '勋章', tone: 'gold' });
  }
  return afterMetrics;
}

function addAction(payload, options = {}) {
  if (!state) return null;
  const stat = resolveStat(payload.dimensionId);
  const beforeMetrics = computeMetrics();
  const xp = Math.round(Number(payload.xp) || 0);
  const action = {
    id: uid('a'),
    date: options.date || todayKey(),
    ts: Date.now(),
    title: cleanText(payload.title, 160) || '一次行动',
    dimensionId: stat.id,
    minutes: clamp(Math.round(Number(payload.minutes) || 0), 0, 1440),
    xp: clamp(xp, 1, 2000),
    type: ['custom', 'micro', 'habit', 'milestone', 'bingo', 'quest'].includes(payload.type) ? payload.type : 'custom',
    refId: payload.refId || '',
    note: cleanText(payload.note, 240)
  };
  state.actions.push(action);
  const notice = options.notice || { text: `+${action.xp} XP · ${stat.name}`, tone: 'gold' };
  finishChange(beforeMetrics, { notice });
  return action;
}

function removeAction(actionId, options = {}) {
  if (!state) return null;
  const index = state.actions.findIndex((action) => action.id === actionId);
  if (index < 0) return null;
  const beforeMetrics = computeMetrics();
  const [removed] = state.actions.splice(index, 1);
  const notice = options.notice === undefined ? { text: '已撤回这张行动卡' } : options.notice;
  finishChange(beforeMetrics, { notice });
  return removed;
}

function toggleHabit(habitId) {
  const habit = findHabit(habitId);
  if (!habit) return;
  const existing = currentTodayHabitAction(habitId);
  if (existing) {
    removeAction(existing.id, { notice: { text: '已取消今天的打卡' } });
    return;
  }
  const stat = resolveStat(habit.statId);
  addAction({
    type: 'habit',
    refId: habit.id,
    title: `习惯：${habit.title}`,
    dimensionId: habit.statId,
    minutes: 0,
    xp: habit.xp
  }, { notice: { text: `+${habit.xp} XP · ${stat.name}`, tone: 'gold' } });
}

function toggleMilestone(questId, milestoneId) {
  const quest = findQuest(questId);
  if (!quest) return;
  if (quest.done) {
    showToast('先重新打开这条主线，再调整下一步。', { mark: '等等', tone: 'warn' });
    return;
  }
  const milestone = quest.milestones.find((item) => item.id === milestoneId);
  if (!milestone) return;
  const existing = state.actions.find((action) => action.type === 'milestone' && action.refId === milestoneId);
  if (existing) {
    milestone.done = false;
    removeAction(existing.id, { notice: { text: '已撤回这一步' } });
    return;
  }
  milestone.done = true;
  const stat = resolveStat(quest.statId);
  addAction({
    type: 'milestone',
    refId: milestone.id,
    title: `下一步：${milestone.text}`,
    dimensionId: quest.statId,
    minutes: 0,
    xp: MILESTONE_XP
  }, { notice: { text: `+${MILESTONE_XP} XP · ${stat.name}`, tone: 'gold' } });
}

function requestQuestToggle(questId) {
  const quest = findQuest(questId);
  if (!quest) return;
  if (quest.done) {
    quest.done = false;
    const existing = state.actions.find((action) => action.type === 'quest' && action.refId === quest.id);
    if (existing) removeAction(existing.id, { notice: { text: '主线已重新打开' } });
    else finishChange(null, { notice: { text: '主线已重新打开' } });
    return;
  }
  const unfinished = quest.milestones.filter((milestone) => !milestone.done).length;
  if (unfinished > 0) {
    openConfirm({
      title: '现在就给主线盖章？',
      message: `「${quest.title}」还有 ${unfinished} 个下一步没打勾。你仍然可以现在完成它，之后也能重新打开。`,
      label: '仍然完成',
      onConfirm: () => completeQuest(quest.id)
    });
    return;
  }
  completeQuest(quest.id);
}

function completeQuest(questId) {
  const quest = findQuest(questId);
  if (!quest || quest.done) return;
  const stat = resolveStat(quest.statId);
  quest.done = true;
  addAction({
    type: 'quest',
    refId: quest.id,
    title: `完成主线：${quest.title}`,
    dimensionId: quest.statId,
    minutes: 0,
    xp: QUEST_XP
  }, { notice: { text: `+${QUEST_XP} XP · ${stat.name}`, tone: 'gold' } });
}

function toggleBingo(index) {
  if (index === BINGO_FREE_INDEX) return;
  const item = state.bingo[index];
  if (!item) return;
  const beforeLines = getBingoInfo().lines.length;
  const existing = state.actions.find((action) => action.type === 'bingo' && action.refId === item.id);

  if (item.done) {
    item.done = false;
    if (existing) removeAction(existing.id, { notice: { text: '已取消这个心愿' } });
    else finishChange(null, { notice: { text: '已取消这个心愿' } });
    return;
  }

  item.done = true;
  const stat = resolveStat('life');
  if (!existing) {
    addAction({
      type: 'bingo',
      refId: item.id,
      title: `心愿：${item.text}`,
      dimensionId: stat.id,
      minutes: 0,
      xp: BINGO_XP
    }, { notice: { text: `+${BINGO_XP} XP · ${stat.name}`, tone: 'gold' } });
  } else {
    finishChange(null, { notice: { text: '这个心愿已经完成过了' } });
  }
  if (getBingoInfo().lines.length > beforeLines) {
    showToast('BINGO！你连成了一条线。', { mark: 'BINGO', tone: 'gold' });
    celebrate();
  }
}

/* =========================================================
   Micro action cards
   ========================================================= */

function buildMicroPool() {
  const pool = MICRO_POOL.map((item) => ({
    text: item.text,
    statId: resolveStat(item.statId).id,
    source: 'pool'
  }));
  for (const habit of state.habits) {
    const shortTitle = Array.from(habit.title).length > 14 ? `${Array.from(habit.title).slice(0, 14).join('')}…` : habit.title;
    pool.push({
      text: `只做 5 分钟的「${shortTitle}」`,
      statId: resolveStat(habit.statId).id,
      source: 'habit',
      habitId: habit.id
    });
  }
  return pool;
}

function pickMicroPrompt(excludeText = '') {
  const all = buildMicroPool();
  const filtered = all.filter((item) => item.text !== excludeText);
  const pool = filtered.length ? filtered : all;
  return { ...pool[Math.floor(Math.random() * pool.length)] };
}

function openMicro() {
  openModal('micro', { prompt: pickMicroPrompt() });
}

function redrawMicro() {
  if (!ui.modal || ui.modal.type !== 'micro') return;
  ui.modal.data.prompt = pickMicroPrompt(ui.modal.data.prompt.text);
  renderOverlay({ sheetScrollTop: captureSheetScroll() });
}

function completeMicro() {
  if (!ui.modal || ui.modal.type !== 'micro') return;
  const prompt = ui.modal.data.prompt;
  if (!prompt) return;
  const stat = resolveStat(prompt.statId);
  clearModalSilently();
  addAction({
    type: 'micro',
    title: prompt.text,
    dimensionId: stat.id,
    minutes: 5,
    xp: MICRO_XP
  }, { notice: { text: `+${MICRO_XP} XP · ${stat.name}`, tone: 'gold' } });
}

/* =========================================================
   Openers
   ========================================================= */

function openActionModal(data = {}) {
  openModal('action', data);
}

function openHabitForm(habitId) {
  if (habitId && !findHabit(habitId)) return;
  openModal('habit', habitId ? { habitId } : {});
}

function openQuestForm(questId) {
  if (questId && !findQuest(questId)) return;
  if (questId) {
    openModal('quest', { questId });
    return;
  }
  const filteredSeason = ui.questFilter === 'all' ? null : Number(ui.questFilter);
  openModal('quest', { season: [1, 2, 3, 4].includes(filteredSeason) ? filteredSeason : formSeason() });
}

function openQuestDetail(questId) {
  if (!findQuest(questId)) {
    showToast('这条主线已经不在了。', { mark: '等等', tone: 'warn' });
    return;
  }
  openModal('quest-detail', { questId });
}

function openProfile() {
  openModal('profile');
}

function openLetter() {
  openModal('letter');
}

function openBingoEdit(index) {
  if (index === BINGO_FREE_INDEX || !state.bingo[index]) return;
  openModal('bingo-edit', { index });
}

function openInstallHelp() {
  openModal('install-help');
}

function confirmDeleteHabit(habitId) {
  const habit = findHabit(habitId);
  if (!habit) return;
  openConfirm({
    title: '删除这个每日委托？',
    message: `「${habit.title}」会从今日委托里消失。已经产生的行动记录和 XP 会保留。`,
    label: '删除',
    danger: true,
    onConfirm: () => {
      const index = state.habits.findIndex((item) => item.id === habitId);
      if (index >= 0) state.habits.splice(index, 1);
      clearModalSilently();
      finishChange(null, { notice: { text: '已删除这个习惯' } });
    }
  });
}

function confirmDeleteQuest(questId) {
  const quest = findQuest(questId);
  if (!quest) return;
  openConfirm({
    title: '删除这条主线？',
    message: `「${quest.title}」会从任务板消失。它已经产生的行动记录和 XP 会保留。`,
    label: '删除',
    danger: true,
    onConfirm: () => {
      state.quests = state.quests.filter((item) => item.id !== questId);
      clearModalSilently();
      finishChange(null, { notice: { text: '主线已删除' } });
    }
  });
}

function confirmDeleteMilestone(questId, milestoneId) {
  const quest = findQuest(questId);
  if (!quest) return;
  const milestone = quest.milestones.find((item) => item.id === milestoneId);
  if (!milestone) return;
  openConfirm({
    title: '删除这个下一步？',
    message: `「${milestone.text}」会从主线上消失。如果它已经完成，对应的 +${MILESTONE_XP} XP 也会撤回。`,
    label: '删除',
    danger: true,
    onConfirm: () => {
      const currentQuest = findQuest(questId);
      if (!currentQuest) return;
      const beforeMetrics = computeMetrics();
      state.actions = state.actions.filter((action) => !(action.type === 'milestone' && action.refId === milestoneId));
      currentQuest.milestones = currentQuest.milestones.filter((item) => item.id !== milestoneId);
      finishChange(beforeMetrics, { notice: { text: '下一步已删除' } });
    }
  });
}

function confirmDeleteAction(actionId) {
  const action = state.actions.find((item) => item.id === actionId);
  if (!action) return;
  openConfirm({
    title: '删除这张行动卡？',
    message: '对应的 XP 会一起撤回。这个操作不能撤销。',
    label: '删除',
    danger: true,
    onConfirm: () => removeAction(actionId, { notice: { text: '已删除这张行动卡' } })
  });
}

/* =========================================================
   Forms
   ========================================================= */

function handleObProfileSubmit(form) {
  const data = new FormData(form);
  const draft = ui.onboarding;
  draft.name = cleanText(data.get('onb-name'), 24);
  draft.keyword = cleanText(data.get('onb-keyword'), 12);
  draft.identity = cleanText(data.get('onb-identity'), 120);
  if (!draft.name) {
    showToast('先给自己起个昵称吧。', { mark: '等等', tone: 'warn' });
    const input = form.querySelector('[name="onb-name"]');
    if (input) input.focus();
    return;
  }
  draft.step = 2;
  normalizeOnbDestination(draft);
  saveOnbDraftSilently();
  renderAll({ scrollTop: true });
}

function handleObQuestSubmit(form) {
  const data = new FormData(form);
  const draft = ui.onboarding;
  draft.questTitle = cleanText(data.get('onb-quest-title'), 80);
  draft.questWhy = cleanText(data.get('onb-quest-why'), 200);
  draft.firstStep = cleanText(data.get('onb-first-step'), 80);
  const statId = String(data.get('onb-quest-stat') || '');
  if (draft.statIds.includes(statId)) draft.questStatId = statId;
  if (!draft.name) {
    draft.step = 1;
    saveOnbDraftSilently();
    renderAll({ scrollTop: true });
    return;
  }
  if (draft.statIds.length < 3) {
    draft.step = 2;
    saveOnbDraftSilently();
    renderAll({ scrollTop: true });
    return;
  }
  saveOnbDraftSilently();
  finishOnboarding();
}

function handleActionSubmit(form) {
  const data = new FormData(form);
  const title = cleanText(data.get('title'), 80);
  if (!title) {
    showToast('先写一下你做了什么。', { mark: '等等', tone: 'warn' });
    const input = form.querySelector('[name="title"]');
    if (input) input.focus();
    return;
  }
  const statId = resolveStat(String(data.get('statId') || '')).id;
  const minutes = Number(data.get('minutes')) || 5;
  const xp = xpForMinutes(minutes);
  const note = cleanText(data.get('note'), 120);
  clearModalSilently();
  addAction({ type: 'custom', title, dimensionId: statId, minutes, xp, note });
}

function handleQuestSubmit(form) {
  const data = new FormData(form);
  const title = cleanText(data.get('title'), 80);
  if (!title) {
    showToast('给这条主线起个名字吧。', { mark: '等等', tone: 'warn' });
    const input = form.querySelector('[name="title"]');
    if (input) input.focus();
    return;
  }
  const questId = String(data.get('questId') || '');
  const statId = resolveStat(String(data.get('statId') || '')).id;
  const season = clamp(Math.round(Number(data.get('season')) || formSeason()), 1, 4);
  const why = cleanText(data.get('why'), 200);
  const existing = questId ? findQuest(questId) : null;

  if (existing) {
    existing.title = title;
    existing.why = why;
    existing.statId = statId;
    existing.season = season;
    clearModalSilently();
    finishChange(null, { notice: { text: '主线已更新' } });
    return;
  }

  const quest = {
    id: uid('q'),
    title,
    why,
    statId,
    season,
    done: false,
    milestones: [],
    createdAt: new Date().toISOString()
  };
  const firstStep = cleanText(data.get('firstStep'), 80);
  if (firstStep) quest.milestones.push({ id: uid('m'), text: firstStep, done: false });
  state.quests.push(quest);
  clearModalSilently();
  finishChange(null, { notice: { text: '新主线已加入任务板' } });
}

function handleHabitSubmit(form) {
  const data = new FormData(form);
  const title = cleanText(data.get('title'), 60);
  if (!title) {
    showToast('先写一个每天能做的小动作。', { mark: '等等', tone: 'warn' });
    const input = form.querySelector('[name="title"]');
    if (input) input.focus();
    return;
  }
  const habitId = String(data.get('habitId') || '');
  const statId = resolveStat(String(data.get('statId') || '')).id;
  const rawXp = Number(data.get('xp'));
  const xp = HABIT_XP_TIERS.includes(rawXp) ? rawXp : 8;
  const beforeMetrics = computeMetrics();
  const existing = habitId ? findHabit(habitId) : null;

  if (existing) {
    existing.title = title;
    existing.statId = statId;
    existing.xp = xp;
    const todayAction = currentTodayHabitAction(existing.id);
    if (todayAction) {
      todayAction.title = `习惯：${title}`;
      todayAction.dimensionId = statId;
      todayAction.xp = xp;
    }
    clearModalSilently();
    finishChange(beforeMetrics, { notice: { text: '每日委托已更新' } });
    return;
  }

  state.habits.push({
    id: uid('h'),
    title,
    statId,
    xp,
    createdAt: new Date().toISOString()
  });
  clearModalSilently();
  finishChange(null, { notice: { text: '每日委托已加入' } });
}

function handleProfileSubmit(form) {
  const data = new FormData(form);
  const name = cleanText(data.get('name'), 24);
  if (!name) {
    showToast('先给自己起个昵称吧。', { mark: '等等', tone: 'warn' });
    const input = form.querySelector('[name="name"]');
    if (input) input.focus();
    return;
  }
  state.profile.name = name;
  state.profile.keyword = cleanText(data.get('keyword'), 12) || '生长';
  state.profile.identity = cleanText(data.get('identity'), 120) || '我在成为自己的路上。';
  clearModalSilently();
  finishChange(null, { notice: { text: '档案已更新' } });
}

function handleLetterSubmit(form) {
  const data = new FormData(form);
  state.letter = str(data.get('letter')).trim().slice(0, 12000);
  clearModalSilently();
  finishChange(null, { notice: { text: '信已经收好了。' } });
}

function handleBingoEditSubmit(form) {
  const data = new FormData(form);
  const index = Number(data.get('index'));
  const text = cleanText(data.get('text'), 24);
  if (!text) {
    showToast('写一件想完成的小事吧。', { mark: '等等', tone: 'warn' });
    const input = form.querySelector('[name="text"]');
    if (input) input.focus();
    return;
  }
  const item = state.bingo[index];
  if (!item || index === BINGO_FREE_INDEX) return;
  item.text = text;
  const action = state.actions.find((entry) => entry.type === 'bingo' && entry.refId === item.id);
  if (action) action.title = `心愿：${text}`;
  clearModalSilently();
  finishChange(null, { notice: { text: '心愿已更新' } });
}

function handleMilestoneAdd(form) {
  const data = new FormData(form);
  const questId = String(data.get('questId') || '');
  const text = cleanText(data.get('text'), 80);
  const quest = findQuest(questId);
  if (!quest || quest.done) return;
  if (!text) {
    showToast('写一个可以马上开始的小步骤吧。', { mark: '等等', tone: 'warn' });
    return;
  }
  quest.milestones.push({ id: uid('m'), text, done: false });
  finishChange(null, { notice: { text: '下一步已添加' } });
  requestAnimationFrame(() => {
    const input = overlayRoot.querySelector('.milestone-add .input');
    if (input) input.focus({ preventScroll: true });
  });
}

/* =========================================================
   Install, backup, sharing, reset
   ========================================================= */

async function handleInstall() {
  if (isStandaloneMode()) {
    showToast('已经装到主屏幕了。', { mark: '已安装', tone: 'good' });
    return;
  }
  if (ui.deferredInstallPrompt) {
    const promptEvent = ui.deferredInstallPrompt;
    ui.deferredInstallPrompt = null;
    promptEvent.prompt();
    try {
      const choice = await promptEvent.userChoice;
      if (choice && choice.outcome === 'accepted') {
        showToast('很好，主屏幕见。', { mark: '已安装', tone: 'good' });
      } else {
        showToast('没关系，想装的时候随时再来。');
      }
    } catch (error) {
      openInstallHelp();
    }
    return;
  }
  openInstallHelp();
}

function exportBackup() {
  const payload = {
    app: APP_ID,
    version: 1,
    exportedAt: new Date().toISOString(),
    data: state
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `养成2027-备份-${todayKey()}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
  showToast('备份已开始下载。把它收好。', { mark: '备份', tone: 'good' });
}

function requestImport() {
  if (importInput) importInput.click();
}

function handleImportFileChange(event) {
  const input = event.target;
  const file = input.files && input.files[0];
  if (!file) return;
  if (file.size > 8 * 1024 * 1024) {
    showToast('这个文件太大了，不像是本游戏的备份。', { mark: '不对', tone: 'warn' });
    input.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    input.value = '';
    let parsed;
    try {
      parsed = JSON.parse(String(reader.result));
    } catch (error) {
      showToast('这个文件不是有效的 JSON 备份。', { mark: '不对', tone: 'warn' });
      return;
    }
    const nextState = normalizeState(parsed);
    if (!nextState) {
      showToast('这份文件里没有找到「养成 2027」的存档。', { mark: '不对', tone: 'warn' });
      return;
    }
    if (!state) {
      importedStateIntoApp(nextState);
      return;
    }
    ui.pendingImport = nextState;
    openConfirm({
      title: '用这份备份替换当前进度？',
      message: '当前存档会被覆盖，旧存档不会自动保留。如果还不确定，可以先取消，导出一份当前备份。',
      label: '导入并替换',
      danger: true,
      onConfirm: () => {
        const imported = ui.pendingImport;
        ui.pendingImport = null;
        if (imported) importedStateIntoApp(imported);
      }
    });
  };
  reader.onerror = () => {
    input.value = '';
    showToast('读取文件失败，请换一个文件再试。', { mark: '不对', tone: 'warn' });
  };
  reader.readAsText(file);
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (error) {
    /* Fall through to the legacy method. */
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    const okay = document.execCommand('copy');
    textarea.remove();
    return okay;
  } catch (error) {
    return false;
  }
}

async function shareSummary() {
  const metrics = computeMetrics();
  const lines = [
    '【我的 2027 养成计划】',
    `玩家：${state.profile.name} · ${metrics.title}`,
    `Lv.${metrics.player.level} · ${metrics.totalXp} XP · 连续行动 ${metrics.streak.current} 天`,
    `完成 ${metrics.actionsCount} 次行动 · 主线通关 ${metrics.questsDone}/${metrics.questsTotal} · 心愿完成 ${metrics.bingo.doneCount}/24`,
    `年度关键词：${state.profile.keyword}`,
    `“${state.profile.identity}”`,
    '#2027自我养成游戏'
  ];
  const okay = await copyText(lines.join('\n'));
  if (okay) showToast('已复制。去发一条，记录这一刻。', { mark: '复制成功', tone: 'good' });
  else showToast('复制没有成功，可以手动选中文字复制。', { mark: '没复制到', tone: 'warn' });
}

function resetGame() {
  openConfirm({
    title: '清空并重新开始？',
    message: '这会把玩家档案、行动记录、属性和勋章全部清空，而且不能撤销。需要的话，先取消，用「导出备份」保存一份。',
    label: '清空重来',
    danger: true,
    onConfirm: () => {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (error) {
        /* ignore */
      }
      clearOnboardingDraft();
      state = null;
      ui.onboarding = createOnboardingDraft();
      ui.modal = null;
      ui.confirm = null;
      ui.pendingImport = null;
      ui.questFilter = 'all';
      ui.bingoEdit = false;
      history.replaceState(null, '', location.pathname + location.search);
      renderAll({ scrollTop: true });
      showToast('已经清空。2027 可以重新开局。', { mark: '清零', tone: 'good' });
    }
  });
}

/* =========================================================
   Global actions
   ========================================================= */

const ACTIONS = {
  'open-action': () => openActionModal(),
  'close-modal': () => closeModal(),
  'cancel-confirm': () => cancelConfirm(),
  'confirm-yes': () => confirmYes(),
  'onb-start': () => {
    if (state) return;
    if (!ui.onboarding) ui.onboarding = createOnboardingDraft();
    ui.onboarding.step = 1;
    saveOnbDraftSilently();
    renderAll({ scrollTop: true });
  },
  'onb-import': () => requestImport(),
  'onb-back': () => {
    if (!ui.onboarding) return;
    const draft = ui.onboarding;
    if (draft.step === 3) readOnbQuestFields();
    if (draft.step === 1) readOnbProfileFields();
    draft.step = Math.max(0, draft.step - 1);
    normalizeOnbDestination(draft);
    saveOnbDraftSilently();
    renderAll({ scrollTop: true });
  },
  'onb-keyword': (element) => {
    readOnbProfileFields();
    ui.onboarding.keyword = element.dataset.value || '';
    saveOnbDraftSilently();
    renderAll();
  },
  'onb-toggle-stat': (element) => {
    const draft = ui.onboarding;
    const id = element.dataset.id;
    if (!draft || !STAT_MAP[id]) return;
    if (draft.statIds.includes(id)) {
      if (draft.statIds.length <= 3) {
        showToast('至少保留 3 项属性。', { mark: '等等', tone: 'warn' });
        return;
      }
      draft.statIds = draft.statIds.filter((item) => item !== id);
    } else {
      draft.statIds = [...draft.statIds, id];
    }
    normalizeOnbDestination(draft);
    saveOnbDraftSilently();
    renderAll();
  },
  'onb-next-stat': () => {
    const draft = ui.onboarding;
    if (!draft) return;
    if (draft.statIds.length < 3) {
      showToast('至少选 3 项属性，再往下走。', { mark: '等等', tone: 'warn' });
      return;
    }
    draft.step = 3;
    saveOnbDraftSilently();
    renderAll({ scrollTop: true });
  },
  'onb-suggest-quest': (element) => {
    readOnbQuestFields();
    const draft = ui.onboarding;
    draft.questTitle = element.dataset.title || '';
    if (draft.statIds.includes(element.dataset.stat)) draft.questStatId = element.dataset.stat;
    saveOnbDraftSilently();
    renderAll();
  },
  'open-habit': (element) => openHabitForm(element.dataset.id),
  'delete-habit': (element) => confirmDeleteHabit(element.dataset.id),
  'toggle-habit': (element) => toggleHabit(element.dataset.id),
  'open-quest': (element) => openQuestForm(element.dataset.id),
  'open-quest-detail': (element) => openQuestDetail(element.dataset.id),
  'toggle-milestone': (element) => toggleMilestone(element.dataset.quest, element.dataset.id),
  'delete-milestone': (element) => confirmDeleteMilestone(element.dataset.quest, element.dataset.id),
  'toggle-quest': (element) => requestQuestToggle(element.dataset.id),
  'delete-quest': (element) => confirmDeleteQuest(element.dataset.id),
  'set-quest-filter': (element) => {
    ui.questFilter = element.dataset.value || 'all';
    renderAll();
  },
  'delete-action': (element) => confirmDeleteAction(element.dataset.id),
  'toggle-bingo-edit': () => {
    ui.bingoEdit = !ui.bingoEdit;
    renderAll();
  },
  'toggle-bingo': (element) => toggleBingo(Number(element.dataset.index)),
  'edit-bingo': (element) => openBingoEdit(Number(element.dataset.index)),
  'open-profile': () => openProfile(),
  'open-letter': () => openLetter(),
  'export': () => exportBackup(),
  'import': () => requestImport(),
  'install': () => handleInstall(),
  'share': () => shareSummary(),
  'reset-game': () => resetGame(),
  'open-micro': () => openMicro(),
  'micro-redraw': () => redrawMicro(),
  'micro-complete': () => completeMicro()
};

const FORM_HANDLERS = {
  'ob-profile': handleObProfileSubmit,
  'ob-quest': handleObQuestSubmit,
  'action': handleActionSubmit,
  'quest': handleQuestSubmit,
  'habit': handleHabitSubmit,
  'profile': handleProfileSubmit,
  'letter': handleLetterSubmit,
  'bingo-edit': handleBingoEditSubmit,
  'milestone-add': handleMilestoneAdd
};

function syncActionXpPreview() {
  const minutesField = document.getElementById('action-minutes');
  if (!minutesField) return;
  const minutes = Number(minutesField.value) || 5;
  const xp = xpForMinutes(minutes);
  const preview = document.getElementById('action-xp-preview');
  if (preview) preview.textContent = `+${xp} XP`;
  const submit = document.getElementById('action-submit');
  if (submit) submit.textContent = `收下 +${xp} XP`;
}

/* =========================================================
   Events
   ========================================================= */

function handleDocumentClick(event) {
  const overlay = event.target.classList && event.target.classList.contains('overlay') ? event.target : null;
  if (overlay) {
    if (overlay.dataset.overlay === 'confirm') cancelConfirm();
    else if (overlay.dataset.overlay === 'modal') closeModal();
    return;
  }

  const actionElement = event.target.closest ? event.target.closest('[data-action]') : null;
  if (!actionElement) return;
  const actionName = actionElement.dataset.action;
  const action = ACTIONS[actionName];
  if (!action) return;
  event.preventDefault();
  action(actionElement, event);
}

function handleDocumentSubmit(event) {
  const form = event.target.closest ? event.target.closest('form[data-form]') : null;
  if (!form) return;
  event.preventDefault();
  const handler = FORM_HANDLERS[form.dataset.form];
  if (!handler) return;
  handler(form);
}

function handleDocumentInput(event) {
  if (event.target && event.target.id === 'action-minutes') syncActionXpPreview();
}

function handleDocumentKeydown(event) {
  if (event.key === 'Escape') {
    if (ui.confirm) {
      event.preventDefault();
      cancelConfirm();
    } else if (ui.modal) {
      event.preventDefault();
      closeModal();
    }
    return;
  }
  if (event.key !== 'Tab' || (!ui.modal && !ui.confirm)) return;
  const layer = ui.confirm
    ? overlayRoot.querySelector('.overlay-confirm')
    : overlayRoot.querySelector('.overlay[data-overlay="modal"]');
  if (!layer) return;
  const focusable = Array.from(layer.querySelectorAll('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
    .filter((element) => element.type !== 'hidden' && !element.disabled && element.getClientRects().length > 0);
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (!focusable.includes(document.activeElement)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
    return;
  }
  if (event.shiftKey) {
    if (document.activeElement === first) {
      event.preventDefault();
      last.focus();
    }
  } else if (document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function handleVisibilityChange() {
  if (document.hidden || !state) return;
  if (todayKey() !== ui.lastDay) {
    ui.lastDay = todayKey();
    renderAll({ sheetScrollTop: captureSheetScroll() });
  }
}

function boot() {
  state = loadState();
  if (state) {
    clearOnboardingDraft();
    ui.onboarding = null;
    ui.questFilter = 'all';
    ui.bingoEdit = false;
    const hasValidHash = VIEW_IDS.includes((location.hash || '').replace(/^#/, '').split('?')[0]);
    if (!hasValidHash) history.replaceState(null, '', '#today');
  } else {
    const draft = loadOnboardingDraft();
    ui.onboarding = draft || createOnboardingDraft();
  }
  ui.lastDay = todayKey();

  document.addEventListener('click', handleDocumentClick);
  document.addEventListener('submit', handleDocumentSubmit);
  document.addEventListener('input', handleDocumentInput);
  document.addEventListener('change', handleDocumentInput);
  document.addEventListener('keydown', handleDocumentKeydown);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  importInput.addEventListener('change', handleImportFileChange);
  window.addEventListener('hashchange', () => {
    if (!state) return;
    ui.modal = null;
    ui.confirm = null;
    ui.pendingImport = null;
    renderAll({ scrollTop: true, animate: true });
  });
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    ui.deferredInstallPrompt = event;
  });
  window.addEventListener('appinstalled', () => {
    ui.deferredInstallPrompt = null;
    if (ui.modal && ui.modal.type === 'install-help') ui.modal = null;
    if (state) renderAll();
    showToast('已经安装到主屏幕。以后可以从桌面直接打开。', { mark: '已安装', tone: 'good' });
  });

  renderAll({ scrollTop: false, animate: true });
  registerServiceWorker();
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (!secure) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((error) => {
      console.warn('Service worker registration failed', error);
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
