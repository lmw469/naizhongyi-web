/* 奶中医 Web/PWA — core.js：数据、状态、持久化、工具函数 */
'use strict';

// ---------- 版本 / 常量 ----------
const APP_VERSION = '2.3';
const APP_BUILD = 14;
const UPDATE_MANIFEST_URL = 'https://gitee.com/limengweidawang/naizhongyi/raw/master/update.json';
const CLOUD_REGISTRY_URL = 'https://api.jsonstorage.net/v1/json/c5ccf1df-20c4-452a-b3f9-fcd329b783d4/ee2ae994-18c5-486b-b836-b86dcf8f78ce';
const CLOUD_KEY_BUILTIN = '61f20a41-e0b5-4f1a-8eaf-0c0be6263981';
const EBB_DAYS = [0, 1, 2, 4, 7, 15, 30, 60];
const STAMPS = [['医', '#5C9442'], ['针', '#6E4726'], ['艾', '#E09F3E'], ['脉', '#C8523B'], ['渊', '#4A6B82'], ['岐', '#8C5A3C']];
const HERB_DECK_ORDER = ['中药总论','解表药','清热药','泻下药','祛风湿药','化湿药','利水渗湿药','温里药','理气药','消食药','止血药','活血化瘀药','化痰止咳平喘药','平肝息风药','安神药','补虚药','收涩药','驱虫药','外用药','开窍药','涌吐药','攻毒杀虫止痒药','拔毒化腐生肌药'];

const SV = {
  BG: '#E5D3B3', CARD: '#FAF0DC', CARD_DARK: '#EFDFC0', WOOD: '#6E4726', WOOD_LIGHT: '#9C6B3F', WOOD_BAR: '#57361B',
  GREEN: '#5C9442', GOLD: '#E09F3E', RED: '#C8523B', TEXT: '#3D2614', SUB: '#7A5B40', CREAM: '#E8D5B7'
};

// ---------- 数据资产 ----------
let CARDS = [], CLOZE = [], COMPARE = [], CHAPTERS = [], QUICK = [];
// 模拟考试：原网站 6 套整卷（data/exam.json）
let EXAM_PAPERS = [];
let APP_READY = false;
// 中药习题题库（约 1MB）不阻塞首屏：先加载必需数据，题库随后台加载
let QUIZ_READY = false;
let QUIZ_ERROR = '';
let _quizPromise = null;
let _quizRestored = false;
let _hashQChSet = false;
// 数据源：优先本站（GitHub Pages），失败/超时后改用 jsDelivr 镜像（国内网络下更稳）
const DATA_MIRRORS = ['', 'https://cdn.jsdelivr.net/gh/lmw469/naizhongyi-web@main/', 'https://fastly.jsdelivr.net/gh/lmw469/naizhongyi-web@main/', 'https://gcore.jsdelivr.net/gh/lmw469/naizhongyi-web@main/'];

// ---------- 全局状态 ----------
function defaultState() {
  return {
    tab: 0, learnMode: 0,
    qCh: 8, qIdx: 0, picked: [], submitted: false,
    showSummary: false, wrongOnly: false, showStats: false, wrongAll: false, wrongAllPos: 0, wrongObj: {},
    clozeIdx: 0, clozePick: '',
    quizTypeFilter: '全部', quizHideDone: false, quizAutoRemoveDone: true, favOnly: false, quizFavorites: [],
    showQuizSettings: false, quizSettingsChapterOpen: false, wrongCompareMatches: [], wrongComparePos: 0, wrongCompareShowCard: false,
    quizExplain: '', quizHoldPool: [], quizHoldChapter: -1, quizHoldType: '',
    showQuizJump: false, quizNotes: {}, quizCorrections: {},
    showQuizNoteEditor: false, showQuizCorrectionEditor: false, quizNoteDraft: '', quizCorrectionCategory: '题干有误', quizCorrectionNote: '', quizCorrectionTip: '',
    examMode: 0, examPick: -1, examPaperIdx: 0, examTitle: '', examQuestions: [], examLeft: 0, examPos: 0, examPicked: [], examAnswers: {}, examGraded: false,
    examSetupTip: '', showExamCard: false, examMarked: [], showExamConfirm: false,
    reviewMode: 0, dueDeck: '全部', flipped: false, reviewOnlyKey: false, duePos: 0,
    selDecks: ['手太阴肺经', '足阳明胃经', '足太阳膀胱经'], quizOnlyKey: false, quizCountN: '10',
    quizCards: [], quizRunning: false, quizPos: 0, quizFlip: false, quizTip: '',
    todayLearned: [], deletedIds: [], showReviewDeckSheet: false, showQuizScopeSheet: false,
    herbKw: '', herbViewMode: 'herb', quickChapterIdx: -1, quickKw: '', quickMastered: [], quickPickCi: -1, quickPickGi: -1, quickPickShow: false, quickPickKey: '',
    compareCategory: 0, compareIndex: 0,
    compareQuizShow: false, compareQuizQs: [], compareQuizQIdx: 0, compareQuizPicked: '', compareQuizScore: 0, compareQuizFinished: false, compareQuizIsHerb: false, compareQuizPairIdx: 0, compareQuizFromWrong: false,
    darkMode: false, eyeGlassOpacity: 55, eyeBgBrightness: 50, eyeBgPath: '', eyeBgData: '', eyeBgTip: '', largeFont: false, showEyeBgSheet: false, showEyeDisplaySheet: false,
    remindOn: false, remindHour: 20, remindMin: 0, remindTip: '', remindTimeOpen: false,
    mineSub: 0, nickname: '鹈鹕镇医学生', avatarText: '医', avatarBg: 0xFF5C9442, avatarUri: '', avatarData: '', avatarImgB64: '', avatarTip: '',
    totalReviews: 0, todayReviews: 0, streakDays: 0, lastStudyDate: '', showAvatar: false, nickEdit: '',
    manKw: '', manDeck: '全部', editId: '', editTag: '', editDeck: '', editQ: '', editA: '', editN: '', editKey: false,
    importText: '', importDeck: '手太阴肺经', importTag: '定位与主治', importAsKey: false, importTip: '',
    examDateSaved: '', examDateInput: '', examDateTip: '', dailyGoal: 20, studyDaily: {},
    cloudUrl: '', cloudTip: '', cloudBusy: false, cloudAvatarUrl: '', cloudAccount: '', cloudPwd: '', cloudLoggedIn: false, cloudLoginTip: '',
    updHasNew: false, updVersionName: '', updNotes: '', updTip: '', updChecking: false,
    showQuickKey: '', toast: '', remindBanner: false
  };
}
let S = defaultState();

// ---------- 本地存储 ----------
const LS = {
  get(k, def) { try { const v = localStorage.getItem(k); return v === null ? def : v; } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { console.warn('LS set fail', k, e); } },
  getJSON(k, def) { try { const v = localStorage.getItem(k); if (v === null || v === '') return def; return JSON.parse(v); } catch (e) { return def; } },
  setJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { console.warn('LS setJSON fail', k, e); } },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};

// ---------- 工具 ----------
function pad2(n) { return (n < 10 ? '0' : '') + n; }
function dateKey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function todayStr() { return dateKey(new Date()); }
function yesterdayStr() { const d = new Date(); d.setDate(d.getDate() - 1); return dateKey(d); }
function monthDay(d) { return pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function nowMs() { return Date.now(); }
function fmtDays(v) { return Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : String(v); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function escAttr(s) { return esc(s).replace(/\n/g, '&#10;'); }
function nl2br(s) { return esc(s).replace(/\n/g, '<br>'); }
function shuffle(a) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = r[i]; r[i] = r[j]; r[j] = t; } return r; }
function hexToRgb(hex) { const h = hex.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
function rgba(hex, a) { const [r, g, b] = hexToRgb(hex); return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')'; }
function mix(hex, hex2, t) { const a = hexToRgb(hex), b = hexToRgb(hex2); const c = a.map((v, i) => Math.round(v + (b[i] - v) * t)); return '#' + c.map(v => pad2(v.toString(16)).toUpperCase()).join(''); }
function toast(msg) { S.toast = msg; render(); clearTimeout(toast._t); toast._t = setTimeout(() => { if (S.toast === msg) { S.toast = ''; render(); } }, 2200); }

// ---------- 主题色（跟随护眼/液态玻璃设置） ----------
function eyeGlassSafe(kind) {
  let a;
  if (kind === 'main') a = clamp(S.eyeGlassOpacity, 30, 100);
  else if (kind === 'sub') a = clamp(S.eyeGlassOpacity - 10, 26, 100);
  else a = clamp(S.eyeGlassOpacity + 9, 40, 100);
  const hasCustom = !!(S.eyeBgData && S.eyeBgPath);
  const bright = hasCustom ? clamp(S.eyeBgBrightness, 0, 100) : 50;
  if (bright > 50) {
    let f;
    if (bright >= 100) f = kind === 'main' ? 40 : (kind === 'sub' ? 34 : 50);
    else f = kind === 'main' ? 36 : (kind === 'sub' ? 30 : 46);
    if (a < f) a = f;
  }
  return clamp(a, 0, 100);
}
function glassColor(pct, baseHex) { return rgba(baseHex, clamp(pct, 0, 100) / 100); }
function eyeOverlayPct() { return Math.round(89 - clamp(S.eyeBgBrightness, 0, 100) * 0.38); }
function eyeBgHasCustom() { return !!(S.eyeBgData && S.eyeBgPath); }
function dark() { return !!S.darkMode; }
function fs(base) { return S.largeFont ? Math.round(base * 1.15 * 10) / 10 : base; }
function themeColors() {
  const d = dark();
  return {
    d,
    bg: d ? '#080A09' : SV.BG,
    card: d ? glassColor(eyeGlassSafe('main'), '#101214') : SV.CARD,
    cardDark: d ? glassColor(eyeGlassSafe('sub'), '#0C1013') : SV.CARD_DARK,
    text: d ? '#F4F6F5' : SV.TEXT,
    sub: d ? 'rgba(244,246,245,0.70)' : SV.SUB,
    wood: d ? 'rgba(255,255,255,0.35)' : SV.WOOD,
    woodLight: d ? 'rgba(255,255,255,0.25)' : SV.WOOD_LIGHT,
    bar: d ? glassColor(eyeGlassSafe('bar'), '#080B0D') : SV.WOOD_BAR,
    barBorder: d ? 'rgba(255,255,255,0.30)' : '#3D2411',
    accent: d ? '#8FB3A4' : SV.GREEN,
    accentLight: d ? '#B6CCC2' : '#FFFFFF',
    green: d ? '#3F6458' : SV.GREEN,
    danger: d ? '#A2483A' : SV.RED,
    dangerText: d ? '#EDA391' : '#A8402C',
    gold: d ? '#8FB3A4' : SV.GOLD,
    amberBg: d ? 'rgba(38,66,58,0.70)' : '#F6E3B4',
    amberText: d ? '#B6CCC2' : '#7A4112',
    divider: d ? 'rgba(255,255,255,0.20)' : '#D8C39E',
    picked: d ? 'rgba(38,66,58,0.70)' : '#F2D28B',
    wrongText: d ? '#EDA391' : '#A8402C',
    wrongOptionBg: d ? 'rgba(120,60,50,0.88)' : SV.RED,
    wrongOptionBorder: d ? 'rgba(217,147,128,0.70)' : SV.WOOD_LIGHT,
    wrongOptionLetter: d ? '#FFE7DF' : '#FFFFFF',
    wrongBadgeBg: d ? '#A85041' : SV.RED,
    wrongBadgeText: d ? '#FFF1EC' : '#FFFFFF',
    darkGreen: d ? '#26423A' : SV.GOLD,
    correctBg: d ? 'rgba(63,100,88,0.70)' : '#CDE6B5',
    summaryText: d ? '#F4F6F5' : '#111111',
    summaryTitle: d ? '#B6CCC2' : '#D40000',
    summaryHeadBg: d ? '#26423A' : '#1F3BB3',
    cream: SV.CREAM
  };
}
let C = themeColors();
function applyThemeVars() {
  C = themeColors();
  const r = document.documentElement.style;
  r.setProperty('--bg', C.bg);
  r.setProperty('--card', C.card);
  r.setProperty('--card-dark', C.cardDark);
  r.setProperty('--text', C.text);
  r.setProperty('--sub', C.sub);
  r.setProperty('--wood', C.wood);
  r.setProperty('--wood-light', C.woodLight);
  r.setProperty('--bar', C.bar);
  r.setProperty('--bar-border', C.barBorder);
  r.setProperty('--accent', C.accent);
  r.setProperty('--accent-light', C.accentLight);
  r.setProperty('--green', C.green);
  r.setProperty('--danger', C.danger);
  r.setProperty('--danger-text', C.dangerText);
  r.setProperty('--gold', C.gold);
  r.setProperty('--amber-bg', C.amberBg);
  r.setProperty('--amber-text', C.amberText);
  r.setProperty('--divider', C.divider);
  r.setProperty('--picked', C.picked);
  r.setProperty('--wrong-text', C.wrongText);
  r.setProperty('--wrong-option-bg', C.wrongOptionBg);
  r.setProperty('--wrong-option-border', C.wrongOptionBorder);
  r.setProperty('--wrong-option-letter', C.wrongOptionLetter);
  r.setProperty('--wrong-badge-bg', C.wrongBadgeBg);
  r.setProperty('--wrong-badge-text', C.wrongBadgeText);
  r.setProperty('--dark-green', C.darkGreen);
  r.setProperty('--correct-bg', C.correctBg);
  r.setProperty('--summary-text', C.summaryText);
  r.setProperty('--summary-title', C.summaryTitle);
  r.setProperty('--summary-head', C.summaryHeadBg);
  r.setProperty('--cream', C.cream);
  // 主题色 meta
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', C.bg);
}

// ---------- 加载与合并 ----------
async function fetchJSON(url, timeoutMs) {
  const ms = timeoutMs || 10000;
  const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  const timer = setTimeout(() => { try { if (ctrl) ctrl.abort(); } catch (e) {} }, ms);
  try {
    const opt = { cache: 'no-cache' };
    if (ctrl) opt.signal = ctrl.signal;
    const r = await fetch(url, opt);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } catch (e) {
    const msg = (e && e.name === 'AbortError') ? '网络超时' : ((e && e.message) ? e.message : '网络错误');
    throw new Error(msg);
  } finally { clearTimeout(timer); }
}
// 依次尝试：本站相对路径 → jsDelivr 镜像 → fastly 镜像；每次都有超时，避免无限等待
async function fetchJSONWithFallback(rel, timeoutMs) {
  let lastErr = null;
  for (const base of DATA_MIRRORS) {
    try { return await fetchJSON(base + rel, timeoutMs || 9000); }
    catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('网络错误');
}
// 按需/后台加载中药习题题库；返回 Promise<boolean>。失败时可再次调用（force=true）重试。
function ensureQuizLoaded(force) {
  if (QUIZ_READY) return Promise.resolve(true);
  if (_quizPromise && !force) return _quizPromise;
  QUIZ_ERROR = '';
  _quizPromise = fetchJSONWithFallback('data/quiz.json', 12000).then(arr => {
    CHAPTERS = Array.isArray(arr) ? arr : [];
    QUIZ_READY = true; QUIZ_ERROR = ''; _quizPromise = null;
    try { restoreQuizProgress(); } catch (e) {}
    try { render(); } catch (e) {}
    return true;
  }).catch(err => {
    QUIZ_READY = false; QUIZ_ERROR = (err && err.message) ? err.message : '网络异常';
    _quizPromise = null;
    try { render(); } catch (e) {}
    return false;
  });
  return _quizPromise;
}
// 题库首次加载完成后恢复上次章节/题号（quizpos）；并兜底校正非法章节
function restoreQuizProgress() {
  if (!CHAPTERS.length) return;
  if (!_quizRestored) {
    _quizRestored = true;
    if (_hashQChSet) { /* 深链 #qch=… 优先于上次保存的进度 */ } else try {
      const prog = (LS.get('quizpos', '') || '').split(':');
      if (prog.length >= 2) {
        const ci = parseInt(prog[0], 10), qi = parseInt(prog[1], 10);
        if (!isNaN(ci) && !isNaN(qi) && ci >= 0 && ci < CHAPTERS.length) {
          S.qCh = ci; S.qIdx = clamp(qi, 0, Math.max(CHAPTERS[ci].questions.length - 1, 0));
        }
      }
    } catch (e) {}
  }
  if (!(S.qCh >= 0 && S.qCh < CHAPTERS.length)) S.qCh = Math.min(8, Math.max(0, CHAPTERS.length - 1));
  const ch = CHAPTERS[S.qCh];
  if (ch) S.qIdx = clamp(S.qIdx, 0, Math.max(ch.questions.length - 1, 0));
}

async function loadAll() {
  // 首屏只等必需数据（卡片/挖空/对比/快快记/模拟卷，约 0.57MB）；中药习题题库（约 1MB）不阻塞首屏
  const [cards, cloze, compare, quick, exam] = await Promise.all([
    fetchJSONWithFallback('data/cards.json', 12000), fetchJSONWithFallback('data/cloze.json', 12000),
    fetchJSONWithFallback('data/compare.json', 12000), fetchJSONWithFallback('data/quick.json', 12000),
    fetchJSONWithFallback('data/exam.json', 12000)
  ]);
  CLOZE = cloze; COMPARE = compare; QUICK = quick; EXAM_PAPERS = Array.isArray(exam) ? exam : [];

  // 合并卡片（同原生：内容+进度，自定义追加，删除的种子不恢复）
  const delList = (LS.get('deletedids', '') || '').split(',').filter(Boolean);
  S.deletedIds = delList;
  const del = new Set(delList);
  const saved = LS.getJSON('savedcards', []);
  const savedMap = {};
  (Array.isArray(saved) ? saved : []).forEach(c => { savedMap[c.id] = c; });
  const merged = [];
  cards.forEach(sd => {
    if (del.has(sd.id)) return;
    const sv = savedMap[sd.id];
    if (sv) merged.push({ id: sd.id, deck: sv.deck || sd.deck, tag: sv.tag || sd.tag, question: sv.question || sd.question, answer: sv.answer || sd.answer, needling: sv.needling || '', isKey: !!sv.isKey, level: sv.level || 0, next: sv.next || 0 });
    else merged.push({ id: sd.id, deck: sd.deck, tag: sd.tag, question: sd.question, answer: sd.answer, needling: sd.needling || '', isKey: !!sd.isKey, level: sd.level || 0, next: sd.next || 0 });
  });
  const seedIds = new Set(cards.map(c => c.id));
  Object.keys(savedMap).forEach(id => { if (!seedIds.has(id) && !del.has(id)) merged.push(savedMap[id]); });
  CARDS = merged;

  // 个人资料
  const prof = LS.getJSON('profile', null);
  if (prof && typeof prof === 'object' && prof.nickname != null) {
    S.nickname = prof.nickname || S.nickname;
    S.avatarText = prof.avatarText || S.avatarText;
    if (typeof prof.avatarBg === 'number') S.avatarBg = prof.avatarBg;
    S.avatarUri = prof.avatarUri || '';
    S.totalReviews = prof.totalReviews || 0;
    S.todayReviews = prof.todayReviews || 0;
    S.streakDays = prof.streakDays || 0;
    S.lastStudyDate = prof.lastStudyDate || '';
  }
  if (S.lastStudyDate !== todayStr()) S.todayReviews = 12 - 12; // 0
  S.nickEdit = S.nickname;
  S.avatarData = LS.get('avatardata', '') || '';
  S.avatarImgB64 = LS.get('cloudavatarb64', '') || '';
  S.todayLearned = (LS.get('todaylearned', '') || '').split(',').filter(Boolean);

  // 云端配置
  S.cloudUrl = LS.get('cloudurl', '') || '';
  S.cloudAvatarUrl = LS.get('cloudavatarurl', '') || '';
  S.cloudAccount = LS.get('cloudaccount', '') || '';
  S.cloudPwd = LS.get('cloudpwd', '') || '';
  S.cloudLoggedIn = !!S.cloudAccount;

  // 设置
  S.darkMode = LS.get('darkmode', '0') === '1';
  S.remindOn = LS.get('remindon', '0') === '1';
  S.remindHour = LS.get('remindhour', '') === '' ? 20 : (parseInt(LS.get('remindhour', '20'), 10) || 0);
  S.remindMin = parseInt(LS.get('remindmin', '0'), 10) || 0;
  S.eyeGlassOpacity = clamp(parseInt(LS.get('eyeglassopacity', '55'), 10) || 55, 30, 100);
  S.eyeBgBrightness = clamp(parseInt(LS.get('eyebgbrightness', '50'), 10) || 50, 0, 100);
  S.eyeBgData = LS.get('eyebgdata', '') || '';
  S.eyeBgPath = S.eyeBgData ? 'eye_bg' : (LS.get('eyebgpath', '') || '');
  if (!S.eyeBgData) S.eyeBgPath = '';
  S.largeFont = LS.get('largefont', '0') === '1';
  S.herbViewMode = LS.get('herbviewmode', 'herb') || 'herb';
  const qci = LS.get('quickchapteridx', '-1');
  S.quickChapterIdx = qci === '' ? -1 : (parseInt(qci, 10) || -1);
  S.quickMastered = (LS.get('quickmastered', '') || '').split(',').filter(Boolean);
  S.quizTypeFilter = LS.get('quiztypefilter', '全部') || '全部';
  S.quizHideDone = LS.get('quizhidedone', '0') === '1';
  S.quizAutoRemoveDone = LS.get('quizautoremovedone', '1') === '1';
  S.favOnly = LS.get('favonly', '0') === '1';
  S.quizFavorites = (LS.get('quizfavorites', '') || '').split(',').filter(Boolean);
  S.examDateSaved = LS.get('examdate', '') || '';
  S.examDateInput = S.examDateSaved;
  S.dailyGoal = parseInt(LS.get('dailygoal', '20'), 10) || 20;
  S.studyDaily = LS.getJSON('studydaily', {}) || {};
  S.quizNotes = LS.getJSON('quiznotes', {}) || {};
  S.quizCorrections = LS.getJSON('quizcorrections', {}) || {};
  S.wrongObj = LS.getJSON('wrongbook', {}) || {};
  const prog = (LS.get('quizpos', '') || '').split(':');
  if (prog.length >= 2) {
    const ci = parseInt(prog[0], 10), qi = parseInt(prog[1], 10);
    if (!isNaN(ci) && !isNaN(qi) && ci >= 0 && ci < CHAPTERS.length) {
      S.qCh = ci; S.qIdx = clamp(qi, 0, Math.max(CHAPTERS[ci].questions.length - 1, 0));
    }
  }
  APP_READY = true;
  // 后台加载习题题库；进入「中药习题」或「学习报告」时会自动等待/重试
  ensureQuizLoaded();
}

// ---------- 持久化 ----------
function saveProfile() {
  LS.setJSON('profile', { nickname: S.nickname, avatarText: S.avatarText, avatarBg: S.avatarBg, avatarUri: S.avatarUri, totalReviews: S.totalReviews, todayReviews: S.todayReviews, streakDays: S.streakDays, lastStudyDate: S.lastStudyDate });
}
function persistCards() {
  LS.setJSON('savedcards', CARDS);
  LS.set('deletedids', S.deletedIds.join(','));
}
function saveWrong() { LS.setJSON('wrongbook', S.wrongObj); }
function wrongRaw() { return JSON.stringify(S.wrongObj); }
function saveProgress() { LS.set('quizpos', S.qCh + ':' + S.qIdx); }
function saveSettings() {
  LS.set('darkmode', S.darkMode ? '1' : '0');
  LS.set('remindon', S.remindOn ? '1' : '0');
  LS.set('remindhour', String(S.remindHour));
  LS.set('remindmin', String(S.remindMin));
}
function saveV10Settings() {
  LS.set('eyeglassopacity', String(clamp(S.eyeGlassOpacity, 30, 100)));
  LS.set('eyebgbrightness', String(clamp(S.eyeBgBrightness, 0, 100)));
  LS.set('eyebgpath', S.eyeBgPath || '');
  LS.set('eyebgdata', S.eyeBgData || '');
  LS.set('largefont', S.largeFont ? '1' : '0');
  LS.set('herbviewmode', S.herbViewMode || 'herb');
  LS.set('quickchapteridx', String(S.quickChapterIdx));
  LS.set('quickmastered', S.quickMastered.join(','));
  LS.set('quiztypefilter', S.quizTypeFilter || '全部');
  LS.set('quizhidedone', S.quizHideDone ? '1' : '0');
  LS.set('quizautoremovedone', S.quizAutoRemoveDone ? '1' : '0');
  LS.set('favonly', S.favOnly ? '1' : '0');
  LS.set('quizfavorites', S.quizFavorites.join(','));
  LS.set('examdate', S.examDateSaved || '');
  LS.set('dailygoal', String(S.dailyGoal));
  LS.setJSON('studydaily', S.studyDaily);
  LS.setJSON('quiznotes', S.quizNotes);
  LS.setJSON('quizcorrections', S.quizCorrections);
}
function saveCloudConfig() {
  LS.set('cloudurl', S.cloudUrl || '');
  LS.set('cloudavatarurl', S.cloudAvatarUrl || '');
  LS.set('cloudaccount', S.cloudAccount || '');
  LS.set('cloudpwd', S.cloudPwd || '');
  LS.set('cloudavatarb64', S.avatarImgB64 || '');
}
