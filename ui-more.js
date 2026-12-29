/* 奶中医 Web/PWA — ui-more.js：复习 / 药典 / 我的 及浮层 */
'use strict';

// ================= 复习 =================
function reviewView() {
  const due = dueCardsFor();
  let h = '<div class="top-pad" style="padding:14px 18px 0"><h1 class="h1">温故知新</h1><div class="sub">' + esc(reviewSubtitle(due.length)) + '</div></div>';
  h += '<div style="margin:12px 18px 0"><div class="seg">' + ['闪卡复习', '随机抽背'].map((m, i) => '<button class="' + (S.reviewMode === i ? 'on' : '') + '" onclick="setReviewMode(' + i + ')">' + m + '</button>').join('') + '</div></div>';
  if (S.reviewMode === 0) h += reviewFlashView(due);
  else h += reviewQuizView();
  return h;
}
function reviewSubtitle(dueCount) {
  if (S.reviewMode === 0) return S.dueDeck === '今日所学' ? ('今日所学 ' + dueCount + ' 张') : ('今日待复习 ' + dueCount + ' 张');
  if (S.quizRunning) return S.quizPos < S.quizCards.length ? ('随机抽背进行中 · 第 ' + (S.quizPos + 1) + '/' + S.quizCards.length + ' 张') : '随机抽背已完成';
  return '按所选范围随机抽背';
}
function reviewFlashView(due) {
  let h = '<div style="padding:12px 18px 16px">';
  h += '<button class="pwc-row" style="margin-bottom:12px;padding:10px 14px;align-items:center" onclick="openReviewDeckSheet()"><span class="grow"><span class="tiny bold" style="color:var(--wood)">牌组' + (S.reviewOnlyKey ? ' <span class="pill pill-mini" style="background:' + C.darkGreen + '">仅重点</span>' : '') + '</span><span class="bold" style="display:block;font-size:15px;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(S.dueDeck) + '</span></span><span class="bold" style="font-size:13px;color:' + C.accent + '">切换 ›</span></button>';
  if (due.length) {
    const idx = ((S.duePos % due.length) + due.length) % due.length;
    const c = due[idx];
    h += '<div class="card flashcard" onclick="flipCard()">';
    h += '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">';
    if (c.isKey) h += '<span class="pill pill-mini" style="background:' + C.darkGreen + '">重点</span>';
    h += '<span class="pill pill-mini" style="background:' + C.cardDark + ';color:' + C.text + '">' + esc(c.deck + ' · ' + c.tag) + '</span></div><span class="small bold" style="color:var(--sub)">Lv.' + c.level + '</span></div>';
    h += '<div style="height:1px;background:var(--divider);margin:12px 0"></div>';
    h += '<div class="fc-scroll">';
    if (!S.flipped) {
      h += '<div class="qa-q" style="font-size:' + fs(20) + 'px;line-height:' + fs(31) + 'px;color:var(--text);white-space:pre-wrap">' + esc(c.question) + '</div>';
    } else {
      h += '<div class="qa-a" style="font-size:' + fs(15) + 'px;line-height:' + fs(25) + 'px;color:var(--text);white-space:pre-wrap">' + esc(c.answer) + '</div>';
      if (c.needling) h += '<div class="amber" style="font-size:' + fs(13) + 'px;line-height:' + fs(21) + 'px;margin-top:12px;white-space:pre-wrap">' + esc(c.needling) + '</div>';
    }
    h += '</div>';
    h += '<div class="small" style="color:var(--sub);margin-top:8px">' + (S.flipped ? '点击下方记录掌握程度' : '轻触卡片翻转查看') + '</div>';
    h += '</div>';
    if (!S.flipped) {
      h += '<button class="btn btn-green btn-block" style="height:48px;margin-top:14px;font-size:16px" onclick="event.stopPropagation();flipCard(true)">查看答案</button>';
    } else {
      const b1bg = dark() ? '#16181A' : '#C8523B', b1bd = dark() ? '#3F6458' : '#8C3222', b1sub = dark() ? '#F3F5F4' : '#F5DDD7';
      const b2bg = dark() ? '#26423A' : '#E09F3E', b2bd = dark() ? '#8FB3A4' : '#A36B1C', b2sub = dark() ? '#B6CCC2' : '#FFF3D6';
      const b3bg = C.green, b3bd = dark() ? '#3F6458' : '#3B6627', b3sub = dark() ? '#B6CCC2' : '#E4F2DC';
      const gradeBtn = (title, sub, bg, bd, subCol, res) => '<button class="btn" style="flex:1;height:52px;border-radius:10px;border:2px solid ' + bd + ';background:' + bg + ';flex-direction:column;padding:0;gap:1px" onclick="gradeCardAction(' + res + ')"><span style="font-size:15px;font-weight:800;color:#fff">' + title + '</span><span style="font-size:11px;font-weight:400;color:' + subCol + '">' + sub + '</span></button>';
      h += '<div style="display:flex;gap:10px;margin-top:14px">';
      h += gradeBtn('忘记', '1分钟后', b1bg, b1bd, b1sub, 0);
      h += gradeBtn('模糊', '稍后巩固', b2bg, b2bd, b2sub, 1);
      h += gradeBtn('认识', fmtDays(EBB_DAYS[Math.min(c.level + 1, 7)]) + '天后', b3bg, b3bd, b3sub, 2);
      h += '</div>';
    }
  } else {
    h += '<div class="center" style="padding:60px 0 20px"><div class="bold" style="font-size:19px;color:var(--wood);margin-bottom:14px">' + (S.dueDeck === '今日所学' ? '今天还没有学过卡片' : '今日复习已全部完成') + '</div><div style="display:flex;gap:10px;justify-content:center"><button class="btn btn-wood" style="padding:10px 16px" onclick="reviewRefresh()">刷新队列</button><button class="btn btn-green" style="padding:10px 16px;border-radius:10px" onclick="reviewRefresh()">再来一轮</button></div></div>';
  }
  h += '</div>';
  return h;
}
function reviewQuizView() {
  let h = '<div style="padding:12px 18px 20px">';
  if (!S.quizRunning) {
    h += '<div class="card" style="padding:16px;margin-bottom:14px">';
    h += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><span class="bold" style="font-size:14px">抽背准备</span><span class="bold small" style="color:' + C.accent + '">题池 ' + quizPoolCards().length + ' 张</span></div>';
    h += '<button class="pwc-row" style="background:var(--card-dark);align-items:center" onclick="openQuizScopeSheet()"><span class="grow"><span class="bold" style="font-size:14px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(quizRangeSummary()) + '</span><span class="tiny" style="color:var(--sub)">' + S.selDecks.length + '/' + selectableDecks().length + ' 个牌组 · ' + (S.quizCountN === '全部' ? '抽全部' : '抽 ' + esc(S.quizCountN) + ' 张') + ' · ' + (S.quizOnlyKey ? '仅重点' : '不限重点') + '</span></span><span class="bold" style="font-size:13px;color:' + C.accent + '">修改范围 ›</span></button>';
    h += '<div style="display:flex;gap:8px;margin-top:12px">';
    ['5', '10', '20', '全部'].forEach(n => { const sel = S.quizCountN === n; h += '<button class="btn grow" style="height:38px;border-radius:10px;font-size:13px;background:' + (sel ? C.green : C.card) + ';color:' + (sel ? '#fff' : C.text) + ';border:1px solid var(--wood-light)" onclick="setQuizCountNAction(\'' + n + '\')">' + n + '</button>'; });
    h += '</div>';
    h += '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px"><span style="font-size:13px">仅抽背重点穴位</span><button class="btn btn-sm" style="border-radius:8px;font-size:12px;background:' + (S.quizOnlyKey ? C.darkGreen : C.cardDark) + ';color:' + (S.quizOnlyKey ? '#fff' : C.text) + ';border:1px solid var(--wood-light)" onclick="toggleQuizOnlyKeyAction()">' + (S.quizOnlyKey ? '已开启' : '未开启') + '</button></div>';
    h += '</div>';
    if (S.quizTip) h += '<div style="font-size:13px;color:' + C.wrongText + ';margin-bottom:10px">' + esc(S.quizTip) + '</div>';
    h += '<button class="btn btn-green btn-block" style="height:48px;font-size:16px" onclick="startRandomQuizAction()">开始随机抽背</button>';
  } else if (S.quizPos < S.quizCards.length) {
    const c = S.quizCards[S.quizPos];
    h += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><span class="bold" style="font-size:14px;color:var(--wood)">进度 ' + (S.quizPos + 1) + ' / ' + S.quizCards.length + '</span><button class="btn btn-xs" style="background:' + C.cardDark + ';color:var(--sub);border:1px solid var(--wood-light);padding:5px 12px" onclick="quizEndAction()">结束</button></div>';
    h += '<div class="card flashcard" style="height:320px" onclick="quizFlipCard()">';
    h += '<div class="fc-scroll"><div style="font-size:' + fs(S.quizFlip ? 15 : 20) + 'px;line-height:' + fs(27) + 'px;color:var(--text);white-space:pre-wrap;font-weight:' + (S.quizFlip ? '400' : '500') + '">' + esc(S.quizFlip ? c.answer : c.question) + '</div>';
    if (S.quizFlip && c.needling) h += '<div class="amber" style="font-size:' + fs(13) + 'px;margin-top:12px;white-space:pre-wrap">' + esc(c.needling) + '</div>';
    h += '</div></div>';
    h += '<div style="display:flex;gap:12px;margin-top:14px">';
    h += '<button class="btn grow" style="height:46px;background:' + (S.quizFlip ? C.card : C.green) + ';color:' + (S.quizFlip ? C.text : '#fff') + ';border:1px solid var(--wood-light);border-radius:10px;font-size:14px" onclick="quizFlipCard()">' + (S.quizFlip ? '看题' : '看答案') + '</button>';
    h += '<button class="btn grow" style="height:46px;background:' + (S.quizFlip ? C.green : C.card) + ';color:' + (S.quizFlip ? '#fff' : C.text) + ';border:1px solid var(--wood-light);border-radius:10px;font-size:14px" onclick="quizNextItem()">' + (S.quizPos + 1 === S.quizCards.length ? '完成' : '下一题') + '</button>';
    h += '</div>';
  } else {
    h += '<div class="center" style="padding:60px 0 20px"><div class="bold" style="font-size:22px;color:var(--wood);margin-bottom:14px">抽背完成</div><button class="btn btn-green" style="padding:10px 16px;border-radius:10px" onclick="quizEndAction()">返回</button></div>';
  }
  h += '</div>';
  return h;
}

// ================= 药典 =================
function herbView() {
  let h = '<div style="padding:14px 18px 12px;display:flex;flex-direction:column;min-height:100%">';
  h += '<h1 class="h1">药典</h1><div class="sub">中药学 · 查询与快快记</div>';
  h += '<div class="seg" style="margin-top:12px">' + ['中药查询', '快快记'].map((m, i) => '<button class="' + ((S.herbViewMode === (i === 0 ? 'herb' : 'quick')) ? 'on' : '') + '" onclick="setHerbMode(' + (i === 0 ? 0 : 1) + ')">' + m + '</button>').join('') + '</div>';
  h += '<div style="margin-top:12px">' + (S.herbViewMode === 'quick' ? quickMemoryView() : herbLookupView()) + '</div>';
  h += '</div>';
  return h;
}
function herbLookupView() {
  let h = '';
  h += '<input class="inp" id="in-herbKw" data-input="herbKw" style="height:44px;font-size:14px" placeholder="搜索药名/功效/症状，如：脾虚泄泻、黄芪、清热…" value="' + escAttr(S.herbKw) + '" oninput="inputField(\'herbKw\', this.value)">';
  const kw = (S.herbKw || '').trim();
  if (kw) {
    const res = herbSearchResults();
    h += '<div class="small bold" style="color:var(--wood);margin:12px 0 8px">检索结果（' + res.length + '）· 在下面区域内上下滑看全部</div>';
    if (!res.length) h += '<div class="panel" style="padding:14px;font-size:13px;color:var(--sub);margin-bottom:8px">没有找到匹配的药，试试换个关键词（如功效：清热、利水、止咳）</div>';
    res.forEach((c, ri) => {
      const tips = quickTipsFor(c.tag);
      h += '<div class="card" style="padding:12px;border-radius:12px;margin-bottom:8px;border-width:1px">';
      h += '<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px"><span class="pill" style="background:' + C.green + ';font-size:14px">' + esc(c.tag) + '</span><span class="tiny" style="color:var(--sub);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(c.deck + (c.isKey ? ' · 重点' : '')) + '</span></div>';
      h += '<div class="bold" style="font-size:' + fs(13) + 'px;margin-bottom:4px">' + esc(c.question) + '</div>';
      h += '<div style="font-size:' + fs(13) + 'px;line-height:1.55;color:var(--sub);word-break:break-word">' + nl2br(c.answer) + '</div>';
      h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">';
      h += '<button class="btn btn-xs" style="background:transparent;color:' + C.wood + ';border:1px solid var(--wood-light);padding:5px 10px;font-size:12px" onclick="toggleSearchPickAt(' + ri + ')">看相似药</button>';
      h += '<button class="btn btn-xs" style="background:transparent;color:' + C.accent + ';padding:5px 10px;font-size:12px" onclick="goReviewDeckByCardAt(' + ri + ')">去复习这张卡 ›</button>';
      if (tips.length) h += '<button class="btn btn-xs" style="background:transparent;color:' + C.wood + ';border:1px solid var(--wood-light);padding:5px 10px;font-size:12px" onclick="toggleSearchQuickAt(' + ri + ')">' + (S.herbQuickPick === c.id ? '收起口诀' : '看口诀') + '</button>';
      h += '</div>';
      h += '<div class="small bold" style="color:var(--wood);margin-top:8px;cursor:pointer" onclick="speakSearchAt(' + ri + ')">点我朗读这味药</div>';
      if (S.herbSearchPick === c.id) h += '<div class="small" style="color:var(--wood);margin-top:6px;line-height:1.5">同类功效推荐：' + esc(similarHerbs(c).map(x => x.tag).join('、')) + '</div>';
      if (S.herbQuickPick === c.id) h += '<div class="panel" style="padding:10px;margin-top:8px;border-width:1px"><div class="small bold" style="color:var(--wood);margin-bottom:4px">快快记 · 口诀 / 联想</div>' + tips.map(t => '<div style="font-size:' + fs(13) + 'px;line-height:' + fs(21) + 'px;color:var(--wood)">' + esc(t) + '</div>').join('') + '</div>';
      h += '</div>';
    });
  } else {
    h += '<div class="small bold" style="color:var(--wood);margin:12px 0 8px">教材章节</div>';
    const decks = herbDeckList(), hc = herbCards();
    h += '<div class="card" style="padding:0;overflow:hidden">';
    decks.forEach((deck, di) => {
      h += '<button class="row" style="padding:11px 14px" onclick="goReviewDeck(' + di + ')"><span class="grow"><span class="bold" style="font-size:15px;display:block">' + esc(deck) + '</span><span class="small" style="color:var(--sub)">' + hc.filter(c => c.deck === deck).length + ' 张卡片</span></span><span class="bold" style="font-size:13px;color:' + C.accent + '">去复习 ›</span></button>';
      if (di !== decks.length - 1) h += '<div class="divider" style="margin:0 14px"></div>';
    });
    h += '</div>';
    h += '<div class="tiny" style="color:var(--sub);line-height:1.5;margin:14px 0 0">新世纪第5版 · 总论与各论常用药已内置，复习页可按「中药总论 / 解表药」等分类筛选，挖空与易混对比页也包含中药题。</div>';
  }
  return h;
}
function ttsBarHtml() {
  let h = '';
  if (HU.playing && HU.queue.length) {
    h += '<div class="card" style="padding:12px;border-color:' + C.green + ';margin:12px 0">';
    h += '<div class="small bold" style="margin-bottom:6px;line-height:1.4">正在播放 第 ' + (HU.qIdx + 1) + ' / ' + HU.queue.length + ' 组' + (HU.label ? ' · ' + esc(HU.label) : '') + '</div>';
    h += '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-dark btn-xs" style="border:1px solid var(--wood-light)" onclick="ttsPrev()">⏮ 上一组</button><button class="btn btn-xs" style="background:' + C.danger + ';color:#fff" onclick="ttsStop()">⏹ 停止</button><button class="btn btn-dark btn-xs" style="border:1px solid var(--wood-light)" onclick="ttsNext()">⏭ 下一组</button><button class="btn btn-dark btn-xs" style="border:1px solid var(--wood-light)" onclick="ttsSpeed()">语速：' + HU.speedLabel() + '</button></div>';
    h += '</div>';
  }
  if (HU.doneTip) h += '<div class="panel" style="padding:7px 10px;margin:8px 0;font-size:12px;font-weight:800;color:var(--wood);cursor:pointer" onclick="ttsDismissTip()">' + esc(HU.doneTip) + '</div>';
  return h;
}
function quickGroupCardHtml(ci, gi, g, chapterTitle, showChapter, hideTips) {
  const mastered = isQuickMastered(ci, gi);
  let h = '<div class="quick-card">';
  if (showChapter) h += '<div class="small bold" style="color:var(--wood);margin-bottom:8px">' + esc(chapterTitle) + '</div>';
  h += '<div style="display:flex;gap:8px;align-items:flex-start;margin-bottom:8px"><span class="pill" style="background:' + C.gold + '">' + esc(g.label) + '</span>' + (g.section ? '<span class="small" style="color:var(--sub);line-height:1.4;flex:1">' + esc(g.section) + '</span>' : '') + '</div>';
  h += '<div style="display:flex;gap:8px;margin-bottom:8px"><button class="btn btn-xs" style="background:transparent;color:' + C.wood + ';border:1px solid var(--wood-light);padding:5px 10px" onclick="quickSpeakGroup(' + ci + ',' + gi + ')">🔊 朗读</button>';
  h += '<button class="btn btn-xs" style="background:' + (mastered ? C.green : 'transparent') + ';color:' + (mastered ? '#fff' : C.text) + ';border:1px solid ' + (mastered ? C.green : C.woodLight) + ';padding:5px 10px" onclick="quickToggleMastered(' + ci + ',' + gi + ')">' + (mastered ? '✓ 已掌握' : '标记掌握') + '</button></div>';
  g.paragraphs.forEach(p => {
    if (p.kind === 'tip') { if (!hideTips || S.quickPickShow) h += '<div class="quick-tip" style="margin-bottom:6px">' + esc(p.text) + '</div>'; }
    else h += '<div class="quick-herb" style="font-weight:' + (p.kind === 'herb' ? '500' : '400') + '">' + esc(p.text) + '</div>';
  });
  if (hideTips && !S.quickPickShow && quickGroupHasTips(g)) h += '<button class="btn btn-block" style="margin-top:8px;padding:10px;border-radius:8px;background:var(--card-dark);color:var(--wood);border:1px solid var(--wood-light);font-size:' + fs(13) + 'px;font-weight:800" onclick="quickReveal()">先在心里回想，再点这里显示口诀 / 联想</button>';
  h += '</div>';
  return h;
}
function quickMemoryView() {
  let h = '';
  h += '<input class="inp" id="in-quickKw" data-input="quickKw" style="height:44px;font-size:14px" placeholder="搜索药名、功效或口诀，如：麻黄、发汗、疏肝…" value="' + escAttr(S.quickKw) + '" oninput="inputField(\'quickKw\', this.value)">';
  h += ttsBarHtml();
  if (!QUICK.length) {
    h += '<div class="panel center" style="padding:16px;margin-top:12px;font-size:14px;color:var(--sub)">口诀数据加载失败，请刷新页面重试</div>';
  } else if (S.quickPickCi >= 0 && S.quickPickGi >= 0 && S.quickPickCi < QUICK.length && S.quickPickGi < QUICK[S.quickPickCi].groups.length) {
    const ci = S.quickPickCi, gi = S.quickPickGi, ch = QUICK[ci], g = ch.groups[gi];
    h += '<div style="display:flex;align-items:center;gap:8px;margin:12px 0 10px"><div class="grow"><div class="bold" style="font-size:16px">随机抽背</div><div class="tiny" style="color:var(--sub)">未掌握优先 · 先回忆，再点开核对</div></div><button class="btn btn-green btn-xs" style="padding:6px 10px" onclick="quickRandom()">换一组</button><button class="btn btn-card btn-xs" style="padding:6px 10px" onclick="quickExitPick()">退出</button></div>';
    h += '<div id="quick-card-wrap">' + quickGroupCardHtml(ci, gi, g, ch.title, true, true) + '</div>';
    h += '<div class="small" style="color:var(--sub);line-height:1.5">已掌握 ' + quickMasteredCount(ci) + ' / ' + ch.groups.length + ' 组 · 标记掌握后，抽背会优先换到其他组</div>';
  } else if ((S.quickKw || '').trim()) {
    const qk = S.quickKw.trim(), terms = qk.split(/\s+/).filter(Boolean), res = [];
    QUICK.forEach((ch, ci) => ch.groups.forEach((g, gi) => { const hay = g.label + ' ' + g.section + ' ' + g.paragraphs.map(p => p.text).join(' '); if (terms.every(t => hay.includes(t))) res.push([ci, gi, g]); }));
    h += '<div class="small bold" style="color:var(--wood);margin:12px 0 8px">找到 ' + res.length + ' 组</div>';
    if (!res.length) h += '<div class="panel" style="padding:12px;font-size:13px;color:var(--sub)">没有找到匹配的记忆组，试试换个关键词（药名、功效或口诀都行）</div>';
    else res.forEach(([ci, gi, g]) => { h += quickGroupCardHtml(ci, gi, g, QUICK[ci].title, true, false); });
  } else if (S.quickChapterIdx < 0) {
    h += '<div style="display:flex;align-items:center;gap:8px;margin:12px 0 8px"><span class="small bold grow" style="color:var(--wood)">共 ' + QUICK.length + ' 章 · ' + quickTotalGroups() + ' 组口诀</span><button class="btn btn-xs" style="background:transparent;color:' + C.text + ';border:1px solid var(--wood-light);padding:6px 10px" onclick="quickListenUnmastered()">听未掌握</button><button class="btn btn-green btn-xs" style="padding:6px 10px" onclick="quickRandom()">随机抽一组</button></div>';
    h += '<div class="tiny" style="color:var(--sub);margin-bottom:8px">按章节浏览、搜索，或随机抽一组先回忆再核对口诀。</div>';
    h += '<div class="card" style="padding:0;overflow:hidden">';
    QUICK.forEach((ch, ci) => {
      h += '<button class="row" style="padding:11px 14px;align-items:center" onclick="pickQuickChapter(' + ci + ')"><span class="grow"><span class="bold" style="font-size:15px;display:block">' + esc(ch.title) + '</span>' + (ch.intro ? '<span class="small" style="color:var(--sub);line-height:1.4;display:block;margin-top:2px">' + esc(ch.intro) + '</span>' : '') + '<span class="tiny" style="color:var(--wood);display:block;margin-top:3px">' + ch.groups.length + ' 组口诀 · 已掌握 ' + quickMasteredCount(ci) + '/' + ch.groups.length + '</span></span><span style="font-size:24px;color:var(--wood-light)">›</span></button>';
      if (ci !== QUICK.length - 1) h += '<div class="divider" style="margin:0 14px"></div>';
    });
    h += '</div>';
  } else {
    const ci = S.quickChapterIdx, ch = QUICK[ci];
    if (ch) {
      h += '<div style="display:flex;align-items:center;gap:10px;margin:12px 0 8px"><button class="btn btn-card btn-xs" style="padding:6px 10px;font-size:12px" onclick="quickChapterBack()">← 全部章节</button><span class="bold grow" style="font-size:' + fs(17) + 'px">' + esc(ch.title) + '</span></div>';
      if (ch.intro) h += '<div class="small" style="color:var(--sub);margin-bottom:8px">' + esc(ch.intro) + '</div>';
      h += '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px"><span class="small bold grow" style="color:var(--wood)">已掌握 ' + quickMasteredCount(ci) + ' / ' + ch.groups.length + ' 组</span><button class="btn btn-xs" style="background:transparent;color:' + C.wood + ';border:1px solid ' + C.gold + ';padding:6px 10px" onclick="quickListenChapter()">听本章</button><button class="btn btn-green btn-xs" style="padding:6px 10px" onclick="quickRandom()">随机抽一组</button></div>';
      ch.groups.forEach((g, gi) => { h += quickGroupCardHtml(ci, gi, g, ch.title, false, false); });
    }
  }
  h += '<div class="tiny" style="color:var(--sub);line-height:1.5;margin:12px 0 0">内容来自《中药功效“快快”记忆法简略版》，仅作记忆辅助，功效以教材为准。</div>';
  return h;
}

// ================= 我的 =================
function mineView() {
  if (S.mineSub === 1) return mineManageView();
  if (S.mineSub === 2) return mineCloudView();
  if (S.mineSub === 3) return mineReportView();
  if (S.mineSub === 4) return mineImportView();
  return mineHomeView();
}
function mineHeaderHtml(title, rightHtml, topPad) {
  return '<div style="display:flex;align-items:center;gap:8px;' + (topPad === false ? '' : 'padding-top:4px;') + 'margin-bottom:12px"><button class="btn btn-card" style="padding:6px 11px;font-size:14px;border-radius:8px" onclick="setMineSub(0)">← 返回</button><div class="grow center bold" style="font-size:18px">' + esc(title) + '</div>' + (rightHtml || '<span style="width:56px"></span>') + '</div>';
}
function mineHomeView() {
  let h = '<div style="padding:14px 18px 20px">';
  h += '<div class="h1" style="margin-bottom:16px">个人日志</div>';
  // 头像卡
  h += '<div class="card" style="padding:18px;display:flex;gap:14px;align-items:center;margin-bottom:16px">';
  h += avatarHtml(64, 16, 28);
  h += '<div class="grow"><div class="bold" style="font-size:20px">' + esc(S.nickname) + '</div><div class="small" style="color:var(--sub);margin-top:4px">点击头像上传照片 / 印章 / 改昵称</div></div></div>';
  // 三格统计
  h += '<div class="card stat3" style="margin-bottom:16px"><div class="cell"><div class="num" style="color:' + C.accent + '">' + S.todayReviews + '</div><div class="lbl">今日复习</div></div><div class="sep"></div><div class="cell"><div class="num" style="color:' + C.accent + '">' + S.streakDays + '</div><div class="lbl">连续天数</div></div><div class="sep"></div><div class="cell"><div class="num" style="color:' + (dark() ? C.text : C.wood) + '">' + S.totalReviews + '</div><div class="lbl">累计次数</div></div></div>';
  // 分组 1
  h += '<div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px">';
  h += '<div class="group-head"><span class="dot" style="background:' + C.green + '"></span>学习与数据</div>';
  h += '<div class="card" style="padding:0;overflow:hidden">';
  h += mineRowHtml('学习报告', '正确率 ' + pctText() + '% · 薄弱章节 ' + weakList().length + ' 个 · 今日已刷 ' + reportToday() + ' 题', '›', 'setMineSub(3)');
  h += '<div class="divider"></div>';
  h += mineRowHtml('卡库管理', '搜索、编辑、删除（共 ' + CARDS.length + ' 张）', '›', 'setMineSub(1)');
  h += '<div class="divider"></div>';
  h += mineRowHtml('批量导入', '支持“问题|答案|特殊刺法”快速导入', '›', 'setMineSub(4)');
  h += '<div class="divider"></div>';
  h += mineRowHtml('云端同步', S.cloudLoggedIn ? ('账号：' + S.cloudAccount + ' · 已登录，点上传/下载同步记录') : '登录账号后备份学习记录，删App重装也能找回', '›', 'setMineSub(2)');
  h += '</div></div>';
  // 分组 2
  h += '<div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px">';
  h += '<div class="group-head"><span class="dot" style="background:' + C.darkGreen + '"></span>外观与阅读</div>';
  h += '<div class="card" style="padding:0;overflow:hidden">';
  h += '<button class="row" onclick="toggleDark()"><span class="grow"><span class="row-title" style="display:block">护眼模式</span><span class="row-sub" style="display:block">' + (S.darkMode ? '黑色液态玻璃 · 已开启' : '黑色液态玻璃，点击开启') + '</span></span><span class="pill pill-round" style="background:' + (S.darkMode ? '#3F6458' : SV.GREEN) + ';color:' + (S.darkMode ? '#fff' : C.sub) + '">' + (S.darkMode ? '已开' : '关闭') + '</span></button>';
  h += '<div class="divider"></div>';
  h += '<button class="row" onclick="toggleLarge()"><span class="grow"><span class="row-title" style="display:block">大字模式</span><span class="row-sub" style="display:block">' + (S.largeFont ? '题干、解析、口诀与闪卡正文已放大' : '放大刷题题干、解析、口诀与闪卡正文') + '</span></span><span class="pill pill-round" style="background:' + (S.largeFont ? C.green : C.cardDark) + ';color:' + (S.largeFont ? '#fff' : C.sub) + '">' + (S.largeFont ? '已开' : '关闭') + '</span></button>';
  h += '<div class="divider"></div>';
  h += '<button class="row" onclick="openEyeBg()"><span class="grow"><span class="row-title" style="display:block">护眼背景</span><span class="row-sub" style="display:block">' + (eyeBgHasCustom() ? '已使用本地图片 · 仅护眼模式显示' : (dark() ? '默认黑色液态玻璃' : '默认黑色液态玻璃（仅护眼模式生效）')) + '</span></span><span class="pill pill-round" style="background:' + C.green + ';color:#fff">' + (eyeBgHasCustom() ? '更换' : '选择') + '</span></button>';
  h += '<div class="divider"></div>';
  h += '<button class="row" onclick="openEyeDisplay()"><span class="grow"><span class="row-title" style="display:block">护眼显示</span><span class="row-sub" style="display:block">亮度 ' + S.eyeBgBrightness + '% · 模块 ' + S.eyeGlassOpacity + '%（仅护眼）</span></span><span class="pill pill-round" style="background:' + C.green + ';color:#fff">调节</span></button>';
  h += '</div></div>';
  // 分组 3
  h += '<div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px">';
  h += '<div class="group-head"><span class="dot" style="background:' + C.darkGreen + '"></span>提醒</div>';
  h += '<div class="card" style="padding:0;overflow:hidden">';
  h += '<button class="row" onclick="toggleRemind()"><span class="grow"><span class="row-title" style="display:block">每日提醒</span><span class="row-sub" style="display:block">' + (S.remindOn ? ('每天 ' + pad2(S.remindHour) + ':' + pad2(S.remindMin) + ' · 奶娃提醒你该复习了') : '开启后每天到点提醒你复习（网页版：打开页面时提醒）') + '</span></span><span class="pill pill-round" style="background:' + (S.remindOn ? C.green : C.cardDark) + ';color:' + (S.remindOn ? '#fff' : C.sub) + '">' + (S.remindOn ? '已开' : '关闭') + '</span></button>';
  h += '<div class="divider"></div>';
  h += '<button class="row" onclick="toggleRemindTime()"><span class="grow"><span class="row-title" style="display:block">提醒时间</span><span class="row-sub" style="display:block">当前 ' + pad2(S.remindHour) + ':' + pad2(S.remindMin) + '，点击展开调整</span></span><span class="pill pill-round" style="background:' + (dark() ? '#3F6458' : C.wood) + ';color:#fff">' + (S.remindTimeOpen ? '收起' : '展开') + '</span></button>';
  if (S.remindTimeOpen) {
    h += '<div style="padding:0 12px 12px"><div class="panel" style="padding:12px;display:flex;flex-direction:column;gap:10px;align-items:center"><input type="time" id="in-remindTime" data-input="remindTime" value="' + pad2(S.remindHour) + ':' + pad2(S.remindMin) + '" onchange="setRemindTime(this.value)" style="font-size:20px;font-weight:700;background:var(--card);color:var(--text);border:1px solid var(--wood-light);border-radius:10px;padding:6px 12px"><button class="btn btn-green btn-block" style="height:44px" onclick="confirmRemindTime()">确定</button></div></div>';
  }
  if (S.remindTip) h += '<div class="small" style="color:var(--sub);padding:0 16px 12px">' + esc(S.remindTip) + '</div>';
  h += '</div></div>';
  // 更新卡片
  h += '<div class="card" style="padding:0;overflow:hidden"><div class="row" style="cursor:default"><span class="grow"><span class="row-title" style="display:block">检查更新</span><span class="row-sub" style="display:block">网页版打开即最新；有新版本时可一键刷新</span></span>' + (S.updHasNew ? '<button class="btn btn-green btn-xs" onclick="applyUpdate()">刷新到新版</button>' : '<button class="btn btn-green btn-xs" onclick="checkUpdateAction()"' + (S.updChecking ? ' disabled' : '') + '>' + (S.updChecking ? '检查中…' : '检查更新') + '</button>') + '</div>';
  if (S.updTip || S.updNotes) h += '<div class="divider"></div><div style="padding:10px 16px 12px"><div class="small" style="color:var(--sub);line-height:1.5">' + esc(S.updTip) + '</div>' + (S.updNotes ? '<div class="small" style="line-height:1.5;margin-top:4px">' + esc(S.updNotes) + '</div>' : '') + '</div>';
  h += '</div>';
  h += '</div>';
  return h;
}
function mineRowHtml(title, subtitle, rightArrow, act) {
  return '<button class="row" onclick="' + act + '"><span class="grow"><span class="row-title" style="display:block">' + esc(title) + '</span><span class="row-sub" style="display:block">' + esc(subtitle) + '</span></span><span style="font-size:24px;color:var(--sub);line-height:1">' + rightArrow + '</span></button>';
}
function avatarHtml(size, radius, textSize) {
  const style = 'width:' + size + 'px;height:' + size + 'px;border-radius:' + radius + 'px;flex-shrink:0;overflow:hidden;border:2px solid var(--wood);box-sizing:border-box;display:flex;align-items:center;justify-content:center;cursor:pointer;background:#' + ((S.avatarBg & 0xFFFFFF).toString(16).padStart(6, '0')) + ';color:#fff;font-size:' + textSize + 'px;font-weight:800';
  if (S.avatarData) return '<div class="avatar" style="' + style + '" onclick="openAvatar()"><img src="' + S.avatarData + '" alt="头像"></div>';
  return '<div class="avatar" style="' + style + '" onclick="openAvatar()">' + esc(S.avatarText) + '</div>';
}

function mineReportView() {
  if (!QUIZ_READY) return quizLoadingHtml();
  const att = Object.keys(S.wrongObj).reduce((a, k) => a + (S.wrongObj[k].attempts || 0), 0);
  const cor = Object.keys(S.wrongObj).reduce((a, k) => a + (S.wrongObj[k].correct || 0), 0);
  const acc = att > 0 ? Math.floor(cor * 100 / att) : 0;
  const weak = weakList(), today = reportToday(), due = dueCountAll();
  let h = '<div style="padding:14px 18px 20px">';
  h += mineHeaderHtml('学习报告', '<button class="btn btn-card" style="padding:6px 11px;font-size:14px;border-radius:8px" onclick="render()">刷新</button>');
  if (S.examDateSaved) {
    h += '<div class="center" style="padding:18px;border-radius:16px;background:' + C.danger + ';border:2px solid #8F3A28;margin-bottom:16px"><div class="bold" style="font-size:24px;color:#fff">' + esc(examCountdown()) + '</div><div style="font-size:13px;margin-top:6px;color:' + (dark() ? '#B6CCC2' : '#E4F2DC') + '">目标考试日期：' + esc(S.examDateSaved) + '</div></div>';
  }
  h += '<div class="card" style="padding:16px;margin-bottom:16px"><div class="bold" style="font-size:17px;margin-bottom:10px">学习总览</div>';
  h += '<div style="font-size:14px;line-height:1.7">累计做题 ' + att + ' 题 · 正确 ' + cor + ' 题 · 正确率 ' + acc + '%</div>';
  h += '<div style="font-size:14px;line-height:1.7">今日刷题 ' + today + ' 题 · 连续学习 ' + S.streakDays + ' 天</div>';
  h += '<div style="font-size:14px;line-height:1.7">待练错题 ' + totalWrong() + ' 题 · 今日待复习闪卡 ' + due + ' 张</div>';
  h += '<div style="font-size:14px;line-height:1.7">快快记已掌握 ' + S.quickMastered.length + ' / 208 组</div></div>';
  h += '<div class="card" style="padding:16px;margin-bottom:16px"><div class="bold" style="font-size:17px;margin-bottom:10px">目标考试日期（YYYY-MM-DD）</div>';
  h += '<div style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><input class="inp" id="in-examDateInput" data-input="examDateInput" style="height:44px;font-size:15px;flex:1" placeholder="如 2027-06-15" value="' + escAttr(S.examDateInput) + '" oninput="inputField(\'examDateInput\', this.value)"><button class="btn btn-green" style="padding:10px 14px;border-radius:10px;font-size:14px;flex-shrink:0" onclick="saveExamDate()">保存</button></div>';
  h += '<div style="display:flex;gap:8px;align-items:center"><button class="btn btn-card" style="padding:7px 12px;border-radius:10px;font-size:13px;color:' + C.wrongText + '" onclick="clearExamDate()">清除日期</button>' + (S.examDateSaved ? '<span class="bold small grow">' + esc(examCountdown()) + '</span>' : '') + '</div>';
  if (S.examDateTip) h += '<div class="small" style="color:var(--sub);margin-top:8px">' + esc(S.examDateTip) + '</div>';
  h += '</div>';
  h += '<div class="card" style="padding:16px;margin-bottom:16px"><div class="bold" style="font-size:17px;margin-bottom:10px">今日任务</div>';
  h += '<div style="font-size:14px;margin-bottom:10px">今日刷题进度：' + today + ' / ' + S.dailyGoal + ' 题</div>';
  h += '<div style="display:flex;gap:6px;margin-bottom:10px">' + [10, 20, 30].map(g => { const sel = S.dailyGoal === g; return '<button class="btn" style="padding:6px 12px;border-radius:12px;font-size:13px;font-weight:' + (sel ? '800' : '500') + ';border:1px solid var(--wood-light);background:' + (sel ? C.green : C.card) + ';color:' + (sel ? '#fff' : C.text) + '" onclick="setDailyGoal(' + g + ')">' + g + ' 题/天</button>'; }).join('') + '</div>';
  h += '<div class="small" style="color:var(--sub);margin-bottom:10px">每日刷题目标当前为 ' + S.dailyGoal + ' 题，可切换 10 / 20 / 30。</div>';
  h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px"><button class="btn btn-green btn-xs" style="padding:8px 12px;border-radius:10px;font-size:13px" onclick="gotoPracticeFromReport()">去刷题</button><button class="btn btn-xs" style="padding:8px 12px;border-radius:10px;font-size:13px;background:' + C.danger + ';color:#fff" onclick="gotoWrongFromReport()">去练错题（' + totalWrong() + '）</button></div>';
  h += '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-wood btn-xs" style="padding:8px 12px;border-radius:10px;font-size:13px" onclick="gotoReviewFromReport()">复习闪卡（' + due + '）</button><button class="btn btn-xs" style="padding:8px 12px;border-radius:10px;font-size:13px;background:' + C.darkGreen + ';color:#fff" onclick="gotoQuickFromReport()">抽一组快快记</button></div></div>';
  // 7 天趋势
  h += '<div class="card" style="padding:16px;margin-bottom:16px"><div class="bold" style="font-size:17px;margin-bottom:8px">近 7 天学习趋势（次）</div>';
  const todayD = new Date(); const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(todayD.getFullYear(), todayD.getMonth(), todayD.getDate() - i); days.push(d); }
  const counts = days.map(d => S.studyDaily[dateKey(d)] || 0); const maxc = Math.max(1, ...counts);
  days.forEach((d, i) => {
    h += '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><span class="tiny" style="color:var(--sub);width:44px">' + monthDay(d) + '</span><span class="bar-bg"><span class="bar-fg" style="display:block;width:' + (counts[i] / maxc * 100) + '%;background:' + C.green + '"></span></span><span class="small bold" style="width:34px;text-align:right">' + counts[i] + '</span></div>';
  });
  h += '<div class="small" style="color:var(--sub);margin-top:8px">从本版本开始记录每日学习趋势，无历史记录时显示 0。</div></div>';
  // 薄弱章节
  h += '<div class="card" style="padding:16px;margin-bottom:16px"><div class="bold" style="font-size:17px;margin-bottom:10px">薄弱章节诊断（前三名）</div>';
  if (!weak.length) h += '<div style="font-size:13px;line-height:1.5;color:var(--sub);margin-bottom:8px">数据不足：暂无做题量达到 10 次以上的章节，完成更多题目后再生成薄弱诊断。</div>';
  weak.slice(0, 3).forEach((ci, idx) => {
    h += '<div class="panel" style="padding:14px;margin-bottom:8px"><div class="bold" style="font-size:15px;margin-bottom:6px">第 ' + (idx + 1) + ' 名 · ' + esc(CHAPTERS[ci].title) + '</div><div style="font-size:13px;margin-bottom:8px">已做 ' + chDone(ci) + ' / ' + CHAPTERS[ci].questions.length + ' 题 · 正确率 ' + chapAcc(ci) + '% · 待练错题 ' + chWrong(ci) + ' 题</div><button class="btn btn-xs" style="padding:8px 14px;border-radius:10px;font-size:13px;background:' + C.danger + ';color:#fff" onclick="specialPractice(' + ci + ')">专项练习</button></div>';
  });
  h += '<div class="small" style="color:var(--sub);margin-top:6px">薄弱章节数（正确率低于 70% 且有足够样本）：' + weak.length + ' 个</div></div>';
  // 全部章节
  h += '<div class="card" style="padding:16px"><div class="bold" style="font-size:17px;margin-bottom:8px">全部章节掌握</div>';
  CHAPTERS.forEach((ch, ci) => {
    const a = chapAttempts(ci);
    h += '<div style="display:flex;align-items:center;gap:8px;padding:10px;border-radius:12px;background:' + C.card + ';border:1px solid var(--wood-light);margin-bottom:8px"><span class="grow"><span class="bold" style="font-size:13px;display:block">' + esc(ch.title + (a < 10 ? '（数据不足）' : '')) + '</span><span class="tiny" style="color:var(--sub)">已做 ' + chDone(ci) + '/' + ch.questions.length + ' · 正确率 ' + (a > 0 ? chapAcc(ci) + '%' : '暂无') + ' · 待练错题 ' + chWrong(ci) + '</span></span><button class="btn btn-green btn-xs" style="padding:6px 10px;flex-shrink:0" onclick="specialPractice(' + ci + ')">专项练习</button></div>';
  });
  h += '</div></div>';
  return h;
}

function mineManageView() {
  const kw = S.manKw || '';
  const decks = ['全部'].concat((() => { const seen = []; CARDS.forEach(c => { if (!seen.includes(c.deck)) seen.push(c.deck); }); return seen; })());
  const filtered = CARDS.filter(c => (S.manDeck === '全部' || c.deck === S.manDeck) && (!kw || c.tag.includes(kw) || c.question.includes(kw) || c.answer.includes(kw) || c.deck.includes(kw))).slice(0, 120);
  let h = '<div style="padding:14px 18px 12px">';
  h += mineHeaderHtml('卡库管理（' + CARDS.length + '张）');
  h += '<input class="inp" id="in-manKw" data-input="manKw" style="height:42px;font-size:14px;margin-bottom:12px" placeholder="搜索穴位名、定位、主治或经脉..." value="' + escAttr(S.manKw) + '" oninput="inputField(\'manKw\', this.value)">';
  h += '<div class="chip-line" style="margin-bottom:12px">' + decks.map((d, di) => '<span class="chip' + (S.manDeck === d ? ' on' : '') + '" onclick="setManDeckIdx(' + di + ')">' + esc(d) + '</span>').join('') + '</div>';
  if (filtered.length) {
    filtered.forEach((c, fi) => {
      h += '<div class="card" style="padding:14px;margin-bottom:10px">';
      h += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><div style="display:flex;align-items:center;gap:6px;min-width:0">' + (c.isKey ? '<span class="pill pill-mini" style="background:' + C.darkGreen + '">重点</span>' : '') + '<span class="tiny bold" style="color:var(--sub);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(c.deck + ' · ' + c.tag) + '</span></div><span class="tiny" style="color:var(--sub);flex-shrink:0">Lv.' + c.level + '</span></div>';
      h += '<div class="bold" style="font-size:15px;margin-bottom:4px;word-break:break-word">' + esc(c.question) + '</div>';
      h += '<div style="font-size:13px;line-height:1.5;color:var(--sub);margin-bottom:8px;word-break:break-word">' + nl2br(c.answer) + '</div>';
      h += '<div style="display:flex;gap:10px"><button class="btn btn-dark grow" style="height:34px;border:1px solid var(--wood-light);border-radius:8px;font-size:13px" onclick="editCardAt(' + fi + ')">编辑</button><button class="btn btn-dark grow" style="height:34px;border:1px solid var(--wood-light);border-radius:8px;font-size:13px;color:var(--sub)" onclick="deleteCardAt(' + fi + ')">删除</button></div>';
      h += '</div>';
    });
  } else {
    h += '<div class="center" style="padding:50px 0"><div class="bold" style="font-size:15px;color:var(--wood);margin-bottom:6px">没有找到匹配的卡片</div><div class="small" style="color:var(--sub)">试试更换关键词或经脉筛选</div></div>';
  }
  h += '</div>';
  return h;
}

function mineCloudView() {
  let h = '<div style="padding:14px 18px 12px">';
  h += mineHeaderHtml('云端同步');
  h += '<div class="panel" style="padding:12px;font-size:12px;line-height:1.6;color:var(--sub);margin-bottom:12px">登录你的账号后，学习记录会存到你专属的云记录里。以后就算删掉App重新安装，只要登录同一账号点「从云端下载」就能找回来。同学之间各用各的账号，互不干扰。</div>';
  if (S.cloudLoggedIn) {
    h += '<div class="bold" style="font-size:15px;margin-bottom:10px">当前账号：' + esc(S.cloudAccount) + '</div>';
    h += '<div style="display:flex;gap:10px;margin-bottom:10px"><button class="btn btn-green grow" style="height:46px;font-size:15px"' + (S.cloudBusy ? ' disabled' : '') + ' onclick="cloudUploadAction()">上传到云端</button><button class="btn btn-card grow" style="height:46px;font-size:15px"' + (S.cloudBusy ? ' disabled' : '') + ' onclick="cloudDownloadAction()">从云端下载</button></div>';
    if (S.cloudTip) h += '<div style="font-size:13px;line-height:1.5;color:' + C.accent + ';margin-bottom:8px">' + esc(S.cloudTip) + '</div>';
    if (S.avatarTip) h += '<div class="small" style="color:var(--wood);line-height:1.5;margin-bottom:8px">' + esc(S.avatarTip) + '</div>';
    h += '<button class="btn btn-card btn-block" style="height:42px;font-size:14px;color:' + C.wrongText + '" onclick="cloudLogoutAction()">退出登录</button>';
  } else {
    h += '<div class="small bold" style="color:var(--wood);margin-bottom:6px">账号（如学号、手机号或英文名）</div>';
    h += '<input class="inp" id="in-cloudAccount" data-input="cloudAccount" style="height:46px;font-size:15px;margin-bottom:10px" placeholder="例如：填写你的学号或手机号" value="' + escAttr(S.cloudAccount) + '" autocapitalize="off" autocomplete="username" oninput="inputField(\'cloudAccount\', this.value)">';
    h += '<div class="small bold" style="color:var(--wood);margin-bottom:6px">密码（至少6位，自己记好）</div>';
    h += '<input class="inp" id="in-cloudPwd" data-input="cloudPwd" type="password" style="height:46px;font-size:15px;margin-bottom:10px" placeholder="请输入密码" value="' + escAttr(S.cloudPwd) + '" autocomplete="current-password" oninput="inputField(\'cloudPwd\', this.value)">';
    h += '<div style="display:flex;gap:10px;margin-bottom:10px"><button class="btn btn-green grow" style="height:46px;font-size:15px"' + (S.cloudBusy ? ' disabled' : '') + ' onclick="cloudLoginAction()">登录</button><button class="btn btn-card grow" style="height:46px;font-size:15px"' + (S.cloudBusy ? ' disabled' : '') + ' onclick="cloudRegisterAction()">注册新账号</button></div>';
    h += '<div class="small" style="color:var(--sub);line-height:1.5">新同学：填好账号密码点「注册新账号」即可（会同时把当前学习记录上传）。已注册过的：点「登录」，登录成功后再点「从云端下载」恢复。</div>';
  }
  if (S.cloudLoginTip) h += '<div class="bold" style="font-size:13px;line-height:1.5;color:' + C.accent + ';margin-top:10px">' + esc(S.cloudLoginTip) + '</div>';
  h += '</div>';
  return h;
}

function mineImportView() {
  let h = '<div style="padding:18px">';
  h += mineHeaderHtml('批量导入', null, false);
  h += '<div class="panel" style="padding:10px;font-size:12px;color:var(--wood);margin-bottom:12px">格式：问题|答案|刺法(选填)，每行一条</div>';
  h += '<div style="display:flex;gap:10px;margin-bottom:10px"><input class="inp" id="in-importDeck" data-input="importDeck" style="height:40px;font-size:14px;border-radius:10px;flex:1" placeholder="经脉" value="' + escAttr(S.importDeck) + '" oninput="inputField(\'importDeck\', this.value)"><input class="inp" id="in-importTag" data-input="importTag" style="height:40px;font-size:14px;border-radius:10px;flex:1" placeholder="标签" value="' + escAttr(S.importTag) + '" oninput="inputField(\'importTag\', this.value)"></div>';
  h += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><span style="font-size:13px">标记为重点穴位</span><button class="btn btn-xs" style="padding:5px 12px;border-radius:8px;background:' + (S.importAsKey ? C.darkGreen : C.cardDark) + ';color:' + (S.importAsKey ? '#fff' : C.text) + '" onclick="toggleImportAsKey()">' + (S.importAsKey ? '重点' : '普通') + '</button></div>';
  h += '<textarea class="txa" id="in-importText" data-input="importText" style="height:280px;font-size:15px;border-radius:12px;margin-bottom:10px" placeholder="在此粘贴多行文本..." oninput="inputField(\'importText\', this.value)">' + esc(S.importText) + '</textarea>';
  if (S.importTip) h += '<div class="bold" style="font-size:13px;color:' + C.accent + ';margin-bottom:8px">' + esc(S.importTip) + '</div>';
  h += '<button class="btn btn-green btn-block" style="height:46px;font-size:15px" onclick="batchImportAction()">一键导入到卡库</button>';
  h += '</div>';
  return h;
}

// ================= 我的页浮层 =================
function moreOverlaysHtml() {
  let h = '';
  h += reviewDeckSheetHtml();
  h += quizScopeSheetHtml();
  h += eyeBgSheetHtml();
  h += eyeDisplaySheetHtml();
  h += avatarDialogHtml();
  h += editCardDialogHtml();
  h += eyeCropOverlayHtml();
  return h;
}
function eyeCropOverlayHtml() {
  if (typeof EYE_CROP === 'undefined' || !EYE_CROP.show || !EYE_CROP.img) return '';
  let h = '<div class="eye-crop-layer">';
  h += '<div class="eye-crop-title">裁剪护眼背景</div>';
  h += '<div class="eye-crop-hint" id="eye-crop-hint">双指缩放 · 单指拖动调整位置</div>';
  h += '<div class="eye-crop-stage" id="eye-crop-stage"><div class="eye-crop-frame" id="eye-crop-frame"><img id="eye-crop-img" src="' + (EYE_CROP.revoke ? EYE_CROP.url : EYE_CROP.url) + '" alt="" draggable="false"></div></div>';
  h += '<div class="eye-crop-zoom"><button class="btn btn-card btn-sm" onclick="eyeCropZoomBy(-0.25)">－ 缩小</button><button class="btn btn-card btn-sm" onclick="eyeCropZoomBy(0.25)">＋ 放大</button><button class="btn btn-card btn-sm" onclick="eyeCropReset()">重置取景</button></div>';
  h += '<div class="eye-crop-actions"><button class="btn btn-card grow" style="height:46px" onclick="eyeCropCancel()">取消</button><button class="btn btn-card grow" style="height:46px" onclick="eyeCropReselect()">重新选择</button></div>';
  h += '<button class="btn btn-green btn-block" style="height:48px;font-size:15px" onclick="eyeCropDone()">完成</button>';
  h += '</div>';
  return h;
}
function reviewDeckSheetHtml() {
  if (!S.showReviewDeckSheet) return '';
  const decks = ['全部', '今日所学'].concat(selectableDecks()).filter((d, i, a) => a.indexOf(d) === i);
  let h = '<div class="scrim sheet-scrim" onclick="if(event.target===this)closeReviewDeckSheet()"><div class="sheet"><div style="display:flex;justify-content:space-between;align-items:center"><span class="bold" style="font-size:18px">牌组与筛选</span><button class="btn btn-dark btn-sm" style="border:1px solid var(--wood-light);border-radius:10px;padding:6px 12px" onclick="closeReviewDeckSheet()">完成</button></div>';
  h += '<button class="pwc-row" style="background:var(--card-dark);margin:12px 0 10px;padding:9px 14px;align-items:center" onclick="toggleReviewOnlyKey()"><span class="grow"><span class="bold" style="font-size:14px;display:block">仅看重点</span><span class="tiny" style="color:var(--sub)">开启后只复习重点卡片</span></span><span class="pill pill-round" style="background:' + (S.reviewOnlyKey ? C.darkGreen : C.card) + ';color:' + (S.reviewOnlyKey ? '#fff' : C.text) + ';border:1px solid var(--wood-light)">' + (S.reviewOnlyKey ? '已开启' : '未开启') + '</span></button>';
  h += '<div class="sheet-body">';
  decks.forEach((deck, di) => { const sel = S.dueDeck === deck; h += '<button class="pwc-row' + (sel ? ' on' : '') + '" onclick="pickDueDeckIdx(' + di + ')"><span class="grow bold" style="font-size:14px;font-weight:' + (sel ? '800' : '500') + ';color:' + (sel ? '#fff' : C.text) + ';white-space:normal">' + esc(deck) + '</span>' + (sel ? '<span class="small bold" style="color:#fff">✓ 当前</span>' : '') + '</button>'; });
  h += '</div>';
  h += '<button class="btn btn-green btn-block" style="height:44px;margin-top:8px;font-size:15px" onclick="closeReviewDeckSheet()">完成</button></div></div>';
  return h;
}
function quizScopeSheetHtml() {
  if (!S.showQuizScopeSheet) return '';
  const decks = selectableDecks();
  let h = '<div class="scrim sheet-scrim" onclick="if(event.target===this)closeQuizScopeSheet()"><div class="sheet"><div style="display:flex;justify-content:space-between;align-items:center"><div><div class="bold" style="font-size:18px">抽背范围</div><div class="small" style="color:var(--sub);margin-top:2px">已选 ' + S.selDecks.length + '/' + decks.length + ' 个牌组 · 题池 ' + quizPoolCards().length + ' 张</div></div><button class="btn btn-dark btn-sm" style="border:1px solid var(--wood-light);border-radius:10px;padding:6px 12px" onclick="closeQuizScopeSheet()">完成</button></div>';
  h += '<div class="sheet-body">';
  decks.forEach((deck, di) => { const sel = S.selDecks.includes(deck); h += '<button class="pwc-row' + (sel ? ' on' : '') + '" onclick="toggleSelDeckIdx(' + di + ')"><span class="grow bold" style="font-size:14px;font-weight:' + (sel ? '800' : '500') + ';color:' + (sel ? '#fff' : C.text) + ';white-space:normal">' + esc(deck) + '</span><span class="small bold" style="color:' + (sel ? '#fff' : 'var(--sub)') + '">' + (sel ? '✓ 已选' : '未选') + '</span></button>'; });
  h += '</div>';
  h += '<button class="btn btn-green btn-block" style="height:44px;margin-top:8px;font-size:15px" onclick="closeQuizScopeSheet()">完成</button></div></div>';
  return h;
}
function eyeBgSheetHtml() {
  if (!S.showEyeBgSheet) return '';
  let h = '<div class="scrim" onclick="if(event.target===this)closeEyeBg()"><div class="modal" style="max-width:380px">';
  h += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><div><div class="bold" style="font-size:18px">护眼背景</div><div class="small" style="color:var(--sub);margin-top:2px">' + (eyeBgHasCustom() ? '已使用本地图片 · 仅护眼模式显示' : '默认黑色液态玻璃（仅护眼模式生效）') + '</div></div><button class="btn btn-dark btn-sm" onclick="closeEyeBg()">关闭</button></div>';
  h += '<div style="font-size:13px;line-height:1.5;color:var(--sub);margin-bottom:12px">从本地相册选择一张静态图片，只保存在本机，不上传到云端；选好后可在 9:20 取景框里双指缩放、单指拖动，点「完成」后裁剪保存（1080×2400）。</div>';
  h += '<button class="btn btn-green btn-block" style="padding:12px;border-radius:12px;font-size:14px" onclick="pickEyeImage()">从本地选择图片</button>';
  if (eyeBgHasCustom()) h += '<button class="btn btn-card btn-block" style="padding:12px;margin-top:10px;border-radius:12px;font-size:14px" onclick="openEyeCropFromBg()">调整缩放 / 位置</button>';
  if (eyeBgHasCustom()) h += '<button class="btn btn-card btn-block" style="padding:12px;margin-top:10px;border-radius:12px;font-size:14px" onclick="resetEyeBg()">恢复默认背景</button>';
  if (S.eyeBgTip) h += '<div class="small" style="color:var(--sub);margin-top:10px">' + esc(S.eyeBgTip) + '</div>';
  h += '</div></div>';
  return h;
}
function eyeDisplaySheetHtml() {
  if (!S.showEyeDisplaySheet) return '';
  const hasBg = eyeBgHasCustom(), brightEnabled = hasBg && dark(), glassEnabled = dark();
  const selCol = hasBg ? (dark() ? '#8FB3A4' : SV.GREEN) : 'rgba(255,255,255,.18)';
  let h = '<div class="scrim" onclick="if(event.target===this)closeEyeDisplay()"><div class="modal" style="max-width:380px">';
  h += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><div><div class="bold" style="font-size:18px">护眼显示</div><div class="small" style="color:var(--sub);margin-top:2px">仅护眼模式生效</div></div><button class="btn btn-dark btn-sm" style="color:' + (dark() ? '#B6CCC2' : C.wood) + '" onclick="closeEyeDisplay()">关闭</button></div>';
  h += '<div style="font-size:13px;line-height:1.5;color:var(--sub);margin-bottom:12px">可调背景明暗与模块通透程度，浅色星露谷不受影响。</div>';
  h += '<div class="panel" style="padding:12px;margin-bottom:12px;' + (brightEnabled ? '' : 'opacity:.45;') + '"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><span class="bold" style="font-size:15px">背景亮度</span><span class="bold small" data-lbl="bright" style="color:var(--sub)">' + S.eyeBgBrightness + '%</span></div>';
  h += '<input type="range" min="0" max="100" step="5" value="' + S.eyeBgBrightness + '" ' + (brightEnabled ? '' : 'disabled ') + 'oninput="setEyeBright(this.value)" onchange="saveV10Settings();render()" style="accent-color:' + selCol + '">';
  h += '<div style="display:flex;justify-content:space-between"><span class="tiny" style="color:var(--sub)">暗</span><span class="tiny" style="color:var(--sub)">亮</span></div>';
  if (!hasBg) h += '<div class="tiny" style="color:var(--sub);margin-top:6px">先选择本地背景图后可调背景亮度</div>'; else if (!dark()) h += '<div class="tiny" style="color:var(--sub);margin-top:6px">开启护眼模式后预览背景亮度</div>';
  h += '</div>';
  h += '<div class="panel" style="padding:12px;margin-bottom:12px;' + (glassEnabled ? '' : 'opacity:.45;') + '"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><span class="bold" style="font-size:15px">模块不透明度</span><span class="bold small" data-lbl="glass" style="color:var(--sub)">' + S.eyeGlassOpacity + '%</span></div>';
  h += '<input type="range" min="30" max="100" step="5" value="' + S.eyeGlassOpacity + '" ' + (glassEnabled ? '' : 'disabled ') + 'oninput="setEyeGlass(this.value)" onchange="saveV10Settings();render()" style="accent-color:' + (dark() ? '#8FB3A4' : SV.GREEN) + '">';
  h += '<div style="display:flex;justify-content:space-between"><span class="tiny" style="color:var(--sub)">通透</span><span class="tiny" style="color:var(--sub)">更实</span></div>';
  h += '<div class="tiny" style="color:var(--sub);margin-top:6px">越实越易读；过低时仍保留安全底</div>';
  if (!dark()) h += '<div class="tiny" style="color:var(--sub);margin-top:4px">开启护眼模式后预览模块不透明度</div>';
  h += '</div>';
  h += '<button class="btn btn-green btn-block" style="padding:12px;border-radius:12px;font-size:14px" onclick="closeEyeDisplay()">完成</button></div></div>';
  return h;
}
function avatarDialogHtml() {
  if (!S.showAvatar) return '';
  let h = '<div class="scrim" onclick="if(event.target===this)closeAvatar()"><div class="modal" style="max-width:380px">';
  h += '<div class="bold" style="font-size:18px;margin-bottom:12px">自定义头像与昵称</div>';
  h += '<div class="panel" style="padding:12px;display:flex;align-items:center;gap:12px;margin-bottom:12px">';
  h += avatarPreviewHtml();
  h += '<div class="grow"><div class="bold" id="nick-preview" style="font-size:16px">' + esc((S.nickEdit || '').trim() || S.nickname) + '</div><div class="small" style="color:var(--sub);margin-top:2px">当前预览效果</div></div></div>';
  h += '<button class="btn btn-green btn-block" style="height:42px;border-radius:10px;font-size:14px" onclick="pickAvatarImage()">从手机相册选择头像</button>';
  if (S.avatarTip) h += '<div class="small" style="color:var(--wood);margin-top:10px;line-height:1.5">' + esc(S.avatarTip) + '</div>';
  h += '<div class="small bold" style="color:var(--sub);margin:12px 0 8px">或选择印章头像</div><div style="display:flex;gap:8px">';
  STAMPS.forEach(([label, col], i) => { const selected = !S.avatarData && S.avatarText === label; h += '<button class="stamp-opt' + (selected ? ' sel' : '') + '" style="flex:1;background:' + col + '" onclick="pickStamp(' + i + ')">' + label + '</button>'; });
  h += '</div>';
  h += '<input class="inp inp-dark" id="in-nickEdit" data-input="nickEdit" style="height:42px;border-radius:10px;margin-top:12px;font-size:14px" placeholder="输入昵称" value="' + escAttr(S.nickEdit) + '" oninput="inputField(\'nickEdit\', this.value)">';
  h += '<div style="display:flex;gap:12px;margin-top:12px"><button class="btn btn-dark grow" style="height:42px;border-radius:10px;font-weight:400;font-size:14px" onclick="closeAvatar()">取消</button><button class="btn btn-green grow" style="height:42px;border-radius:10px;font-weight:400;font-size:14px" onclick="saveAvatar()">完成</button></div>';
  h += '</div></div>';
  return h;
}
function avatarPreviewHtml() {
  const style = 'width:52px;height:52px;border-radius:12px;overflow:hidden;flex-shrink:0;border:2px solid var(--wood);box-sizing:border-box;display:flex;align-items:center;justify-content:center;color:#fff;font-size:22px;font-weight:800;background:#' + ((S.avatarBg & 0xFFFFFF).toString(16).padStart(6, '0'));
  if (S.avatarData) return '<div style="' + style + '"><img src="' + S.avatarData + '" style="width:100%;height:100%;object-fit:cover" alt="头像预览"></div>';
  return '<div style="' + style + '">' + esc(S.avatarText) + '</div>';
}
function editCardDialogHtml() {
  if (!S.editId) return '';
  let h = '<div class="scrim" onclick="if(event.target===this)cancelEditCard()"><div class="modal" style="max-width:380px">';
  h += '<div class="bold" style="font-size:17px;margin-bottom:10px">编辑卡片</div>';
  h += '<div style="display:flex;gap:8px;margin-bottom:8px"><input class="inp inp-dark" id="in-editDeck" data-input="editDeck" style="height:38px;font-size:13px;border-radius:8px;flex:1" placeholder="经脉" value="' + escAttr(S.editDeck) + '" oninput="inputField(\'editDeck\', this.value)"><input class="inp inp-dark" id="in-editTag" data-input="editTag" style="height:38px;font-size:13px;border-radius:8px;flex:1" placeholder="标签" value="' + escAttr(S.editTag) + '" oninput="inputField(\'editTag\', this.value)"></div>';
  h += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><span style="font-size:13px">重点穴位</span><button class="btn btn-xs" style="padding:4px 10px;border-radius:8px;background:' + (S.editKey ? C.darkGreen : C.cardDark) + ';color:' + (S.editKey ? '#fff' : C.text) + '" onclick="toggleEditKey()">' + (S.editKey ? '已标记' : '普通') + '</button></div>';
  h += '<textarea class="txa inp-dark" id="in-editQ" data-input="editQ" style="height:64px;font-size:13px;border-radius:8px;margin-bottom:8px" placeholder="问题" oninput="inputField(\'editQ\', this.value)">' + esc(S.editQ) + '</textarea>';
  h += '<textarea class="txa inp-dark" id="in-editA" data-input="editA" style="height:92px;font-size:13px;border-radius:8px;margin-bottom:8px" placeholder="答案" oninput="inputField(\'editA\', this.value)">' + esc(S.editA) + '</textarea>';
  h += '<input class="inp inp-dark" id="in-editN" data-input="editN" style="height:38px;font-size:13px;border-radius:8px;margin-bottom:10px" placeholder="刺法/禁忌（选填）" value="' + escAttr(S.editN) + '" oninput="inputField(\'editN\', this.value)">';
  h += '<div style="display:flex;gap:10px;margin-top:4px"><button class="btn btn-dark grow" style="height:40px;border-radius:10px;font-weight:400;font-size:14px;border:1px solid var(--wood-light)" onclick="cancelEditCard()">取消</button><button class="btn btn-green grow" style="height:40px;border-radius:10px;font-weight:400;font-size:14px" onclick="saveEditCard()">保存</button></div>';
  h += '</div></div>';
  return h;
}
