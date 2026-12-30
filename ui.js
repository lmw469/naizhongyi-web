/* 奶中医 Web/PWA — ui.js：外壳 + 练习/习题/考试 + 对应浮层 */
'use strict';

// ================= 渲染入口 =================
let _scrollMem = {};
function render() {
  applyThemeVars();
  const app = document.getElementById('app');
  if (!app) return;
  // 记住滚动与焦点
  const active = document.activeElement;
  let focusId = '', selS = null, selE = null;
  if (active && active.id && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
    focusId = active.id;
    try { selS = active.selectionStart; selE = active.selectionEnd; } catch (e) {}
  }
  document.querySelectorAll('[data-scroll]').forEach(el => { _scrollMem[el.getAttribute('data-scroll')] = el.scrollTop; });
  app.className = (S.darkMode ? 'dark ' : '') + (S.largeFont ? 'large' : '');
  let html = bgHtml();
  html += '<div class="wrap"><div class="content" id="content" data-scroll="main">' + tabContent() + '</div>' + tabbarHtml() + '</div>';
  html += overlaysHtml();
  if (S.remindBanner) html += remindBannerHtml();
  if (S.updHasNew) html += '<button class="upd-chip" onclick="applyUpdate()">发现新版本 · 点此更新</button>';
  if (S.toast) html += '<div class="toast">' + esc(S.toast) + '</div>';
  app.innerHTML = html;
  // 恢复滚动
  document.querySelectorAll('[data-scroll]').forEach(el => {
    const k = el.getAttribute('data-scroll');
    if (_scrollMem[k] != null) el.scrollTop = _scrollMem[k];
  });
  if (focusId) {
    const el = document.getElementById(focusId);
    if (el) {
      el.focus({ preventScroll: true });
      if (selS != null) { try { el.setSelectionRange(selS, selE); } catch (e) {} }
    }
  }
  if (typeof bindEyeCrop === 'function') { try { bindEyeCrop(); } catch (e) {} }
}
function bgHtml() {
  const d = dark();
  if (!d) return '<div id="bg"></div>';
  if (eyeBgHasCustom()) {
    const ov = eyeOverlayPct() / 100;
    const extra = S.eyeBgBrightness > 50 ? '<div class="bgimg-dark-top"></div><div class="bgimg-dark-bot"></div>' : '';
    return '<div id="bg"><img class="bgimg" src="' + S.eyeBgData + '" alt=""><div class="bgimg-ov" style="opacity:' + ov + '"></div><div class="bgimg-sheen"></div>' + extra + '</div>';
  }
  return '<div id="bg"><div class="glow g1"></div><div class="glow g2"></div><div class="glow g3"></div><div class="sheen"></div><div class="vignette"></div></div>';
}
function tabbarHtml() {
  const labels = ['练习', '复习', '药典', '我的'];
  return '<div class="tabbar">' + labels.map((l, i) => '<button class="tab' + (S.tab === i ? ' on' : '') + '" onclick="setTab(' + i + ')">' + l + '</button>').join('') + '</div>';
}
function tabContent() {
  if (!APP_READY) return '<div style="padding-top:120px;text-align:center;color:var(--sub)">正在载入题库…</div>';
  if (S.tab === 0) return learnView();
  if (S.tab === 1) return reviewView();
  if (S.tab === 2) return herbView();
  return mineView();
}
function remindBannerHtml() {
  return '<div class="banner"><div style="font-size:18px">⏰</div><div class="grow" style="font-weight:700">奶中医 · 每日提醒：' + pad2(S.remindHour) + ':' + pad2(S.remindMin) + ' 到啦，奶娃提醒你该复习了</div><button class="btn btn-sm btn-card" onclick="dismissRemindBanner()">知道了</button></div>';
}
function overlaysHtml() {
  let h = '';
  h += compareQuizOverlayHtml();
  h += quizSettingsSheetHtml();
  h += quizJumpOverlayHtml();
  h += examCardOverlayHtml();
  h += examConfirmOverlayHtml();
  h += moreOverlaysHtml();
  return h;
}

// ================= 练习页 =================
function learnView() {
  const modes = ['挖空填空', '易混对比', '中药习题'];
  let h = '<div class="top-pad" style="padding:14px 18px 0"><h1 class="h1">今日练习</h1><div class="sub">腧穴 + 中药 · 双教材研习</div></div>';
  h += '<div style="margin:12px 18px 0"><div class="seg">' + modes.map((m, i) => '<button class="' + (S.learnMode === i ? 'on' : '') + '" onclick="setLearnMode(' + i + ')">' + m + '</button>').join('') + '</div></div>';
  if (S.learnMode === 0 && CLOZE.length) h += clozeView();
  else if (S.learnMode === 2) h += quizView();
  else if (currentComparePairs().length) h += compareView();
  else h += '<div style="height:24px"></div>';
  return h;
}

function clozeView() {
  const list = CLOZE, idx = clamp(S.clozeIdx, 0, list.length - 1);
  const item = list[idx], picked = S.clozePick;
  let h = '<div style="padding:12px 18px 14px">';
  h += '<div class="card" style="padding:18px">';
  h += '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px"><span class="pill" style="background:' + C.green + '">' + esc(item.deck) + '</span><span class="small bold" style="color:var(--sub)">' + (idx + 1) + ' / ' + list.length + '</span></div>';
  h += '<div style="font-size:' + fs(21) + 'px;font-weight:800;margin-bottom:12px">' + esc(item.title) + '</div>';
  const blankTxt = picked ? (' ' + picked + ' ') : '  _____  ';
  const blankOk = picked === item.correctWord;
  const blankStyle = picked
    ? ('color:' + (blankOk ? '#FFFFFF' : C.wrongOptionLetter) + ';font-weight:800;background:' + (blankOk ? C.green : C.wrongOptionBg) + ';border-radius:6px;padding:1px 4px')
    : ('color:' + C.text + ';font-weight:800');
  h += '<div style="font-size:' + fs(17) + 'px;line-height:' + fs(31) + 'px;word-break:break-word">' + esc(item.sentenceBefore) + '<span style="' + blankStyle + '">' + esc(blankTxt) + '</span>' + esc(item.sentenceAfter) + '</div>';
  h += '</div>';
  // 选项
  h += '<div style="margin-top:12px">';
  item.options.forEach((opt, oi) => {
    let fg = C.text, bg = C.card, borderCol = C.woodLight;
    if (picked) {
      if (opt === item.correctWord) { bg = C.green; fg = '#FFFFFF'; }
      else if (picked === opt) { bg = C.wrongOptionBg; fg = '#FFFFFF'; borderCol = C.wrongOptionBorder; }
      else bg = C.cardDark;
    }
    h += '<button class="btn btn-block" style="height:44px;border-radius:10px;font-size:' + fs(15) + 'px;font-weight:800;margin-bottom:9px;background:' + bg + ';color:' + fg + ';border:1px solid ' + borderCol + '" onclick="pickCloze(' + oi + ')">' + esc(opt) + '</button>';
  });
  h += '</div>';
  if (picked) {
    const ok = picked === item.correctWord;
    h += '<div class="panel" style="padding:12px;margin-top:12px"><div style="font-size:14px;font-weight:800;color:' + (ok ? C.accent : C.dangerText) + '">' + (ok ? '回答正确' : '正确答案：' + esc(item.correctWord)) + '</div><div style="font-size:' + fs(13) + 'px;line-height:' + fs(21) + 'px;margin-top:6px;color:var(--text)">' + esc(item.tip) + '</div></div>';
  }
  h += '<div style="display:flex;gap:12px;margin-top:12px">';
  h += '<button class="btn btn-card grow" style="height:44px" onclick="clozePrev()">上一题</button>';
  h += '<button class="btn btn-green grow" style="height:44px" onclick="clozeNext()">下一题</button>';
  h += '</div></div>';
  return h;
}

function compareView() {
  const list = currentComparePairs(), idx = clamp(S.compareIndex, 0, list.length - 1), pair = list[idx];
  let h = '<div style="padding:12px 18px 20px">';
  h += '<div class="seg" style="margin-bottom:16px">' + ['经络腧穴', '中药'].map((m, i) => '<button class="' + (S.compareCategory === i ? 'on' : '') + '" onclick="setCompareCat(' + i + ')">' + m + '</button>').join('') + '</div>';
  h += '<div style="display:flex;justify-content:space-between;margin-bottom:8px"><span class="small bold" style="color:var(--wood)">' + esc(pair.category) + '</span><span class="small bold" style="color:var(--sub)">' + (idx + 1) + ' / ' + list.length + '</span></div>';
  h += compareColumnsHtml(pair, 16);
  h += '<div class="panel" style="padding:16px;margin-top:16px"><div class="small bold" style="color:var(--wood);margin-bottom:6px">区分口诀</div><div style="font-size:' + fs(14) + 'px;line-height:' + fs(23) + 'px">' + esc(pair.keyDiff) + '</div></div>';
  h += '<button class="btn btn-green btn-block" style="height:46px;margin-top:16px" onclick="openCmpQuiz()">做对比小测</button>';
  h += '<div style="display:flex;gap:12px;margin-top:12px"><button class="btn btn-card grow" style="height:46px" onclick="cmpPrev()">上一组</button><button class="btn btn-card grow" style="height:46px" onclick="cmpNext()">下一组</button></div>';
  h += '</div>';
  return h;
}
function compareColumnsHtml(pair, pad) {
  const side = (name, deck, loc, spec, isLeft) => {
    let s = '<div class="card" style="flex:1;min-width:0;padding:' + pad + 'px;border-radius:14px">';
    s += '<div style="background:' + (isLeft ? C.green : C.darkGreen) + ';color:#fff;font-weight:800;font-size:' + fs(15) + 'px;text-align:center;padding:8px;border-radius:8px;margin-bottom:8px;word-break:break-word">' + esc(name) + '</div>';
    s += '<div class="tiny" style="color:var(--sub);margin-bottom:6px">' + esc(deck) + '</div>';
    s += '<div style="font-size:' + fs(13) + 'px;line-height:' + fs(21) + 'px;word-break:break-word">' + esc(loc) + '</div>';
    s += '<div style="font-size:' + fs(12) + 'px;line-height:' + fs(19) + 'px;font-weight:800;color:' + (isLeft ? C.accent : C.gold) + ';margin-top:6px;word-break:break-word">' + esc(spec) + '</div>';
    s += '</div>';
    return s;
  };
  return '<div style="display:flex;gap:10px;align-items:flex-start">' + side(pair.leftName, pair.leftDeck, pair.leftLoc, pair.leftSpec, true) + side(pair.rightName, pair.rightDeck, pair.rightLoc, pair.rightSpec, false) + '</div>';
}

// ================= 对比小测浮层 =================
function compareQuizOverlayHtml() {
  if (!S.compareQuizShow) return '';
  const pair = currentQuizPair();
  let h = '<div class="scrim"><div class="modal" style="max-width:430px">';
  const sub = (pair ? plainCompareName(pair.leftName) + ' vs ' + plainCompareName(pair.rightName) : '') + ' · ' + (S.compareQuizFromWrong ? '错题联动' : '易混对比');
  h += '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px"><div><div class="bold" style="font-size:18px">对比小测</div><div class="small" style="color:var(--sub)">' + esc(sub) + '</div></div><button class="btn btn-dark btn-sm" onclick="cmpQuizClose()">关闭</button></div>';
  if (S.compareQuizFinished) {
    h += '<div class="center" style="padding-top:8px">';
    h += '<div class="bold" style="font-size:' + fs(22) + 'px;margin-bottom:10px">得分：' + S.compareQuizScore + ' / ' + S.compareQuizQs.length + '</div>';
    h += '<div style="font-size:' + fs(14) + 'px;color:var(--sub);margin-bottom:14px">' + (S.compareQuizScore === S.compareQuizQs.length ? '全部答对，继续保持。' : '已完成本组对比小测，可返回对比卡再看一遍。') + '</div>';
    h += '<button class="btn btn-green btn-block" style="height:46px" onclick="cmpQuizRestart()">再测一次</button>';
    h += '<div style="display:flex;gap:12px;margin-top:12px"><button class="btn btn-card grow" style="height:44px" onclick="cmpQuizClose()">关闭</button><button class="btn btn-wood grow" style="height:44px" onclick="cmpQuizBack()">返回对比</button></div>';
    h += '</div>';
  } else if (S.compareQuizQs.length && S.compareQuizQs[S.compareQuizQIdx]) {
    const q = S.compareQuizQs[S.compareQuizQIdx], picked = S.compareQuizPicked;
    h += '<div class="small bold" style="color:var(--sub);margin-bottom:8px">第 ' + (S.compareQuizQIdx + 1) + ' / ' + S.compareQuizQs.length + ' 题</div>';
    h += '<div class="bold" style="font-size:' + fs(16) + 'px;line-height:' + fs(25) + 'px;margin-bottom:10px">' + esc(q.prompt) + '</div>';
    q.options.forEach((opt, oi) => {
      let bg = oi % 2 === 0 ? C.card : C.cardDark;
      const isWrongPick = picked && picked === opt && opt !== q.correct;
      if (picked) { if (opt === q.correct) bg = C.green; else if (picked === opt) bg = C.wrongOptionBg; else bg = C.cardDark; }
      const letterCol = picked ? '#fff' : C.wood;
      const borderCol = isWrongPick ? C.wrongOptionBorder : C.woodLight;
      h += '<button class="opt" style="background:' + bg + ';align-items:flex-start;border-color:' + borderCol + '" onclick="cmpQuizPick(' + oi + ')"><span class="letter" style="color:' + letterCol + '">' + String.fromCharCode(65 + oi) + '.</span><span class="otext" style="font-size:' + fs(14) + 'px;line-height:' + fs(21) + 'px">' + esc(opt) + '</span></button>';
    });
    if (picked) {
      const ok = picked === q.correct;
      h += '<div class="bold" style="font-size:' + fs(14) + 'px;line-height:' + fs(22) + 'px;color:' + (ok ? C.accent : C.dangerText) + '">' + (ok ? '回答正确' : '回答错误，正确答案：' + esc(q.correct)) + '</div>';
      if (pair) h += '<div style="font-size:' + fs(13) + 'px;line-height:' + fs(20) + 'px;color:var(--sub);margin-top:6px">提示：' + esc(pair.keyDiff) + '</div>';
      h += '<button class="btn btn-green btn-block" style="height:44px;margin-top:12px" onclick="cmpQuizNext()">' + (S.compareQuizQIdx >= S.compareQuizQs.length - 1 ? '查看得分' : '下一题') + '</button>';
    }
  }
  h += '</div></div>';
  return h;
}

// ================= 中药习题 =================
function quizView() {
  if (!QUIZ_READY) return quizLoadingHtml();
  if (S.examMode === 1) return examSetupView();
  if (S.examMode === 2) return examRunView();
  if (S.examMode === 3) return examResultView();
  return quizMainView();
}
function quizLoadingHtml() {
  let h = '<div style="padding:46px 22px;text-align:center">';
  if (QUIZ_ERROR) {
    h += '<div class="bold" style="font-size:16px;color:var(--wood);margin-bottom:8px">题库加载失败</div>';
    h += '<div class="small" style="color:var(--sub);line-height:1.7;margin-bottom:14px">' + esc(QUIZ_ERROR) + '<br>请检查网络后重试（首次打开需下载约 0.5MB 题库）</div>';
    h += '<button class="btn btn-green" style="padding:10px 20px;border-radius:10px" onclick="retryQuizLoad()">重新加载题库</button>';
  } else {
    h += '<div class="bold" style="font-size:16px;color:var(--wood);margin-bottom:8px">正在加载中药习题题库…</div>';
    h += '<div class="small" style="color:var(--sub);line-height:1.7">第一次加载（29 章 6467 题）需要一点时间；挖空填空、易混对比、复习、药典这些功能可以直接用，不用等</div>';
  }
  h += '</div>';
  return h;
}
function quizMainView() {
  const poolSize = quizPoolSize();
  const ch = CHAPTERS[S.qCh];
  let h = '<div style="padding:2px 18px 0">';
  // 头部
  h += '<div style="display:flex;align-items:center;gap:8px;padding-top:8px">';
  h += '<div class="grow" style="cursor:pointer" onclick="openQuizSettings()"><div class="bold" style="font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(quizScopeSummary()) + '</div>';
  const chTitle = ch ? ch.title : '';
  const done = ch ? chDone(S.qCh) : 0, total = ch ? ch.questions.length : 0, wrong = ch ? chWrong(S.qCh) : 0;
  h += '<div class="tiny" style="color:var(--sub);margin-top:3px">' + (poolSize > 0 ? ('第 ' + (currentQuizPoolPos() + 1) + ' / ' + poolSize + ' 题 · 已做 ' + done + '/' + total + (wrong > 0 ? ' · 错 ' + wrong : '')) : ('暂无符合筛选的题目 · 已做 ' + done + '/' + total)) + '</div>';
  const flt = quizFilterSummary();
  if (flt) h += '<div class="tiny bold" style="color:var(--wood);margin-top:3px">' + esc(flt) + '</div>';
  h += '</div>';
  h += '<button class="btn btn-sm" style="background:var(--card-dark);color:var(--wood);border:1px solid var(--wood-light)" onclick="openQuizSettings()">修改范围</button>';
  if (poolSize > 0) h += '<button class="btn btn-sm" style="background:var(--card-dark);color:var(--gold);border:1px solid var(--gold)" onclick="openQuizJump()">答题卡</button>';
  h += '</div>';

  if (S.showSummary && ch) {
    h += '<div class="card" style="padding:12px;margin-top:10px;border-color:var(--wood-light)"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><span class="bold" style="font-size:14px;color:var(--wood)">本章提要</span><span class="bold small" style="color:' + (dark() ? C.accentLight : C.wrongText) + ';cursor:pointer" onclick="closeSummary()">收起</span></div><div style="max-height:360px;overflow-y:auto;padding-right:2px">' + summaryHtml(ch) + '</div></div>';
  }
  if (S.showStats) {
    const t = statTotals(); const pct = t.attempts > 0 ? Math.round(t.correct * 100 / t.attempts) : 0;
    h += '<div class="panel" style="padding:12px;margin-top:10px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><span class="bold" style="font-size:15px">学习统计</span><span class="bold small" style="color:' + (dark() ? C.accentLight : C.wrongText) + ';cursor:pointer" onclick="closeStats()">收起</span></div>';
    h += '<div style="font-size:13px;line-height:1.65">今日已做：' + t.today + ' 题　总做题：' + t.attempts + ' 题　总正确率：' + pct + '%</div>';
    h += '<div style="font-size:13px;line-height:1.65">当前最高连续答对：' + t.streakBest + ' 题　薄弱章节：' + esc(weakChapterRank()) + '</div>';
    h += '<div style="font-size:13px;color:var(--sub);margin-top:4px">待练错题总数：' + totalWrong() + '（连续答对2次自动移出）</div>';
    h += '<div style="font-size:11px;color:var(--sub)">数据备份与云端同步请到「我的」中操作。</div></div>';
  }

  if (poolSize === 0) {
    h += '<div style="padding:44px 0 30px;text-align:center">';
    h += '<div class="bold" style="font-size:16px;color:var(--wood);margin-bottom:8px">' + esc(S.favOnly ? '当前筛选下没有已收藏的题目' : (S.wrongOnly ? '当前筛选下没有待练错题' : (S.quizHideDone ? '当前筛选下没有未做的题' : '当前筛选下没有题目'))) + '</div>';
    h += '<div style="font-size:13px;color:var(--sub);margin-bottom:12px">试试切换题型，或重置筛选条件。</div>';
    h += '<button class="btn btn-green" style="padding:9px 16px;border-radius:10px;font-size:13px" onclick="resetQuizFiltersAction()">重置筛选</button>';
    h += '</div></div>';
    return h;
  }
  const q = currentQuizQ();
  if (!q) { h += '</div>'; return h; }
  const key = currentQuizKey(), fav = S.quizFavorites.includes(key), multi = isMultiQuiz(q);
  const ans = ansLetters(q);
  const fullyCorrect = S.submitted && S.picked.length === ans.length && S.picked.every(x => ans.includes(x));
  h += '<div style="padding:12px 18px 16px">';
  // 题型 + 收藏
  h += '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px"><span class="small bold" style="color:var(--wood);flex:1">' + esc(q.type + (multi ? '（多选）' : '')) + '</span>';
  h += '<button class="btn btn-xs" style="background:' + (fav ? C.darkGreen : C.card) + ';color:' + (fav ? '#fff' : C.accent) + ';border:1px solid var(--wood-light);border-radius:10px;padding:5px 10px;font-size:12px" onclick="toggleFavAction()">' + (fav ? '★ 已收藏' : '☆ 收藏') + '</button></div>';
  h += '<div class="bold" style="font-size:' + fs(17) + 'px;line-height:' + fs(27) + 'px;margin-bottom:12px;word-break:break-word">' + esc(q.stem) + '</div>';
  // 选项
  q.options.forEach((opt, oi) => {
    const letter = quizOptionLetter(q, oi, opt);
    const isCorrectPick = ans.includes(letter), isPicked = S.picked.includes(letter);
    const isWrongPicked = S.submitted && isPicked && !isCorrectPick;
    let bg;
    if (!S.submitted) bg = isPicked ? C.picked : C.card;
    else if (isCorrectPick) bg = isPicked ? C.green : C.correctBg;
    else bg = isPicked ? C.wrongOptionBg : C.cardDark;
    let letterCol;
    if (S.submitted) letterCol = isCorrectPick ? '#fff' : (isPicked ? C.wrongOptionLetter : C.wood); else letterCol = isPicked ? '#fff' : C.wood;
    const borderCol = isWrongPicked ? C.wrongOptionBorder : C.woodLight;
    h += '<button class="opt" style="background:' + bg + ';align-items:center;border:1px solid ' + borderCol + '" onclick="pickQuizOption(' + oi + ')"><span class="letter" style="color:' + letterCol + '">' + (oi < 26 ? String.fromCharCode(65 + oi) + '.' : '') + '</span><span class="otext" style="font-size:' + fs(15) + 'px;color:var(--text)">' + esc(opt) + '</span>';
    if (S.submitted && isCorrectPick && !isPicked) h += '<span class="pill pill-mini" style="background:' + C.darkGreen + ';flex-shrink:0">漏选</span>';
    if (S.submitted && !isCorrectPick && isPicked) h += '<span class="pill pill-mini" style="background:' + C.wrongBadgeBg + ';color:' + C.wrongBadgeText + ';flex-shrink:0">错选</span>';
    h += '</button>';
  });
  h += '</div>';
  if (!S.submitted) {
    h += '<div style="padding:0 18px 4px"><button class="btn btn-block" style="height:46px;border-radius:12px;font-size:15px;background:' + (S.picked.length ? C.green : C.sub) + ';color:#fff" onclick="submitQuizAction()">' + (S.picked.length === 0 ? '请先选择答案' : '提交答案（已选 ' + esc(quizPickedText()) + '）') + '</button></div>';
  }
  if (S.submitted) {
    h += '<div style="padding:0 18px"><div class="panel" style="padding:12px;border-radius:12px">';
    h += '<div class="bold" style="font-size:' + fs(14) + 'px;color:' + (fullyCorrect ? C.accent : C.dangerText) + ';margin-bottom:6px">' + (fullyCorrect ? '回答正确' : '回答不正确') + '</div>';
    h += '<div style="font-size:' + fs(13) + 'px;line-height:' + fs(21) + 'px;word-break:break-word">你的选择：' + esc(quizPickedText()) + '　正确答案：' + esc(quizAnswerText()) + '</div>';
    if (S.quizExplain) h += '<div style="font-size:' + fs(13) + 'px;line-height:' + fs(21) + 'px;margin-top:6px;word-break:break-word">解析：' + esc(S.quizExplain) + '</div>';
    // 易混对比联动
    if (!fullyCorrect && S.wrongCompareMatches.length && currentWrongCompareIndex() >= 0) {
      const gi = currentWrongCompareIndex(), pair = COMPARE[gi];
      h += '<div class="card" style="padding:12px;margin-top:8px;border-radius:12px">';
      h += '<div class="bold" style="font-size:' + fs(13) + 'px;margin-bottom:8px">易混对比：' + esc(compareShortName(gi) + (S.wrongCompareMatches.length > 1 ? '（相关 ' + S.wrongCompareMatches.length + ' 组，当前第 ' + (S.wrongComparePos + 1) + ' 组）' : '')) + '</div>';
      if (S.wrongCompareShowCard && pair) {
        h += '<div class="small bold" style="color:var(--wood);margin-bottom:8px">' + esc(pair.category) + '</div>';
        h += compareColumnsHtml(pair, 14);
        h += '<div class="panel" style="padding:14px;margin-top:10px"><div class="small bold" style="color:var(--wood)">区分口诀</div><div style="font-size:' + fs(14) + 'px;line-height:' + fs(23) + 'px;margin-top:4px">' + esc(pair.keyDiff) + '</div></div>';
        h += '<div style="display:flex;gap:10px;margin-top:10px">';
        if (S.wrongCompareMatches.length > 1) h += '<button class="btn btn-card grow" style="height:42px" onclick="otherWrongCompare()">其他匹配组</button>';
        h += '<button class="btn btn-card grow" style="height:42px;color:' + (dark() ? C.accentLight : C.wrongText) + '" onclick="openWrongCompareQuiz()">错题联动小测</button></div>';
      } else {
        h += '<button class="btn btn-card btn-block" style="height:42px" onclick="showWrongCompare()">查看易混对比</button>';
      }
      h += '</div>';
    }
    h += '<div class="small" style="color:var(--sub);margin-top:8px">' + (fullyCorrect ? '已记录本次作答；连续答对2次自动移出错题本' : '已加入错题本；连续答对2次自动移出') + '</div>';
    const note = S.quizNotes[key] || '', corr = S.quizCorrections[key];
    if (note && !S.showQuizNoteEditor) h += '<div style="font-size:' + fs(13) + 'px;line-height:' + fs(21) + 'px;margin-top:6px">我的笔记：' + esc(note) + '</div>';
    if (corr) h += '<div class="small" style="margin-top:6px;color:' + (dark() ? C.accentLight : C.wrongText) + '">已记录纠错：' + esc(quizCorrectionText(corr)) + '</div>';
    h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">';
    h += '<button class="btn btn-card btn-xs" style="font-size:12px;padding:6px 12px" onclick="speakExplain()">🔊 朗读解析</button>';
    h += '<button class="btn btn-card btn-xs" style="font-size:12px;padding:6px 12px" onclick="toggleNoteEditor()">' + (note ? '编辑笔记' : '写笔记') + '</button>';
    h += '<button class="btn btn-card btn-xs" style="font-size:12px;padding:6px 12px" onclick="toggleCorrectionEditor()">纠错</button>';
    h += '</div>';
    if (S.showQuizNoteEditor) {
      h += '<div style="margin-top:8px"><textarea class="txa" id="in-quizNoteDraft" data-input="quizNoteDraft" placeholder="写下你的理解、易错点或记忆方法..." style="height:96px;border-radius:10px" oninput="inputField(\'quizNoteDraft\', this.value)">' + esc(S.quizNoteDraft) + '</textarea>';
      h += '<div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn btn-green btn-sm" onclick="saveNoteAction()">保存笔记</button><button class="btn btn-card btn-sm" onclick="cancelNoteEditor()">取消</button><button class="btn btn-sm" style="background:transparent;color:' + (dark() ? C.accentLight : C.wrongText) + '" onclick="clearNoteAction()">清空并删除</button></div></div>';
    }
    if (S.showQuizCorrectionEditor) {
      h += '<div style="margin-top:8px"><div style="display:flex;gap:6px;flex-wrap:wrap">';
      ['题干有误', '答案有误', '解析不清', '其他'].forEach((cat, ci) => { const sel = S.quizCorrectionCategory === cat; h += '<button class="btn" style="font-size:12px;font-weight:' + (sel ? '800' : '500') + ';padding:5px 9px;border-radius:12px;border:1px solid var(--wood-light);background:' + (sel ? C.danger : C.card) + ';color:' + (sel ? '#fff' : C.text) + '" onclick="setCorrectionCategory(' + ci + ')">' + cat + '</button>'; });
      h += '</div><textarea class="txa" id="in-quizCorrectionNote" data-input="quizCorrectionNote" placeholder="补充说明（选填；分类为“其他”时必填）" style="height:72px;border-radius:10px;margin-top:8px" oninput="inputField(\'quizCorrectionNote\', this.value)">' + esc(S.quizCorrectionNote) + '</textarea>';
      if (S.quizCorrectionTip) h += '<div class="small bold" style="color:' + (dark() ? C.accentLight : C.wrongText) + ';margin-top:6px">' + esc(S.quizCorrectionTip) + '</div>';
      h += '<div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn btn-danger btn-sm" onclick="saveCorrectionAction()">保存纠错</button><button class="btn btn-card btn-sm" onclick="cancelCorrectionEditor()">取消</button>';
      if (corr) h += '<button class="btn btn-danger btn-sm" onclick="deleteCorrectionAction()">删除纠错</button>';
      h += '</div></div>';
    }
    h += '</div></div>';
  }
  h += '<div style="display:flex;gap:12px;padding:12px 18px 0"><button class="btn btn-card grow" style="height:44px" onclick="prevQuizAction()">上一题</button><button class="btn btn-green grow" style="height:44px" onclick="nextQuizAction()">下一题</button></div>';
  h += '</div>';
  return h;
}

function summaryHtml(ch) {
  const lines = sLinesOf(ch.summary || '', ch.title || '');
  let h = '<div class="bold" style="font-size:17px;color:' + C.summaryTitle + ';margin-bottom:6px">' + esc(ch.title) + '</div>';
  h += '<div class="bold" style="font-size:15px;color:' + C.summaryText + ';margin-bottom:6px">[内容提要]</div>';
  let tableRows = '';
  const flushTable = () => { if (tableRows) { h += '<table class="sum-table"><colgroup><col style="width:28%"><col style="width:10%"><col style="width:18%"><col style="width:10%"><col style="width:34%"></colgroup>' + tableRows + '</table>'; tableRows = ''; } };
  lines.forEach((b, i) => {
    if (b.kind === 'heading') { flushTable(); h += '<div class="bold" style="font-size:15px;color:' + C.summaryText + ';margin:8px 0 4px">' + esc(b.text) + '</div>'; }
    else if (b.kind === 'drug') { flushTable(); h += '<div style="margin-left:18px;font-size:14px;line-height:1.6;color:' + C.summaryText + '"><b>' + esc(b.title) + '</b> ' + esc(b.text) + '</div>'; }
    else if (b.kind === 'thead') { flushTable(); tableRows += '<tr>' + [0, 1, 2, 3, 4].map(ci => '<th>' + esc(sTableCell(b.text, ci)) + '</th>').join('') + '</tr>'; }
    else if (b.kind === 'trow') { const bg = dark() ? (i % 2 === 0 ? 'rgba(27,38,32,.18)' : 'rgba(20,30,24,.25)') : (i % 2 === 0 ? '#FFFFFF' : '#DCDCDC'); tableRows += '<tr style="background:' + bg + '">' + [0, 1, 2, 3, 4].map(ci => '<td style="color:' + C.summaryText + '">' + esc(sTableCell(b.text, ci)) + '</td>').join('') + '</tr>'; }
    else { flushTable(); h += '<div style="margin-left:18px;font-size:14px;line-height:1.6;color:' + C.summaryText + ';margin-top:4px">' + esc(b.text) + '</div>'; }
  });
  flushTable();
  return h;
}

// ================= 练习设置弹层 =================
function quizSettingsSheetHtml() {
  if (!S.showQuizSettings) return '';
  let h = '<div class="scrim sheet-scrim" onclick="if(event.target===this)closeQuizSettings()"><div class="sheet"><div style="display:flex;justify-content:space-between;align-items:center"><span class="bold" style="font-size:18px">练习设置</span><button class="btn btn-dark btn-sm" style="border:1px solid var(--wood-light);border-radius:10px;padding:6px 12px" onclick="closeQuizSettings()">关闭</button></div><div class="sheet-body">';
  // 章节
  h += '<div class="bold" style="font-size:14px;color:var(--wood);margin:8px 0">章节</div>';
  h += '<button class="pwc-row" style="margin-bottom:8px" onclick="toggleQuizSettingsChapter()"><span class="grow bold" style="font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(S.wrongAll ? '全部错题' : ((CHAPTERS[S.qCh] && CHAPTERS[S.qCh].title) || '')) + '</span><span class="pill pill-mini" style="background:var(--card-dark);color:var(--wood)">' + (S.quizSettingsChapterOpen ? '收起' : '更换章节') + '</span></button>';
  if (S.quizSettingsChapterOpen) {
    CHAPTERS.forEach((ch, idx) => {
      const sel = S.qCh === idx && !S.wrongAll;
      h += '<button class="pwc-row' + (sel ? ' on' : '') + '" style="background:' + (sel ? C.cardDark : C.card) + ';border-color:' + (sel ? C.green : C.woodLight) + ';padding:9px 12px" onclick="selectChapterAction(' + idx + ')"><span class="grow" style="font-size:13px;font-weight:' + (sel ? '800' : '500') + ';overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:' + (sel ? C.text : C.text) + '">' + esc(ch.title) + '</span>';
      if (chWrong(idx) > 0) h += '<span class="pill pill-mini" style="background:' + C.danger + ';margin-right:6px">错 ' + chWrong(idx) + '</span>';
      h += '<span class="tiny" style="color:var(--sub)">' + chDone(idx) + '/' + ch.questions.length + '</span></button>';
    });
  }
  // 题型
  h += '<div class="bold" style="font-size:14px;color:var(--wood);margin:14px 0 8px">题型</div><div class="grid-3">';
  ['全部', 'A', 'B', 'D', 'X', '判断'].forEach((k, ki) => { const sel = S.quizTypeFilter === k; h += '<button class="btn" style="height:36px;border-radius:10px;font-size:12px;font-weight:' + (sel ? '800' : '500') + ';background:' + (sel ? C.green : C.card) + ';color:' + (sel ? '#fff' : C.text) + ';border:1px solid var(--wood-light)" onclick="setTypeFilterAction(' + ki + ')">' + esc(quizTypeTextOf(k)) + '</button>'; });
  h += '</div>';
  // 题目来源
  h += '<div class="bold" style="font-size:14px;color:var(--wood);margin:14px 0 8px">题目来源</div>';
  ['全部', '未做', '错题', '收藏', '全部错题'].forEach((k, ki) => { const sel = quizSourceSelected(k); h += '<button class="pwc-row' + (sel ? ' on' : '') + '" style="padding:10px 12px" onclick="setSourceAction(' + ki + ')"><span class="grow" style="font-size:13px;font-weight:' + (sel ? '800' : '500') + ';color:' + (sel ? '#fff' : C.text) + '">' + esc(quizSourceLabel(k)) + '</span>' + (sel ? '<span class="tiny bold">当前</span>' : '') + '</button>'; });
  // 练习选项
  h += '<div class="bold" style="font-size:14px;color:var(--wood);margin:14px 0 8px">练习选项</div>';
  if (plainUndone()) {
    h += '<button class="pwc-row" style="align-items:center" onclick="toggleAutoRemoveAction()"><span class="grow"><span class="bold" style="font-size:13px;display:block">答完移除</span><span class="tiny" style="color:var(--sub)">只练未做时，答完的题从当前列表移除</span></span><span class="pill pill-round" style="background:' + (S.quizAutoRemoveDone ? C.green : C.cardDark) + ';color:' + (S.quizAutoRemoveDone ? '#fff' : C.text) + '">' + (S.quizAutoRemoveDone ? '开' : '关') + '</span></button>';
  } else h += '<div class="small" style="color:var(--sub)">开启“只练未做”后可设置答完移除。</div>';
  // 更多工具
  h += '<div class="bold" style="font-size:14px;color:var(--wood);margin:14px 0 8px">更多工具</div>';
  const tool = (label, act, color) => '<button class="pwc-row" style="padding:12px" onclick="' + act + '"><span class="grow bold" style="font-size:13px;color:' + (color || C.text) + '">' + label + '</span><span style="color:var(--sub);font-size:16px">›</span></button>';
  h += tool(S.showSummary ? '本章提要：开' : '本章提要', 'moreSummary()');
  h += tool(S.showStats ? '学习统计：开' : '学习统计', 'moreStats()');
  h += tool('模拟考试', 'moreExam()');
  h += tool('重置筛选', 'resetQuizFiltersAction()', dark() ? C.accentLight : C.wrongText);
  h += '</div>';
  h += '<button class="btn btn-green btn-block" style="height:44px;margin-top:10px;font-size:15px" onclick="closeQuizSettings()">完成</button></div></div>';
  return h;
}

// ================= 答题卡 =================
function quizJumpOverlayHtml() {
  if (!S.showQuizJump) return '';
  const items = quizJumpItems(), pos = currentQuizPoolPos();
  let h = '<div class="scrim"><div class="modal" style="max-width:430px;height:72vh;display:flex;flex-direction:column">';
  h += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><div><div class="bold" style="font-size:18px">答题卡</div><div class="small" style="color:var(--sub)">' + esc((S.wrongAll ? '全部错题' : ((CHAPTERS[S.qCh] && CHAPTERS[S.qCh].title) || '')) + ' · 共 ' + quizPoolSize() + ' 题') + '</div></div><button class="btn btn-dark btn-sm" onclick="closeQuizJump()">关闭</button></div>';
  h += '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px;font-size:11px;color:var(--sub)"><span style="display:flex;gap:4px;align-items:center"><i class="speak-dot" style="background:' + C.card + ';border:1px solid var(--wood-light)"></i>未做</span><span style="display:flex;gap:4px;align-items:center"><i class="speak-dot" style="background:' + C.correctBg + '"></i>答对</span><span style="display:flex;gap:4px;align-items:center"><i class="speak-dot" style="background:' + C.danger + '"></i>错题</span><span style="display:flex;gap:4px;align-items:center"><i class="speak-dot" style="background:' + C.green + '"></i>已掌握</span></div>';
  h += '<div style="flex:1;overflow-y:auto"><div class="jump-grid">';
  items.forEach(item => {
    const cur = item.pos === pos;
    h += '<button class="jump-cell" style="background:' + quizJumpBg(item) + ';color:' + quizJumpColor(item) + ';border:' + (cur ? '2px' : '1.5px') + ' solid ' + (cur ? (dark() ? '#8FB3A4' : '#D40000') : C.woodLight) + '" onclick="jumpToQuiz(' + item.pos + ')">' + (item.pos + 1) + '</button>';
  });
  h += '</div></div></div></div>';
  return h;
}

// ================= 模拟考试 =================
function examSetupView() {
  let h = '<div style="padding:8px 18px 16px"><div class="bold" style="font-size:18px;margin-bottom:12px">模拟考试设置</div>';
  h += '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><span class="bold" style="font-size:13px;color:var(--wood)">考试范围</span><span class="bold small grow right" style="color:' + C.accent + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(examScopeSummary()) + '</span></div>';
  h += '<div class="chip-line">';
  h += '<span class="chip' + (S.examScopeIdxs.length === 0 ? ' on' : '') + '" onclick="setExamScopeAll()">全卷</span>';
  CHAPTERS.forEach((ch, idx) => {
    const sel = S.examScopeIdxs.includes(idx);
    const title = ch.title.length > 10 ? ch.title.slice(0, 10) + '…' : ch.title;
    h += '<span class="chip' + (sel ? ' on' : '') + '" onclick="toggleExamScope(' + idx + ')">' + (sel ? '✓ ' : '') + esc(title) + '</span>';
  });
  h += '</div><div class="small" style="color:var(--sub);margin:6px 0 10px">可多选章节；再点已选章节可取消，未选任何章节时按全卷随机。</div>';
  h += '<div class="bold" style="font-size:13px;color:var(--wood);margin-bottom:6px">题型筛选</div><div class="chip-line">';
  ['全部', 'A', 'B', 'D', 'X', '判断'].forEach((kind, ki) => { const sel = kind === '全部' ? S.examTypes.length === 0 : S.examTypes.includes(kind); h += '<span class="chip' + (sel ? ' on' : '') + '" onclick="toggleExamType(' + ki + ')">' + esc(quizTypeTextOf(kind)) + '</span>'; });
  h += '</div><div class="small" style="color:var(--sub);margin:6px 0 10px">可多选题型；未选具体题型时等于全部题型，再点已选题型可取消。</div>';
  h += '<div class="bold" style="font-size:13px;color:var(--wood);margin-bottom:6px">题目来源</div><div class="chip-line">';
  ['全部', '未做', '错题', '收藏'].forEach((src, si) => { const sel = S.examSource === src; h += '<span class="chip' + (sel ? ' on' : '') + '" onclick="setExamSource(' + si + ')">' + src + '</span>'; });
  h += '</div><div class="small" style="color:var(--sub);margin:6px 0 10px">来源与章节、题型同时满足。</div>';
  if (S.examSetupTip) h += '<div class="bold" style="font-size:13px;color:' + (dark() ? C.accentLight : C.wrongText) + ';margin-bottom:10px">' + esc(S.examSetupTip) + '</div>';
  h += '<div style="display:flex;gap:10px;margin-bottom:12px"><div class="grow"><div class="small bold" style="color:var(--wood);margin-bottom:4px">题目数</div><input class="inp" id="in-examCount" data-input="examCount" inputmode="numeric" value="' + esc(S.examCount) + '" placeholder="30" oninput="inputField(\'examCount\', this.value)"></div><div class="grow"><div class="small bold" style="color:var(--wood);margin-bottom:4px">限时（分钟）</div><input class="inp" id="in-examTimeMin" data-input="examTimeMin" inputmode="numeric" value="' + esc(S.examTimeMin) + '" placeholder="30" oninput="inputField(\'examTimeMin\', this.value)"></div></div>';
  h += '<button class="btn btn-green btn-block" style="height:48px;margin-bottom:10px;font-size:15px" onclick="startExamAction()">开始考试</button>';
  h += '<button class="btn btn-card btn-block" style="height:42px" onclick="examBackToPractice()">返回练习</button>';
  h += '</div>';
  return h;
}
function examRunView() {
  const q = examCurQ();
  const left = Math.max(S.examLeft, 0); const mm = Math.floor(left / 60), ss = left % 60;
  const dangerText = dark() ? '#F3F5F4' : '#D40000';
  let h = '<div style="padding:8px 0 10px">';
  h += '<div style="display:flex;justify-content:space-between;align-items:center;padding:0 18px;margin-bottom:12px"><span class="pill" style="background:' + C.danger + '">模拟考试 ' + (S.examPos + 1) + ' / ' + S.examChL.length + '</span><span class="bold" style="font-size:14px;color:' + dangerText + '">剩余 <span id="exam-timer">' + pad2(mm) + ':' + pad2(ss) + '</span></span></div>';
  h += '<div style="padding:0 18px">';
  if (q) {
    const multi = examIsMulti();
    h += '<div class="small bold" style="color:var(--wood);margin-bottom:8px">' + esc(q.type + (multi ? '（多选）' : '')) + '</div>';
    h += '<div class="bold" style="font-size:17px;line-height:1.55;margin-bottom:12px;word-break:break-word">' + esc(q.stem) + '</div>';
    q.options.forEach((opt, oi) => {
      const letter = quizOptionLetter(q, oi, opt), sel = S.examPicked.includes(letter);
      h += '<button class="opt" style="background:' + (sel ? C.picked : C.card) + ';align-items:center;border:1px solid var(--wood-light)" onclick="examPick(' + oi + ')"><span class="letter" style="color:var(--wood)">' + (oi < 26 ? String.fromCharCode(65 + oi) + '.' : '') + '</span><span class="otext" style="font-size:15px">' + esc(opt) + '</span></button>';
    });
  }
  h += '</div>';
  h += '<div style="display:flex;gap:12px;padding:0 18px;margin-top:8px"><button class="btn btn-block grow" style="height:42px;background:' + C.darkGreen + ';color:#fff;border:2px solid ' + C.gold + ';border-radius:10px" onclick="examOpenCard()">答题卡</button>';
  const marked = S.examMarked.includes(S.examPos);
  h += '<button class="btn btn-block grow" style="height:42px;background:' + (marked ? C.danger : C.card) + ';color:' + (marked ? '#fff' : C.text) + ';border:1px solid var(--wood-light);border-radius:10px" onclick="examToggleMark()">' + (marked ? '取消标记' : '标记本题') + '</button></div>';
  h += '<div style="display:flex;gap:12px;padding:12px 18px 0"><button class="btn btn-card grow" style="height:44px" onclick="examPrev()">上一题</button><button class="btn btn-green grow" style="height:44px" onclick="examNext()">下一题</button></div>';
  h += '<div style="padding:12px 18px 14px"><button class="btn btn-block" style="height:48px;background:' + C.danger + ';color:#fff;border-radius:12px;font-size:15px" onclick="examRequestFinish()">交卷</button></div>';
  h += '</div>';
  return h;
}
function examResultView() {
  const sc = examScore();
  let h = '<div style="padding:8px 18px 16px">';
  h += '<div class="bold" style="font-size:18px;margin-bottom:12px">考试结果</div>';
  h += '<div class="bold" style="font-size:16px;color:' + C.accent + ';margin-bottom:12px">得分 ' + sc.right + ' / ' + sc.total + '（' + sc.pct + '%）</div>';
  h += '<div style="font-size:13px;line-height:1.6;margin-bottom:10px">各章节：' + esc(examChapterStats()) + '</div>';
  h += '<div style="font-size:13px;line-height:1.6;margin-bottom:10px">各题型：' + esc(examTypeStats()) + '</div>';
  h += '<div style="font-size:13px;line-height:1.6;margin-bottom:10px">已答 ' + examAnsweredCount() + ' 题 · 未答 ' + (S.examChL.length - examAnsweredCount()) + ' 题</div>';
  h += '<div class="small" style="color:var(--sub);margin-bottom:12px">错题已自动进入错题本，相关中药卡已标记重点。</div>';
  h += '<button class="btn btn-block" style="height:44px;background:' + C.danger + ';color:#fff;border-radius:10px;margin-bottom:10px" onclick="examRetryWrong()">只练本次错题</button>';
  h += '<button class="btn btn-card btn-block" style="height:44px" onclick="examBackFromResult()">返回练习</button>';
  h += '</div>';
  return h;
}
function examCardOverlayHtml() {
  if (!S.showExamCard) return '';
  const ans = examAnsweredCount();
  let h = '<div class="scrim"><div class="modal" style="max-width:430px;height:72vh;display:flex;flex-direction:column">';
  h += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><div><div class="bold" style="font-size:18px">考试答题卡</div><div class="small" style="color:var(--sub)">共 ' + S.examChL.length + ' 题 · 已答 ' + ans + ' · 未答 ' + (S.examChL.length - ans) + '</div></div><button class="btn btn-dark btn-sm" onclick="examCloseCard()">关闭</button></div>';
  h += '<div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:10px;font-size:11px;color:var(--sub)"><span style="display:flex;gap:4px;align-items:center"><i class="speak-dot" style="background:' + C.card + ';border:1px solid var(--wood-light)"></i>未答</span><span style="display:flex;gap:4px;align-items:center"><i class="speak-dot" style="background:' + C.green + '"></i>已答</span><span style="display:flex;gap:4px;align-items:center"><i class="speak-dot" style="background:' + C.darkGreen + '"></i>当前题</span><span style="display:flex;gap:4px;align-items:center"><i class="speak-dot" style="background:' + C.danger + '"></i>★标记</span></div>';
  h += '<div style="flex:1;overflow-y:auto"><div class="jump-grid">';
  S.examChL.forEach((c, pos) => {
    const cur = pos === S.examPos, marked = S.examMarked.includes(pos), answered = examAnswered(pos);
    const bg = cur ? C.darkGreen : (marked ? C.danger : (answered ? C.green : C.card));
    const fg = (cur || answered) ? '#fff' : C.text;
    h += '<button class="jump-cell" style="background:' + bg + ';color:' + fg + ';border:' + (cur ? '2px' : '1.5px') + ' solid ' + (cur ? (dark() ? '#8FB3A4' : '#D40000') : C.woodLight) + '" onclick="examJump(' + pos + ')">' + (marked ? '★' : '') + (pos + 1) + '</button>';
  });
  h += '</div></div></div></div>';
  return h;
}
function examConfirmOverlayHtml() {
  if (!S.showExamConfirm) return '';
  let h = '<div class="scrim"><div class="modal" style="max-width:360px;padding:20px">';
  h += '<div class="bold" style="font-size:18px;margin-bottom:12px">交卷提醒</div>';
  h += '<div class="bold" style="font-size:15px;color:' + (dark() ? C.accentLight : C.wrongText) + ';margin-bottom:16px">还有 ' + (S.examChL.length - examAnsweredCount()) + ' 题未答，确认交卷？</div>';
  h += '<div style="display:flex;gap:12px"><button class="btn btn-card grow" style="height:44px" onclick="examConfirmCancel()">继续答题</button><button class="btn grow" style="height:44px;background:' + C.danger + ';color:#fff;border-radius:10px" onclick="examConfirmOk()">确认交卷</button></div>';
  h += '</div></div>';
  return h;
}
