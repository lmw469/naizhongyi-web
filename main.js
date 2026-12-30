/* 奶中医 Web/PWA — main.js：交互动作、TTS、文件处理、Service Worker、初始化 */
'use strict';

const HU = {
  playing: false, queue: [], qIdx: 0, label: '', doneTip: '', speedIdx: 1,
  speedLabel() { return this.speedIdx === 0 ? '0.8x' : (this.speedIdx === 2 ? '1.2x' : '1.0x'); }
};
const HU_SPEEDS = [0.8, 1.0, 1.2];
let _composing = false;
let _swReg = null;

function scheduleRender() { clearTimeout(scheduleRender._t); scheduleRender._t = setTimeout(() => render(), 80); }
let _searchT = null;
function scheduleSearchRender() { clearTimeout(_searchT); _searchT = setTimeout(() => render(), 180); }

// ================= 通用小动作 =================
function setTab(i) { S.tab = i; S.mineSub = 0; if (i === 1) { S.duePos = 0; S.flipped = false; } render(); }
function setMineSub(i) { S.mineSub = i; if (i === 3 && !QUIZ_READY) { ensureQuizLoaded(); } render(); }
function retryQuizLoad() { QUIZ_ERROR = ''; _quizPromise = null; ensureQuizLoaded(true); render(); }
function inputField(name, value) {
  if (name === 'herbKw') { S.herbKw = value; S.herbSearchPick = ''; S.herbQuickPick = ''; if (!_composing) scheduleSearchRender(); return; }
  if (name === 'quickKw') { S.quickKw = value; if (value.trim() && S.quickPickCi >= 0) { S.quickPickCi = -1; S.quickPickGi = -1; S.quickPickShow = false; } if (!_composing) scheduleSearchRender(); return; }
  if (name === 'manKw') { S.manKw = value; if (!_composing) scheduleSearchRender(); return; }
  if (name === 'nickEdit') { S.nickEdit = value; const el = document.getElementById('nick-preview'); if (el) el.textContent = value.trim() || S.nickname; return; }
  S[name] = value;
}

// ================= 练习：挖空 / 对比 / 习题 / 考试 =================
function setLearnMode(i) { S.learnMode = i; if (i === 2 && !QUIZ_READY) { ensureQuizLoaded(); } render(); }
function scrollMainToBottom() {
  setTimeout(() => {
    const el = document.getElementById('content');
    if (!el) return;
    try { el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }); } catch (e) { el.scrollTop = el.scrollHeight; }
  }, 80);
}
function scrollMainTop() {
  const el = document.getElementById('content');
  if (el) el.scrollTop = 0;
}
function pickCloze(oi) {
  if (S.clozePick) return;
  const idx = clamp(S.clozeIdx, 0, CLOZE.length - 1), item = CLOZE[idx]; if (!item) return;
  const opt = item.options[oi]; if (opt == null) return;
  S.clozePick = opt; recordStudy();
  const key = item.title.split('（')[0];
  const match = CARDS.find(c => c.question.includes(key));
  if (match) markLearnedToday(match.id);
  render();
  scrollMainToBottom();
}
function clozePrev() { S.clozeIdx = (clamp(S.clozeIdx, 0, CLOZE.length - 1) - 1 + CLOZE.length) % CLOZE.length; S.clozePick = ''; render(); scrollMainTop(); }
function clozeNext() { S.clozeIdx = (clamp(S.clozeIdx, 0, CLOZE.length - 1) + 1) % CLOZE.length; S.clozePick = ''; render(); scrollMainTop(); }
function setCompareCat(cat) { switchCompareCategory(cat); render(); }
function cmpPrev() { const len = currentComparePairs().length; if (!len) return; setCompareIndex(clamp(S.compareIndex, 0, len - 1) - 1); render(); }
function cmpNext() { const len = currentComparePairs().length; if (!len) return; recordStudy(); setCompareIndex(clamp(S.compareIndex, 0, len - 1) + 1); render(); }
function openCmpQuiz() { const len = currentComparePairs().length; if (!len) return; openCompareQuizInCat(S.compareCategory === 1, clamp(S.compareIndex, 0, len - 1), false); render(); }
function cmpQuizPick(oi) { const q = S.compareQuizQs[S.compareQuizQIdx]; if (!q) return; const opt = q.options[oi]; if (opt != null) answerCompareQuiz(opt); render(); }
function cmpQuizNext() { nextCompareQuiz(); render(); }
function cmpQuizRestart() { restartCompareQuiz(); render(); }
function cmpQuizClose() { closeCompareQuiz(); render(); }
function cmpQuizBack() {
  closeCompareQuiz();
  if (S.compareQuizFromWrong) { S.wrongCompareShowCard = true; }
  else { S.tab = 0; S.learnMode = 1; S.compareCategory = S.compareQuizIsHerb ? 1 : 0; const len = currentComparePairs().length; S.compareIndex = clamp(S.compareQuizPairIdx, 0, Math.max(len - 1, 0)); }
  render();
}
function openQuizSettings() { S.showQuizSettings = true; render(); }
function closeQuizSettings() { S.showQuizSettings = false; render(); }
function toggleQuizSettingsChapter() { S.quizSettingsChapterOpen = !S.quizSettingsChapterOpen; render(); }
function selectChapterAction(idx) { selectQuizChapter(idx); S.quizSettingsChapterOpen = false; render(); }
function setTypeFilterAction(ki) { const kinds = ['全部', 'A', 'B', 'D', 'X', '判断']; setQuizTypeFilter(kinds[ki] || '全部'); render(); }
function setSourceAction(ki) { const kinds = ['全部', '未做', '错题', '收藏', '全部错题']; setQuizSource(kinds[ki] || '全部'); render(); }
function toggleAutoRemoveAction() { toggleQuizAutoRemoveDone(); render(); }
function moreSummary() { S.showSummary = !S.showSummary; S.showQuizSettings = false; render(); }
function moreStats() { S.showStats = !S.showStats; S.showQuizSettings = false; render(); }
function moreExam() { S.showQuizSettings = false; S.examSetupTip = ''; S.examMode = 1; render(); }
function resetQuizFiltersAction() { resetQuizFilters(); render(); }
function toggleFavAction() { toggleFavoriteCurrent(); render(); }
function closeSummary() { S.showSummary = false; render(); }
function closeStats() { S.showStats = false; render(); }
function pickQuizOption(oi) { const q = currentQuizQ(); if (!q) return; const letter = quizOptionLetter(q, oi, q.options[oi]); toggleQuizPick(letter); render(); }
function submitQuizAction() { submitQuiz(); render(); }
function prevQuizAction() { prevQuizQuestion(); render(); }
function nextQuizAction() { nextQuizQuestion(); render(); }
function openQuizJump() { S.showQuizJump = true; render(); }
function closeQuizJump() { S.showQuizJump = false; render(); }
function jumpToQuiz(pos) { const items = quizJumpItems(); const it = items[pos]; if (it) jumpToQuizItem(it); S.showQuizJump = false; render(); }
function toggleNoteEditor() { if (S.showQuizNoteEditor) { S.showQuizNoteEditor = false; S.showQuizCorrectionEditor = false; } else openCurrentQuizNote(); render(); }
function cancelNoteEditor() { S.showQuizNoteEditor = false; render(); }
function saveNoteAction() { saveCurrentQuizNote(); render(); }
function clearNoteAction() { S.quizNoteDraft = ''; saveCurrentQuizNote(); render(); }
function toggleCorrectionEditor() { if (S.showQuizCorrectionEditor) { S.showQuizCorrectionEditor = false; S.quizCorrectionTip = ''; } else openCurrentQuizCorrection(); render(); }
function setCorrectionCategory(ci) { const cats = ['题干有误', '答案有误', '解析不清', '其他']; S.quizCorrectionCategory = cats[ci] || '题干有误'; S.quizCorrectionTip = ''; render(); }
function saveCorrectionAction() { saveCurrentQuizCorrection(); render(); }
function cancelCorrectionEditor() { S.showQuizCorrectionEditor = false; S.quizCorrectionTip = ''; render(); }
function deleteCorrectionAction() { deleteCurrentQuizCorrection(); render(); }
function showWrongCompare() { syncCompareFromGlobal(currentWrongCompareIndex()); S.wrongCompareShowCard = true; render(); }
function otherWrongCompare() { if (!S.wrongCompareMatches.length) return; S.wrongComparePos = (S.wrongComparePos + 1) % S.wrongCompareMatches.length; syncCompareFromGlobal(currentWrongCompareIndex()); render(); }
function openWrongCompareQuiz() { openCompareQuizGlobal(currentWrongCompareIndex(), true); render(); }
function speakExplain() { speakText(S.quizExplain || quizAnswerText()); }

// ---- 考试 ----
function setExamScopeAll() { S.examScopeIdxs = []; S.examSetupTip = ''; render(); }
function toggleExamScope(idx) { S.examSetupTip = ''; const i = S.examScopeIdxs.indexOf(idx); if (i >= 0) S.examScopeIdxs = S.examScopeIdxs.filter(x => x !== idx); else S.examScopeIdxs = S.examScopeIdxs.concat([idx]).sort((a, b) => a - b); render(); }
function toggleExamType(ki) { const kinds = ['A', 'B', 'D', 'X', '判断']; S.examSetupTip = ''; const kind = kinds[ki]; if (!kind) return; if (S.examTypes.includes(kind)) S.examTypes = S.examTypes.filter(x => x !== kind); else S.examTypes = S.examTypes.concat([kind]); render(); }
function setExamSource(si) { const srcs = ['全部', '未做', '错题', '收藏']; S.examSource = srcs[si] || '全部'; S.examSetupTip = ''; render(); }
function startExamAction() { startExam(); render(); }
function examBackToPractice() { S.examMode = 0; render(); }
function examPick(oi) {
  const q = examCurQ(); if (!q) return;
  const letter = quizOptionLetter(q, oi, q.options[oi]);
  if (examIsMulti()) { if (S.examPicked.includes(letter)) S.examPicked = S.examPicked.filter(x => x !== letter); else S.examPicked = S.examPicked.concat([letter]); }
  else S.examPicked = [letter];
  render();
}
function examPrev() { examSaveCurrent(); if (S.examPos > 0) S.examPos--; examLoadPos(S.examPos); render(); }
function examNext() { examSaveCurrent(); if (S.examPos + 1 < S.examChL.length) S.examPos++; examLoadPos(S.examPos); render(); }
function examToggleMark() { if (S.examMarked.includes(S.examPos)) S.examMarked = S.examMarked.filter(x => x !== S.examPos); else S.examMarked = S.examMarked.concat([S.examPos]); render(); }
function examOpenCard() { examSaveCurrent(); S.showExamCard = true; render(); }
function examCloseCard() { S.showExamCard = false; render(); }
function examJump(pos) { examSaveCurrent(); if (pos >= 0 && pos < S.examChL.length) { S.examPos = pos; examLoadPos(pos); } S.showExamCard = false; render(); }
function examRequestFinish() { requestExamFinish(); render(); }
function examConfirmCancel() { S.showExamConfirm = false; render(); }
function examConfirmOk() { S.showExamConfirm = false; finishExamUi(); render(); }
function examRetryWrong() { S.examMode = 0; S.wrongOnly = true; S.wrongAll = false; S.favOnly = false; S.quizHideDone = false; S.qIdx = 0; clearHold(); clearQuizAnswerState(); render(); }
function examBackFromResult() { S.examMode = 0; render(); }

// ================= 复习 =================
function setReviewMode(i) { S.reviewMode = i; if (i === 0) { S.duePos = 0; S.flipped = false; } render(); }
function openReviewDeckSheet() { S.showReviewDeckSheet = true; render(); }
function closeReviewDeckSheet() { S.showReviewDeckSheet = false; render(); }
function toggleReviewOnlyKey() { S.reviewOnlyKey = !S.reviewOnlyKey; S.duePos = 0; S.flipped = false; render(); }
function pickDueDeckIdx(di) { const decks = ['全部', '今日所学'].concat(selectableDecks()).filter((d, i, a) => a.indexOf(d) === i); S.dueDeck = decks[di] || '全部'; S.duePos = 0; S.flipped = false; render(); }
function flipCard(force) { S.flipped = (force === true) ? true : !S.flipped; render(); }
function gradeCardAction(res) {
  const due = dueCardsFor(); if (!due.length) return;
  const idx = ((S.duePos % due.length) + due.length) % due.length; const c = due[idx];
  S.flipped = false; gradeCard(c, res); render();
}
function reviewRefresh() { S.duePos = 0; S.flipped = false; render(); }
function openQuizScopeSheet() { S.showQuizScopeSheet = true; render(); }
function closeQuizScopeSheet() { S.showQuizScopeSheet = false; render(); }
function toggleSelDeckIdx(di) { const decks = selectableDecks(); const deck = decks[di]; if (!deck) return; S.selDecks = S.selDecks.includes(deck) ? S.selDecks.filter(x => x !== deck) : S.selDecks.concat([deck]); render(); }
function setQuizCountNAction(n) { S.quizCountN = n; render(); }
function toggleQuizOnlyKeyAction() { S.quizOnlyKey = !S.quizOnlyKey; render(); }
function startRandomQuizAction() { startRandomQuiz(); render(); }
function quizFlipCard() { S.quizFlip = !S.quizFlip; render(); }
function quizNextItem() { const c = S.quizCards[S.quizPos]; if (!c) return; markLearnedToday(c.id); recordStudy(); S.quizPos++; S.quizFlip = false; render(); }
function quizEndAction() { S.quizRunning = false; render(); }

// ================= 药典 / TTS =================
function speakText(text) {
  try { if (!('speechSynthesis' in window)) { toast('当前浏览器不支持朗读'); return; } window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-CN'; u.rate = 1; window.speechSynthesis.speak(u); } catch (e) { toast('当前浏览器不支持朗读'); }
}
function setHerbMode(m) {
  try { window.speechSynthesis.cancel(); } catch (e) {}
  HU.playing = false; HU.label = '';
  S.herbViewMode = m === 0 ? 'herb' : 'quick'; saveV10Settings(); render();
}
function toggleSearchPickAt(ri) { const c = herbSearchResults()[ri]; if (!c) return; S.herbSearchPick = S.herbSearchPick === c.id ? '' : c.id; render(); }
function toggleSearchQuickAt(ri) { const c = herbSearchResults()[ri]; if (!c) return; S.herbQuickPick = S.herbQuickPick === c.id ? '' : c.id; render(); }
function speakSearchAt(ri) { const c = herbSearchResults()[ri]; if (!c) return; S.herbSearchPick = c.id; speakText(c.tag + '。' + c.answer); render(); }
function goReviewDeckByCardAt(ri) { const c = herbSearchResults()[ri]; if (!c) return; S.dueDeck = c.deck; S.tab = 1; S.mineSub = 0; S.duePos = 0; S.flipped = false; render(); }
function goReviewDeck(di) { const deck = herbDeckList()[di]; if (!deck) return; S.dueDeck = deck; S.tab = 1; S.mineSub = 0; S.duePos = 0; S.flipped = false; render(); }
function pickQuickChapter(ci) { S.quickChapterIdx = ci; S.quickPickCi = -1; S.quickPickGi = -1; S.quickPickShow = false; saveV10Settings(); render(); }
function quickChapterBack() { S.quickChapterIdx = -1; saveV10Settings(); render(); }
function quickRandom() { startQuickPractice(); render(); }
function quickExitPick() { S.quickPickCi = -1; S.quickPickGi = -1; S.quickPickShow = false; render(); }
function quickReveal() { S.quickPickShow = true; render(); }
function quickToggleMastered(ci, gi) { toggleQuickMastered(ci, gi); render(); }
function quickSpeakGroup(ci, gi) { const ch = QUICK[ci]; if (!ch) return; const g = ch.groups[gi]; if (!g) return; ttsStart([{ text: groupSpeech(g), label: ch.title + ' · ' + g.label }]); }
function quickListenUnmastered() {
  const items = [];
  QUICK.forEach((ch, ci) => ch.groups.forEach((g, gi) => { if (!isQuickMastered(ci, gi)) items.push({ text: groupSpeech(g), label: ch.title + ' · ' + g.label }); }));
  if (!items.length) { HU.doneTip = '已全部掌握，没有未掌握的记忆组'; render(); return; }
  ttsStart(items);
}
function quickListenChapter() {
  const ci = S.quickChapterIdx, ch = QUICK[ci]; if (!ch) return;
  if (!ch.groups.length) { HU.doneTip = '本章暂无记忆组'; render(); return; }
  ttsStart(ch.groups.map(g => ({ text: groupSpeech(g), label: ch.title + ' · ' + g.label })));
}
function ttsStart(items) {
  if (!('speechSynthesis' in window)) { HU.doneTip = '当前浏览器不支持朗读'; render(); return; }
  HU.queue = items; HU.qIdx = 0; HU.playing = true; HU.doneTip = ''; ttsSpeakCurrent(); render();
}
function ttsSpeakCurrent() {
  if (!HU.playing || HU.qIdx < 0 || HU.qIdx >= HU.queue.length) { HU.playing = false; return; }
  const it = HU.queue[HU.qIdx]; HU.label = it.label;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(it.text);
    u.lang = 'zh-CN'; u.rate = HU_SPEEDS[HU.speedIdx] || 1;
    u.onend = () => {
      if (!HU.playing) return;
      if (HU.qIdx + 1 < HU.queue.length) { HU.qIdx++; ttsSpeakCurrent(); scheduleRender(); }
      else { HU.playing = false; HU.label = ''; HU.doneTip = '朗读结束'; scheduleRender(); }
    };
    u.onerror = () => { HU.playing = false; HU.label = ''; scheduleRender(); };
    window.speechSynthesis.speak(u);
  } catch (e) { HU.playing = false; }
}
function ttsPrev() { if (HU.qIdx > 0) { HU.qIdx--; ttsSpeakCurrent(); scheduleRender(); } }
function ttsNext() { if (HU.qIdx + 1 < HU.queue.length) { HU.qIdx++; ttsSpeakCurrent(); scheduleRender(); } }
function ttsStop() { try { window.speechSynthesis.cancel(); } catch (e) {} HU.playing = false; HU.label = ''; render(); }
function ttsSpeed() { HU.speedIdx = (HU.speedIdx + 1) % 3; render(); }
function ttsDismissTip() { HU.doneTip = ''; render(); }

// ================= 我的 =================
function toggleDark() { S.darkMode = !S.darkMode; saveSettings(); render(); }
function toggleLarge() { S.largeFont = !S.largeFont; saveV10Settings(); render(); }
function openEyeBg() { S.eyeBgTip = ''; S.showEyeBgSheet = true; render(); }
function closeEyeBg() { S.showEyeBgSheet = false; render(); }
function resetEyeBg() { S.eyeBgData = ''; S.eyeBgPath = ''; LS.del('eyebgdata'); S.eyeBgTip = '已恢复默认黑色背景'; S.showEyeBgSheet = false; saveV10Settings(); render(); }
function pickEyeImage() { const el = document.getElementById('file-eye'); if (el) el.click(); }
function openEyeDisplay() { S.showEyeDisplaySheet = true; render(); }
function closeEyeDisplay() { saveV10Settings(); S.showEyeDisplaySheet = false; render(); }
function applyEyeBgDom() {
  if (!dark()) return;
  const ov = document.querySelector('#bg .bgimg-ov'); if (ov) ov.style.opacity = String(eyeOverlayPct() / 100);
}
function setEyeBright(v) { S.eyeBgBrightness = clamp(Math.round(parseFloat(v) / 5) * 5, 0, 100); applyThemeVars(); applyEyeBgDom(); const lb = document.querySelector('[data-lbl="bright"]'); if (lb) lb.textContent = S.eyeBgBrightness + '%'; }
function setEyeGlass(v) { S.eyeGlassOpacity = clamp(Math.round(parseFloat(v) / 5) * 5, 30, 100); applyThemeVars(); const lb = document.querySelector('[data-lbl="glass"]'); if (lb) lb.textContent = S.eyeGlassOpacity + '%'; }
function toggleRemind() { S.remindOn = !S.remindOn; saveSettings(); S.remindTip = S.remindOn ? ('已开启：每天 ' + pad2(S.remindHour) + ':' + pad2(S.remindMin) + ' 提醒你复习（网页版：打开页面时提醒）') : '每日提醒已关闭'; render(); }
function toggleRemindTime() { S.remindTimeOpen = !S.remindTimeOpen; render(); }
function setRemindTime(v) { const p = String(v || '').split(':'); if (p.length >= 2) { S.remindHour = clamp(parseInt(p[0], 10) || 0, 0, 23); S.remindMin = clamp(parseInt(p[1], 10) || 0, 0, 59); saveSettings(); } }
function confirmRemindTime() { saveSettings(); if (S.remindOn) { S.remindTip = '已开启：每天 ' + pad2(S.remindHour) + ':' + pad2(S.remindMin) + ' 提醒你复习（网页版：打开页面时提醒）'; LS.del('remindshown'); } S.remindTimeOpen = false; render(); }
function dismissRemindBanner() { S.remindBanner = false; render(); }
function openAvatar() { S.nickEdit = S.nickname; S.avatarTip = ''; S.showAvatar = true; render(); }
function closeAvatar() { S.showAvatar = false; render(); }
function pickStamp(i) {
  const s = STAMPS[i]; if (!s) return;
  S.avatarText = s[0]; S.avatarBg = ((0xFF000000 | parseInt(s[1].slice(1), 16)) >>> 0);
  S.avatarUri = ''; S.avatarData = ''; S.avatarImgB64 = ''; S.avatarTip = ''; LS.del('avatardata'); saveProfile(); render();
}
function pickAvatarImage() { const el = document.getElementById('file-avatar'); if (el) el.click(); }
function saveAvatar() { S.nickname = (S.nickEdit || '').trim() || '鹈鹕镇医学生'; saveProfile(); S.showAvatar = false; render(); }
function saveExamDate() {
  const v = (S.examDateInput || '').trim();
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(v) && parseDay(v) !== null;
  if (!ok) S.examDateTip = '日期格式不正确，请输入 YYYY-MM-DD（如 2027-06-15）';
  else { S.examDateSaved = v; S.examDateTip = '已保存目标考试日期：' + v + '（' + examCountdown() + '）'; saveV10Settings(); }
  render();
}
function clearExamDate() { S.examDateSaved = ''; S.examDateInput = ''; S.examDateTip = '已清除目标考试日期'; saveV10Settings(); render(); }
function setDailyGoal(g) { S.dailyGoal = g; saveV10Settings(); render(); }
function gotoPracticeFromReport() { S.tab = 0; S.mineSub = 0; S.learnMode = 2; S.examMode = 0; S.wrongAll = false; S.wrongOnly = false; S.favOnly = false; S.quizHideDone = false; S.quizTypeFilter = '全部'; S.qIdx = 0; S.picked = []; S.submitted = false; clearHold(); render(); }
function gotoWrongFromReport() { S.tab = 0; S.mineSub = 0; S.learnMode = 2; S.examMode = 0; S.wrongAll = false; S.wrongAllPos = 0; S.wrongOnly = true; S.favOnly = false; S.quizHideDone = false; S.quizTypeFilter = '全部'; S.qIdx = 0; S.picked = []; S.submitted = false; clearHold(); render(); }
function gotoReviewFromReport() { S.tab = 1; S.mineSub = 0; S.reviewMode = 0; S.duePos = 0; S.flipped = false; render(); }
function gotoQuickFromReport() { S.tab = 2; S.mineSub = 0; S.herbViewMode = 'quick'; S.quickKw = ''; startQuickPractice(); render(); }
function specialPractice(ci) { S.tab = 0; S.learnMode = 2; S.examMode = 0; S.mineSub = 0; S.qCh = ci; S.qIdx = 0; S.picked = []; S.submitted = false; S.wrongAll = false; S.wrongOnly = false; S.favOnly = false; S.quizHideDone = false; S.quizTypeFilter = '全部'; saveProgress(); clearHold(); clearQuizAnswerState(); render(); }

// ---- 卡库管理 ----
function manageFiltered() {
  const kw = S.manKw || '';
  return CARDS.filter(c => (S.manDeck === '全部' || c.deck === S.manDeck) && (!kw || c.tag.includes(kw) || c.question.includes(kw) || c.answer.includes(kw) || c.deck.includes(kw))).slice(0, 120);
}
function setManDeckIdx(di) { const seen = []; CARDS.forEach(c => { if (!seen.includes(c.deck)) seen.push(c.deck); }); const decks = ['全部'].concat(seen); S.manDeck = decks[di] || '全部'; render(); }
function editCardAt(fi) { const c = manageFiltered()[fi]; if (!c) return; S.editId = c.id; S.editTag = c.tag; S.editDeck = c.deck; S.editQ = c.question; S.editA = c.answer; S.editN = c.needling || ''; S.editKey = !!c.isKey; render(); }
function deleteCardAt(fi) { const c = manageFiltered()[fi]; if (!c) return; CARDS = CARDS.filter(x => x.id !== c.id); if (!S.deletedIds.includes(c.id)) S.deletedIds.push(c.id); persistCards(); render(); }
function cancelEditCard() { S.editId = ''; render(); }
function toggleEditKey() { S.editKey = !S.editKey; render(); }
function saveEditCard() {
  const c = CARDS.find(x => x.id === S.editId); if (c) { c.deck = S.editDeck; c.tag = S.editTag; c.question = S.editQ; c.answer = S.editA; c.needling = S.editN; c.isKey = S.editKey; persistCards(); }
  S.editId = ''; render();
}
function toggleImportAsKey() { S.importAsKey = !S.importAsKey; render(); }
function batchImportAction() { handleBatchImport(); render(); }

// ---- 云端 ----
function cloudLoginAction() { cloudLogin(); }
function cloudRegisterAction() { cloudRegister(); }
function cloudUploadAction() { cloudUpload(); }
function cloudDownloadAction() { cloudDownload(); }
function cloudLogoutAction() { cloudLogout(); }

// ================= Service Worker / 更新 =================
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  try {
    navigator.serviceWorker.register('sw.js').then(reg => {
      _swReg = reg;
      if (reg.waiting) { S.updHasNew = true; S.updNotes = '新版本已就绪，点击「刷新到新版」即可更新'; S.updTip = '发现新版本'; render(); }
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing; if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) { S.updHasNew = true; S.updNotes = '新版本已就绪，点击「刷新到新版」即可更新'; S.updTip = '发现新版本'; render(); }
        });
      });
    }).catch(() => {});
    // 从后台回到前台时顺便检查一次新版本（PWA 常驻后台后重新打开的场景）
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && _swReg) { try { _swReg.update(); } catch (e) {} }
    });
  } catch (e) {}
}
async function checkUpdateAction() {
  if (!('serviceWorker' in navigator)) { S.updTip = '当前浏览器不支持自动更新，请刷新页面'; render(); return; }
  S.updChecking = true; S.updTip = '正在检查更新…'; render();
  try {
    const reg = _swReg || await navigator.serviceWorker.getRegistration();
    if (reg) {
      await reg.update();
      await new Promise(r => setTimeout(r, 1600));
      if (reg.waiting) { S.updHasNew = true; S.updNotes = '新版本已就绪，点击「刷新到新版」即可更新'; S.updTip = '发现新版本'; }
      else { S.updHasNew = false; S.updNotes = ''; S.updTip = '已是最新版本（如刚发版，浏览器可能需几秒后再次检查）'; }
    } else { S.updHasNew = false; S.updTip = '已是最新版本'; }
  } catch (e) { S.updTip = '检查更新失败，请稍后再试'; }
  S.updChecking = false; render();
}
function applyUpdate() {
  try {
    const reg = _swReg;
    if (reg && reg.waiting) {
      let done = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (done) return; done = true; location.reload(); });
      reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      setTimeout(() => { if (!done) location.reload(); }, 1600);
    } else location.reload();
  } catch (e) { location.reload(); }
}

// ================= 护眼背景裁剪（可拖动 / 双指缩放 / 按钮缩放；输出 9:20 1080×2400 JPEG） =================
const EYE_CROP = { show: false, img: null, imgW: 0, imgH: 0, url: '', revoke: false, scale: 1, offX: 0, offY: 0, frameW: 0, frameH: 0, baseW: 0, baseH: 0, pointers: new Map(), pinch: null, drag: null };
function eyeCropCleanup() {
  if (EYE_CROP.revoke && EYE_CROP.url) { try { URL.revokeObjectURL(EYE_CROP.url); } catch (e) {} }
  EYE_CROP.img = null; EYE_CROP.url = ''; EYE_CROP.revoke = false;
  EYE_CROP.pointers.clear(); EYE_CROP.pinch = null; EYE_CROP.drag = null;
}
function startEyeCrop(url, revoke) {
  eyeCropCleanup();
  const img = new Image();
  img.onload = () => {
    if (!(img.naturalWidth > 0 && img.naturalHeight > 0)) { if (revoke) { try { URL.revokeObjectURL(url); } catch (e) {} } S.eyeBgTip = '无法读取这张图片，请换一张静态图片'; render(); return; }
    EYE_CROP.img = img; EYE_CROP.imgW = img.naturalWidth; EYE_CROP.imgH = img.naturalHeight; EYE_CROP.url = url; EYE_CROP.revoke = !!revoke;
    EYE_CROP.scale = 1; EYE_CROP.offX = 0; EYE_CROP.offY = 0; EYE_CROP.show = true;
    S.showEyeBgSheet = false; S.showEyeDisplaySheet = false; S.showAvatar = false;
    render();
  };
  img.onerror = () => { if (revoke) { try { URL.revokeObjectURL(url); } catch (e) {} } S.eyeBgTip = '无法读取这张图片，请换一张静态图片'; render(); };
  img.src = url;
}
function openEyeCropFromBg() { if (!S.eyeBgData) return; startEyeCrop(S.eyeBgData, false); }
function eyeCropClamp() {
  const mx = Math.max(0, (EYE_CROP.baseW * EYE_CROP.scale - EYE_CROP.frameW) / 2);
  const my = Math.max(0, (EYE_CROP.baseH * EYE_CROP.scale - EYE_CROP.frameH) / 2);
  EYE_CROP.offX = clamp(EYE_CROP.offX, -mx, mx);
  EYE_CROP.offY = clamp(EYE_CROP.offY, -my, my);
}
function eyeCropPaint() {
  const el = document.getElementById('eye-crop-img'); if (!el) return;
  const dispW = EYE_CROP.baseW * EYE_CROP.scale, dispH = EYE_CROP.baseH * EYE_CROP.scale;
  el.style.width = dispW + 'px'; el.style.height = dispH + 'px';
  el.style.left = ((EYE_CROP.frameW - dispW) / 2 + EYE_CROP.offX) + 'px';
  el.style.top = ((EYE_CROP.frameH - dispH) / 2 + EYE_CROP.offY) + 'px';
  const hint = document.getElementById('eye-crop-hint');
  if (hint) hint.textContent = '双指缩放 · 单指拖动调整位置 · 当前 ' + EYE_CROP.scale.toFixed(1) + '×';
}
function eyeCropZoomAt(cx, cy, ns0) {
  const old = EYE_CROP.scale;
  const ns = clamp(ns0, 1, 4);
  const k = ns / old;
  EYE_CROP.offX = cx - (cx - EYE_CROP.offX) * k;
  EYE_CROP.offY = cy - (cy - EYE_CROP.offY) * k;
  EYE_CROP.scale = ns;
  eyeCropClamp(); eyeCropPaint();
}
function eyeCropZoomBy(d) { eyeCropZoomAt(0, 0, EYE_CROP.scale + d); }
function eyeCropReset() { EYE_CROP.scale = 1; EYE_CROP.offX = 0; EYE_CROP.offY = 0; eyeCropClamp(); eyeCropPaint(); }
function eyeCropReselect() { const el = document.getElementById('file-eye'); if (el) el.click(); }
function eyeCropCancel() { eyeCropCleanup(); EYE_CROP.show = false; S.showEyeBgSheet = true; render(); }
function eyeCropDone() {
  const img = EYE_CROP.img;
  if (!img || !(EYE_CROP.frameW > 0) || !(EYE_CROP.frameH > 0)) { toast('取景框尚未就绪，请稍后再试'); return; }
  try {
    const tw = 1080, th = 2400;
    const coverOut = Math.max(tw / EYE_CROP.imgW, th / EYE_CROP.imgH) * EYE_CROP.scale;
    const dw = EYE_CROP.imgW * coverOut, dh = EYE_CROP.imgH * coverOut;
    const kw = tw / EYE_CROP.frameW, kh = th / EYE_CROP.frameH;
    const sx = (tw - dw) / 2 + EYE_CROP.offX * kw, sy = (th - dh) / 2 + EYE_CROP.offY * kh;
    const c = document.createElement('canvas'); c.width = tw; c.height = th;
    const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, tw, th);
    ctx.drawImage(img, sx, sy, dw, dh);
    const data = c.toDataURL('image/jpeg', 0.9);
    S.eyeBgData = data; S.eyeBgPath = 'eye_bg';
    S.eyeBgTip = '已设置裁剪后的本地护眼背景，仅护眼模式显示';
    eyeCropCleanup(); EYE_CROP.show = false; S.showEyeBgSheet = false;
    try { LS.set('eyebgdata', data); } catch (e2) { S.eyeBgTip = '本地存储空间不足，背景已应用但重启后可能丢失'; }
    saveV10Settings();
    if (!dark()) toast('已设置护眼背景，开启「护眼模式」后显示'); else toast('已设置护眼背景');
    render();
  } catch (e) { toast('裁剪保存失败，请换一张图片重试'); }
}
function bindEyeCrop() {
  if (typeof EYE_CROP === 'undefined' || !EYE_CROP.show) return;
  const stage = document.getElementById('eye-crop-stage');
  const frame = document.getElementById('eye-crop-frame');
  const imgEl = document.getElementById('eye-crop-img');
  if (!stage || !frame || !imgEl) return;
  // 每次重绘后重新测量取景框（9:20，放进舞台内）
  const sw = stage.clientWidth, sh = stage.clientHeight;
  if (sw > 0 && sh > 0) {
    const fitW = Math.min(sw, sh * 9 / 20);
    EYE_CROP.frameW = Math.max(1, Math.floor(fitW));
    EYE_CROP.frameH = Math.max(1, EYE_CROP.frameW * 20 / 9);
    frame.style.width = EYE_CROP.frameW + 'px';
    frame.style.height = EYE_CROP.frameH + 'px';
    const cover = Math.max(EYE_CROP.frameW / EYE_CROP.imgW, EYE_CROP.frameH / EYE_CROP.imgH);
    EYE_CROP.baseW = EYE_CROP.imgW * cover; EYE_CROP.baseH = EYE_CROP.imgH * cover;
    eyeCropClamp();
    eyeCropPaint();
  }
  EYE_CROP.pointers.clear(); EYE_CROP.pinch = null; EYE_CROP.drag = null;
  function rel(ev) { const r = frame.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
  frame.addEventListener('pointerdown', ev => {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    try { frame.setPointerCapture(ev.pointerId); } catch (e) {}
    EYE_CROP.pointers.set(ev.pointerId, rel(ev));
    if (EYE_CROP.pointers.size === 1) {
      const p = EYE_CROP.pointers.values().next().value;
      EYE_CROP.drag = { sx: p.x, sy: p.y, ox: EYE_CROP.offX, oy: EYE_CROP.offY };
      EYE_CROP.pinch = null;
    } else if (EYE_CROP.pointers.size === 2) {
      const ps = Array.from(EYE_CROP.pointers.values());
      const r = frame.getBoundingClientRect();
      EYE_CROP.pinch = {
        dist: Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) || 1,
        midX: (ps[0].x + ps[1].x) / 2 - r.width / 2, midY: (ps[0].y + ps[1].y) / 2 - r.height / 2,
        scale: EYE_CROP.scale, ox: EYE_CROP.offX, oy: EYE_CROP.offY
      };
      EYE_CROP.drag = null;
    }
    ev.preventDefault();
  });
  frame.addEventListener('pointermove', ev => {
    if (!EYE_CROP.pointers.has(ev.pointerId)) return;
    EYE_CROP.pointers.set(ev.pointerId, rel(ev));
    if (EYE_CROP.pointers.size >= 2 && EYE_CROP.pinch) {
      const ps = Array.from(EYE_CROP.pointers.values()).slice(0, 2);
      const r = frame.getBoundingClientRect();
      const midX = (ps[0].x + ps[1].x) / 2 - r.width / 2, midY = (ps[0].y + ps[1].y) / 2 - r.height / 2;
      const ns = clamp(EYE_CROP.pinch.scale * (Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) / EYE_CROP.pinch.dist), 1, 4);
      const k = ns / EYE_CROP.pinch.scale;
      EYE_CROP.scale = ns;
      EYE_CROP.offX = midX - (EYE_CROP.pinch.midX - EYE_CROP.pinch.ox) * k;
      EYE_CROP.offY = midY - (EYE_CROP.pinch.midY - EYE_CROP.pinch.oy) * k;
      eyeCropClamp(); eyeCropPaint();
    } else if (EYE_CROP.pointers.size === 1 && EYE_CROP.drag) {
      const p = EYE_CROP.pointers.values().next().value;
      EYE_CROP.offX = EYE_CROP.drag.ox + (p.x - EYE_CROP.drag.sx);
      EYE_CROP.offY = EYE_CROP.drag.oy + (p.y - EYE_CROP.drag.sy);
      eyeCropClamp(); eyeCropPaint();
    }
    ev.preventDefault();
  });
  function endPointer(ev) {
    if (!EYE_CROP.pointers.has(ev.pointerId)) return;
    EYE_CROP.pointers.delete(ev.pointerId);
    if (EYE_CROP.pointers.size === 1) {
      const p = EYE_CROP.pointers.values().next().value;
      EYE_CROP.drag = { sx: p.x, sy: p.y, ox: EYE_CROP.offX, oy: EYE_CROP.offY };
      EYE_CROP.pinch = null;
    } else if (EYE_CROP.pointers.size === 0) {
      EYE_CROP.drag = null; EYE_CROP.pinch = null;
    }
  }
  frame.addEventListener('pointerup', endPointer);
  frame.addEventListener('pointercancel', endPointer);
  frame.addEventListener('wheel', ev => {
    ev.preventDefault();
    const r = frame.getBoundingClientRect();
    const cx = ev.clientX - r.left - r.width / 2, cy = ev.clientY - r.top - r.height / 2;
    eyeCropZoomAt(cx, cy, EYE_CROP.scale * Math.exp(-ev.deltaY * 0.0015));
  }, { passive: false });
  if (bindEyeCrop._onResize) window.removeEventListener('resize', bindEyeCrop._onResize);
  bindEyeCrop._onResize = () => { if (EYE_CROP.show) bindEyeCrop(); };
  window.addEventListener('resize', bindEyeCrop._onResize);
}

// ================= 文件选择（头像 / 护眼背景） =================
function bindFileInputs() {
  const av = document.getElementById('file-avatar');
  if (av) av.addEventListener('change', e => {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    if (f.type === 'image/gif') { toast('不支持动图，请换一张静态图片'); return; }
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = Math.max(img.width, img.height, 1), sc = Math.min(1, 160 / maxDim);
        const w = Math.max(1, Math.round(img.width * sc)), h = Math.max(1, Math.round(img.height * sc));
        const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
        const data = c.toDataURL('image/jpeg', 0.82);
        S.avatarData = data; S.avatarUri = 'photo';
        const b64 = data.split(',')[1] || '';
        if (b64.length < 22000) { S.avatarImgB64 = b64; S.avatarTip = '头像读取成功：已带上照片（约' + Math.floor(b64.length / 1024) + 'KB），将随云端一起保存'; }
        else { S.avatarImgB64 = ''; S.avatarTip = '头像读取失败：图片为空或过大，请重新选一次头像'; }
        LS.set('avatardata', data); saveProfile(); saveCloudConfig(); render();
      };
      img.onerror = () => { S.avatarTip = '头像读取失败：无法识别这张图片，请换一张'; render(); };
      img.src = fr.result;
    };
    fr.readAsDataURL(f);
  });
  const eye = document.getElementById('file-eye');
  if (eye) eye.addEventListener('change', e => {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    if (f.type === 'image/gif') { S.eyeBgTip = '不支持动图，请换一张静态图片（GIF/视频/动态照片不能设为背景）'; render(); return; }
    if (f.type && !f.type.startsWith('image/')) { S.eyeBgTip = '请选择图片文件（静态图片）'; render(); return; }
    try {
      const url = URL.createObjectURL(f);
      startEyeCrop(url, true); // 先进入可拖动/缩放的 9:20 取景界面，点「完成」才裁剪保存
    } catch (e2) {
      S.eyeBgTip = '无法读取这张图片，请换一张静态图片'; render();
    }
  });
}
// ================= 考试计时 =================
function examTick() {
  if (S.examMode !== 2) return;
  if (S.examLeft > 0) {
    S.examLeft--;
    const el = document.getElementById('exam-timer');
    if (el) { const l = Math.max(S.examLeft, 0); el.textContent = pad2(Math.floor(l / 60)) + ':' + pad2(l % 60); }
  }
  if (S.examLeft <= 0) { finishExamUi(); render(); }
}

// ================= 提醒 / 启动 / Hash 调试 =================
function afterLoadReminder() {
  if (!S.remindOn) return;
  const now = new Date(); const mins = now.getHours() * 60 + now.getMinutes();
  const target = S.remindHour * 60 + S.remindMin;
  if (mins >= target && LS.get('remindshown', '') !== todayStr()) { S.remindBanner = true; LS.set('remindshown', todayStr()); }
}
function applyHash() {
  const h = location.hash.replace(/^#/, ''); if (!h) return;
  const p = {};
  h.split('&').forEach(kv => { const arr = kv.split('='); p[arr[0]] = arr.length > 1 ? arr[1] : '1'; });
  if (p.tab !== undefined) S.tab = parseInt(p.tab, 10) || 0;
  if (p.mode !== undefined) S.learnMode = parseInt(p.mode, 10) || 0;
  if (p.dark !== undefined) S.darkMode = p.dark === '1';
  if (p.mine !== undefined) { S.tab = 3; S.mineSub = parseInt(p.mine, 10) || 0; }
  if (p.herb !== undefined) { S.tab = 2; S.herbViewMode = p.herb; }
  if (p.qch !== undefined) { _hashQChSet = true; const qc = parseInt(p.qch, 10) || 0; S.qCh = CHAPTERS.length ? clamp(qc, 0, CHAPTERS.length - 1) : qc; S.qIdx = 0; }
  if (p.showquiz !== undefined) { S.tab = 0; S.learnMode = 2; }
  if (p.exam !== undefined) { S.tab = 0; S.learnMode = 2; S.examMode = parseInt(p.exam, 10) || 0; }
}

async function init() {
  try { bindFileInputs(); } catch (e) {}
  document.addEventListener('compositionstart', () => { _composing = true; }, true);
  document.addEventListener('compositionend', e => { _composing = false; const el = e.target; if (el && el.getAttribute && el.getAttribute('data-input')) inputField(el.getAttribute('data-input'), el.value); }, true);
  registerSW();
  try { await loadAll(); }
  catch (e) {
    const app = document.getElementById('app');
    if (app) app.innerHTML = '<div style="padding:70px 24px;text-align:center;font-size:15px;color:#7A5B40;line-height:1.8">题库数据加载失败：' + esc(String(e && e.message || e)) + '<br><span style="font-size:12px;color:#9C7B5E">请检查网络（首次打开需下载约 0.5MB 数据），点下方按钮重试</span><br><br><button onclick="location.reload()" style="padding:10px 22px;border-radius:10px;border:1px solid #9C6B3F;background:#5C9442;color:#fff;font-size:14px;font-weight:700">重新加载</button></div>';
    return;
  }
  applyHash();
  afterLoadReminder();
  // 如果直接落在需要习题题库的页面（中药习题 / 学习报告 / 考试），立刻加载题库（显示加载中，完成后自动重绘）
  if ((S.tab === 0 && S.learnMode === 2) || (S.tab === 3 && S.mineSub === 3)) { if (!QUIZ_READY) ensureQuizLoaded(); }
  render();
  setInterval(examTick, 1000);
}
if (document.readyState === 'loading') { window.addEventListener('DOMContentLoaded', init); } else { init(); }
