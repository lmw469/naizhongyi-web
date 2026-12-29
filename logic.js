/* 奶中医 Web/PWA — logic.js：业务逻辑（与鸿蒙/安卓/原生 iOS 版本逐行对应） */
'use strict';

// ================= 本章提要解析 =================
function sTableCell(row, idx) { const p = String(row).split('|'); return idx < p.length ? p[idx].trim() : ''; }
function sLinesOf(raw, chTitle) {
  const out = [];
  let s = String(raw || '').replace(/\[内容提要\]/g, ' ').trim();
  if (s.startsWith(chTitle)) s = s.slice(chTitle.length).trim();
  const notePos = s.indexOf('注：');
  if (notePos >= 0) {
    const reqPos = s.indexOf('药物学习具体要求', notePos);
    const afterReq = reqPos >= 0 ? s.indexOf('不作要求。', reqPos) : -1;
    if (afterReq >= 0) s = (s.slice(0, notePos) + ' ' + s.slice(afterReq + 5)).trim();
    else { const dot = s.indexOf('。', notePos); if (dot >= 0 && dot - notePos < 40) s = (s.slice(0, notePos) + ' ' + s.slice(dot + 1)).trim(); }
  }
  s = s.replace(/药名\s*其他功用\s*主治特点/g, ' ').replace(/\s+/g, ' ').trim();
  let compareText = '';
  const cmpPos = s.indexOf('[功用对比]');
  if (cmpPos >= 0) { compareText = s.slice(cmpPos + 6).trim(); s = s.slice(0, cmpPos).trim(); }
  const hasDrug = /[★◆▲]/.test(s);
  if (!hasDrug && s.includes('神农本草经') && s.includes('本草纲目')) {
    const tp = s.indexOf('书名'); const pre = tp > 0 ? s.slice(0, tp).trim() : '';
    if (pre) out.push({ kind: 'body', title: '', text: pre });
    out.push({ kind: 'thead', title: '', text: '书名|年代|作者|药数|主要成就' });
    out.push({ kind: 'trow', title: '', text: '神农本草经|秦汉|托名神农|365|1.我国现存第一部药学专著；2.总结了秦汉以前的药学成就；3.记载了中药的基本理论' });
    out.push({ kind: 'trow', title: '', text: '本草经集注|梁|陶弘景|730|1.总结了梁代以前的药学成就；2.首创药物自然属性分类法' });
    out.push({ kind: 'trow', title: '', text: '新修本草|唐|苏敬、李勣等|844|1.我国和世界上第一部药典；2.总结了唐代以前的药学成就；3.图文并茂' });
    out.push({ kind: 'trow', title: '', text: '证类本草|宋|唐慎微|1746|1.总结了宋代以前的药学成就；2.我国现存最早最完整的一部本草；3.保存了大量的本草学史料；4.首创在各药之后附列药方' });
    out.push({ kind: 'trow', title: '', text: '本草纲目|明|李时珍|1892|1.全面总结了明代以前的药学成就；2.完善了药物的自然属性分类法；3.我国医药科技史上的百科全书' });
    out.push({ kind: 'trow', title: '', text: '本草纲目拾遗|清|赵学敏|921|1.补《纲目》不足，纠《纲目》错误；2.新增了大量疗效确切的民间用药和外来药；3.保存了大量今已散失方药书籍的部分内容' });
    return out;
  }
  if (!hasDrug) {
    const secRe = /第[一二三四五六七八九十]+节/g;
    const heads = []; let m;
    while ((m = secRe.exec(s)) !== null) heads.push(m.index);
    if (heads.length === 0) { if (s) out.push({ kind: 'body', title: '', text: s }); }
    else {
      const pre = heads[0] > 0 ? s.slice(0, heads[0]).trim() : '';
      if (pre) out.push({ kind: 'body', title: '', text: pre });
      for (let h = 0; h < heads.length; h++) {
        const seg = s.slice(heads[h], h + 1 < heads.length ? heads[h + 1] : s.length).trim();
        const toks = seg.split(/\s+/).filter(Boolean);
        let tt = seg, bd = '';
        if (toks.length >= 2) {
          tt = toks[0] + ' ' + toks[1];
          const p = seg.indexOf(toks[1]);
          if (p >= 0) bd = seg.slice(p + toks[1].length).trim();
        }
        out.push({ kind: 'heading', title: '', text: tt });
        if (bd) out.push({ kind: 'body', title: '', text: bd });
      }
    }
  } else {
    const secRe = /第[一二三四五六七八九十]+节/g;
    const findSec = (str) => { let mm; const r = []; const re = new RegExp('第[一二三四五六七八九十]+节', 'g'); while ((mm = re.exec(str)) !== null) r.push(mm.index); return r; };
    const symIdx = (str) => { const k = str.search(/[★◆▲]/); return k; };
    const firstSec = symIdx.call(null, s) >= 0 ? (() => { const mm = new RegExp('第[一二三四五六七八九十]+节').exec(s); return mm ? mm.index : -1; })() : (() => { const mm = new RegExp('第[一二三四五六七八九十]+节').exec(s); return mm ? mm.index : -1; })();
    const firstSym = symIdx(s);
    let cut = s.length;
    if (firstSec >= 0 && firstSec < cut) cut = firstSec;
    if (firstSym >= 0 && firstSym < cut) cut = firstSym;
    const intro = s.slice(0, cut).trim();
    if (intro) out.push({ kind: 'body', title: '', text: intro });
    const rest = s.slice(cut);
    const heads2 = findSec(rest);
    const ranges = [];
    if (heads2.length === 0) ranges.push([0, rest.length]);
    else for (let h = 0; h < heads2.length; h++) ranges.push([heads2[h], h + 1 < heads2.length ? heads2[h + 1] : rest.length]);
    const dRe = /[★◆▲]([^★◆▲]*?)(?=[★◆▲]|参考药物|备注|$)/g;
    for (const [a, b] of ranges) {
      const segText = rest.slice(a, b);
      const fsx = symIdx(segText);
      let headText = fsx >= 0 ? segText.slice(0, fsx).trim() : segText.trim();
      headText = headText.replace(/药名\s*其他功用\s*主治特点\s*$/, '').trim();
      headText = headText.replace(/^.*药名\s*其他功用\s*主治特点/, '').trim();
      if (headText) out.push({ kind: 'heading', title: '', text: headText.replace(/>>/g, '：') });
      let dm; dRe.lastIndex = 0;
      while ((dm = dRe.exec(segText)) !== null) {
        const sym = dm[0].charAt(0);
        let seg2 = (dm[1] || '').trim();
        seg2 = seg2.replace(/^药名\s*其他功用\s*主治特点\s*/, '').trim();
        seg2 = seg2.replace(/^.*药名\s*其他功用\s*主治特点\s*/, '').trim();
        if (!seg2) continue;
        const cm = /^[^：，\s。]+/.exec(seg2);
        const nm = cm ? cm[0] : seg2.slice(0, 6);
        let bd2 = seg2.length > nm.length ? seg2.slice(nm.length).trim() : '';
        if (!bd2) bd2 = seg2;
        out.push({ kind: 'drug', title: sym + nm, text: bd2 });
      }
      const rp = segText.indexOf('参考药物'), np = segText.indexOf('备注');
      if (rp >= 0) {
        const re2 = np > rp ? np : segText.length;
        let body = segText.slice(rp + 4, re2).trim().replace(/^：/, '').trim();
        out.push({ kind: 'body', title: '', text: '参考药物：' + body });
      }
      if (np >= 0) {
        let body = segText.slice(np + 2).trim().replace(/^：/, '').trim();
        out.push({ kind: 'body', title: '', text: '备注：' + body });
      }
    }
  }
  if (compareText) { out.push({ kind: 'heading', title: '', text: '[功用对比]' }); out.push({ kind: 'body', title: '', text: compareText }); }
  if (out.length === 0 && s.trim()) out.push({ kind: 'body', title: '', text: s.trim() });
  return out;
}

// ================= 今日 / 学习记录 =================
function recordStudy() {
  const t = todayStr();
  if (S.lastStudyDate !== t) {
    S.streakDays = (S.lastStudyDate === yesterdayStr()) ? S.streakDays + 1 : 1;
    S.todayReviews = 0; S.lastStudyDate = t;
  }
  S.todayReviews++; S.totalReviews++;
  S.studyDaily[t] = (S.studyDaily[t] || 0) + 1;
  saveProfile(); saveV10Settings();
}
function boostLinked(text) {
  if (!text || !CARDS.length) return;
  const now = nowMs(); let changed = false;
  CARDS.forEach(c => { if (c.tag && c.tag.length >= 2 && text.includes(c.tag)) { if (!c.isKey || c.next > now) { c.isKey = true; c.next = now; changed = true; } } });
  if (changed) persistCards();
}
function markLearnedToday(id) { if (!S.todayLearned.includes(id)) { S.todayLearned.push(id); LS.set('todaylearned', S.todayLearned.join(',')); } }
function record(ch, qi, ok) {
  const k = ch + '|' + qi;
  const st = S.wrongObj[k] || { wrong: 0, rightStreak: 0, attempts: 0, correct: 0, todayCount: 0, todayDate: '' };
  st.attempts++;
  const t = todayStr();
  if (st.todayDate === t) st.todayCount++; else { st.todayDate = t; st.todayCount = 1; }
  if (ok) { st.correct++; st.rightStreak++; } else { st.wrong++; st.rightStreak = 0; }
  S.wrongObj[k] = st; saveWrong();
}
function isWrongPending(ch, qi) { const st = S.wrongObj[ch + '|' + qi]; return !!st && (st.wrong || 0) > 0 && (st.rightStreak || 0) < 2; }
function chDone(ch) { if (!CHAPTERS[ch]) return 0; let n = 0; CHAPTERS[ch].questions.forEach((q, i) => { const st = S.wrongObj[ch + '|' + i]; if (st && st.attempts > 0) n++; }); return n; }
function chWrong(ch) { if (!CHAPTERS[ch]) return 0; let n = 0; CHAPTERS[ch].questions.forEach((q, i) => { if (isWrongPending(ch, i)) n++; }); return n; }
function totalWrong() { let n = 0; Object.keys(S.wrongObj).forEach(k => { const st = S.wrongObj[k]; if (st.wrong > 0 && st.rightStreak < 2) n++; }); return n; }
function ansLetters(q) {
  if (q.options.length === 2) return [q.answer.trim() === '正确' ? '正确' : '错误'];
  return q.answer.split(',').map(x => x.trim()).filter(Boolean);
}
function optLetter(oi, isJudge, opt) { return (oi < 2 && isJudge) ? opt : String.fromCharCode(65 + oi); }
function isOk(q, pk) { const ans = ansLetters(q); return pk.length === ans.length && pk.every(x => ans.includes(x)); }
function buildWrongPool() { const out = []; CHAPTERS.forEach((ch, ci) => ch.questions.forEach((q, qi) => { if (isWrongPending(ci, qi)) out.push([ci, qi]); })); return out; }
function gradeCard(c, res) {
  const now = nowMs();
  if (res === 0) { c.level = 0; c.next = now + 60000; }
  else if (res === 1) { if (c.level === 0) c.next = now + 12 * 3600000; else { const d = Math.max(0.5, EBB_DAYS[Math.min(c.level, 7)] * 0.5); c.next = now + Math.round(d * 86400000); } }
  else { c.level = Math.min(c.level + 1, 7); c.next = now + Math.round(EBB_DAYS[Math.min(c.level, 7)] * 86400000); }
  if (!S.todayLearned.includes(c.id)) { S.todayLearned.push(c.id); LS.set('todaylearned', S.todayLearned.join(',')); }
  recordStudy(); persistCards();
}

// ================= 易混对比 =================
function plainCompareName(raw) {
  let t = String(raw || '').trim();
  let p = t.indexOf('（'); if (p >= 0) t = t.slice(0, p);
  p = t.indexOf('('); if (p >= 0) t = t.slice(0, p);
  return t.trim();
}
function quizCorrectAnswerTexts(q) {
  if (q.options.length === 2) return [q.answer];
  const out = [];
  q.answer.split(',').map(x => x.trim()).filter(Boolean).forEach(l => { const li = l.charCodeAt(0) - 65; if (li >= 0 && li < q.options.length) out.push(q.options[li].trim()); });
  return out;
}
function isAcupointCmp(c) { return c.leftDeck.includes('经') || c.leftDeck.includes('脉'); }
function acupointCompareList() { return COMPARE.filter(isAcupointCmp); }
function herbCompareList() { return COMPARE.filter(c => !isAcupointCmp(c)); }
function currentComparePairs() { return S.compareCategory === 1 ? herbCompareList() : acupointCompareList(); }
function currentComparePair() { const l = currentComparePairs(); return l[S.compareIndex] || null; }
function setCompareIndex(v) { const len = currentComparePairs().length; S.compareIndex = len ? ((v % len) + len) % len : 0; }
function switchCompareCategory(cat) { if (cat === S.compareCategory) return; closeCompareQuiz(); S.compareCategory = cat; S.compareIndex = 0; }
function findWrongCompareMatches(q) {
  const out = []; if (!COMPARE.length) return out;
  const hay = (q.stem || '') + ' ' + quizCorrectAnswerTexts(q).join(' ');
  COMPARE.forEach((p, i) => {
    const ln = plainCompareName(p.leftName), rn = plainCompareName(p.rightName);
    if ((ln.length >= 2 && hay.includes(ln)) || (rn.length >= 2 && hay.includes(rn))) out.push(i);
  });
  return out;
}
function compareShortName(idx) { const p = COMPARE[idx]; if (!p) return ''; return plainCompareName(p.leftName) + ' vs ' + plainCompareName(p.rightName); }
function currentWrongCompareIndex() { return S.wrongCompareMatches.length ? (S.wrongCompareMatches[S.wrongComparePos] != null ? S.wrongCompareMatches[S.wrongComparePos] : -1) : -1; }
function syncCompareFromGlobal(gi) { if (gi < 0 || gi >= COMPARE.length) return; const aLen = acupointCompareList().length; const isHerb = gi >= aLen; const local = isHerb ? gi - aLen : gi; S.compareCategory = isHerb ? 1 : 0; S.compareIndex = local; }
function buildCompareQuizFor(isHerb, pairIndex) {
  const qs = []; const list = isHerb ? herbCompareList() : acupointCompareList();
  if (pairIndex < 0 || pairIndex >= list.length) return qs;
  const pair = list[pairIndex];
  const lp = plainCompareName(pair.leftName), rp = plainCompareName(pair.rightName);
  const leftPlain = lp || pair.leftName, rightPlain = rp || pair.rightName;
  const locKind = isHerb ? '性味归经' : '定位', specKind = isHerb ? '功效与配伍特点' : '特定穴/属性';
  const makeQ = (prompt, correct, counterpart, pool) => {
    const corr = String(correct || '').trim(); if (!corr) return null;
    const picked = []; const seen = [corr]; const cp = String(counterpart || '').trim();
    if (cp && !seen.includes(cp)) { seen.push(cp); picked.push(cp); }
    shuffle(pool).forEach(v0 => { if (picked.length >= 3) return; const v = String(v0 || '').trim(); if (!v || seen.includes(v)) return; seen.push(v); picked.push(v); });
    return { prompt, options: shuffle([corr].concat(picked)), correct: corr };
  };
  const fieldPool = (getter) => { const pool = []; list.forEach((p, i) => { if (i === pairIndex) return; const v = getter(p) || ''; if (v.trim() && !pool.includes(v)) pool.push(v); }); return pool; };
  const addQ = (q) => { if (q) qs.push(q); };
  addQ(makeQ(leftPlain + '的' + locKind + '是哪一项？', pair.leftLoc, pair.rightLoc, fieldPool(p => p.leftLoc)));
  addQ(makeQ(rightPlain + '的' + locKind + '是哪一项？', pair.rightLoc, pair.leftLoc, fieldPool(p => p.rightLoc)));
  addQ(makeQ(leftPlain + '的' + specKind + '是哪一项？', pair.leftSpec, pair.rightSpec, fieldPool(p => p.leftSpec)));
  addQ(makeQ(rightPlain + '的' + specKind + '是哪一项？', pair.rightSpec, pair.leftSpec, fieldPool(p => p.rightSpec)));
  addQ(makeQ(leftPlain + '与' + rightPlain + '的关键区别是哪一项？', pair.keyDiff, '', fieldPool(p => p.keyDiff)));
  return shuffle(qs);
}
function openCompareQuizInCat(isHerb, pairIndex, fromWrong) {
  const list = isHerb ? herbCompareList() : acupointCompareList();
  if (pairIndex < 0 || pairIndex >= list.length) return;
  S.compareQuizIsHerb = isHerb; S.compareQuizPairIdx = pairIndex; S.compareQuizFromWrong = fromWrong;
  const qs = buildCompareQuizFor(isHerb, pairIndex); S.compareQuizQs = qs;
  if (!qs.length) return;
  S.compareQuizQIdx = 0; S.compareQuizPicked = ''; S.compareQuizScore = 0; S.compareQuizFinished = false; S.compareQuizShow = true;
}
function openCompareQuizGlobal(gi, fromWrong) { if (gi < 0 || gi >= COMPARE.length) return; syncCompareFromGlobal(gi); const aLen = acupointCompareList().length; const isHerb = gi >= aLen; const local = isHerb ? gi - aLen : gi; openCompareQuizInCat(isHerb, local, fromWrong); }
function closeCompareQuiz() { S.compareQuizShow = false; S.compareQuizPicked = ''; S.compareQuizFinished = false; }
function answerCompareQuiz(opt) { if (S.compareQuizPicked || S.compareQuizFinished) return; const q = S.compareQuizQs[S.compareQuizQIdx]; if (!q) return; S.compareQuizPicked = opt; if (opt === q.correct) S.compareQuizScore++; }
function nextCompareQuiz() { if (!S.compareQuizPicked) return; if (S.compareQuizQIdx >= S.compareQuizQs.length - 1) { S.compareQuizFinished = true; S.compareQuizPicked = '__done__'; } else { S.compareQuizQIdx++; S.compareQuizPicked = ''; } }
function restartCompareQuiz() { openCompareQuizInCat(S.compareQuizIsHerb, S.compareQuizPairIdx, S.compareQuizFromWrong); }
function currentQuizPair() { const list = S.compareQuizIsHerb ? herbCompareList() : acupointCompareList(); return list[S.compareQuizPairIdx] || null; }

// ================= 中药习题 =================
function quizTypeKeyOf(q) {
  const t = (q && q.type) || '';
  if (t.includes('判断')) return '判断';
  if (t.includes('Ａ型题') || t.includes('A型题')) return 'A';
  if (t.includes('Ｂ型题') || t.includes('B型题')) return 'B';
  if (t.includes('Ｄ型题') || t.includes('D型题')) return 'D';
  if (t.includes('Ｘ型题') || t.includes('X型题')) return 'X';
  return '';
}
function quizTypeTextOf(k) { if (k === '全部') return '全部题型'; if (k === '判断') return '判断题'; return k + '型题'; }
function plainUndone() { return S.quizHideDone && !S.favOnly && !S.wrongOnly && !S.wrongAll; }
function clearHold() { S.quizHoldPool = []; S.quizHoldChapter = -1; S.quizHoldType = ''; }
function wrongAllPool() {
  const out = [];
  CHAPTERS.forEach((ch, c) => ch.questions.forEach((q, i) => {
    if (S.quizTypeFilter !== '全部' && quizTypeKeyOf(q) !== S.quizTypeFilter) return;
    const st = S.wrongObj[c + '|' + i];
    if (st && st.wrong > 0 && st.rightStreak < 2) out.push([c, i]);
  }));
  return out;
}
function quizIndices() {
  if (plainUndone() && S.quizHoldPool.length && S.quizHoldChapter === S.qCh && S.quizHoldType === S.quizTypeFilter) return S.quizHoldPool;
  const ch = CHAPTERS[S.qCh]; if (!ch) return [];
  const out = [];
  ch.questions.forEach((q, i) => {
    if (S.quizTypeFilter !== '全部' && quizTypeKeyOf(q) !== S.quizTypeFilter) return;
    const key = S.qCh + '|' + i;
    if (S.favOnly && !S.quizFavorites.includes(key)) return;
    const st = S.wrongObj[key];
    if (!S.favOnly) {
      if (S.wrongOnly) { if (!(st && st.wrong > 0 && st.rightStreak < 2)) return; }
      else if (S.quizHideDone) { if (st && st.attempts > 0) return; }
    }
    out.push(i);
  });
  return out;
}
function quizPoolSize() { return S.wrongAll ? wrongAllPool().length : quizIndices().length; }
function currentQuizPoolPos() { if (S.wrongAll) { const n = wrongAllPool().length; return n ? clamp(S.wrongAllPos, 0, n - 1) : 0; } const n = quizIndices().length; return n ? clamp(S.qIdx, 0, n - 1) : 0; }
function currentQuizOrigIdx() { if (S.wrongAll) { const pool = wrongAllPool(); if (!pool.length) return 0; return pool[clamp(S.wrongAllPos, 0, pool.length - 1)][1]; } const pool = quizIndices(); if (!pool.length) return 0; return pool[clamp(S.qIdx, 0, pool.length - 1)]; }
function currentQuizChIdx() { if (S.wrongAll) { const pool = wrongAllPool(); if (!pool.length) return S.qCh; return pool[clamp(S.wrongAllPos, 0, pool.length - 1)][0]; } return S.qCh; }
function currentQuizQ() { const ch = CHAPTERS[currentQuizChIdx()]; if (!ch) return null; return ch.questions[currentQuizOrigIdx()] || null; }
function currentQuizKey() { return currentQuizChIdx() + '|' + currentQuizOrigIdx(); }
function quizScopeSummary() { const title = S.wrongAll ? '全部错题' : ((CHAPTERS[S.qCh] && CHAPTERS[S.qCh].title) || ''); return title + ' · ' + quizTypeTextOf(S.quizTypeFilter); }
function quizFilterSummary() {
  const parts = [];
  if (S.wrongAll) parts.push('全部错题'); else if (S.wrongOnly) parts.push('只看错题');
  if (S.favOnly) parts.push('只看收藏');
  if (plainUndone()) { parts.push('只练未做'); if (S.quizAutoRemoveDone) parts.push('答完移除'); }
  return parts.join(' · ');
}
function syncedWrongPos() { const pool = wrongAllPool(); if (!pool.length) return; const p = clamp(S.wrongAllPos, 0, pool.length - 1); S.wrongAllPos = p; S.qCh = pool[p][0]; S.qIdx = pool[p][1]; }
function clearQuizAnswerState() { S.picked = []; S.submitted = false; S.quizExplain = ''; S.wrongCompareMatches = []; S.wrongComparePos = 0; S.wrongCompareShowCard = false; S.showQuizNoteEditor = false; S.showQuizCorrectionEditor = false; S.quizCorrectionTip = ''; }
function selectQuizChapter(idx) {
  if (idx < 0 || idx >= CHAPTERS.length) return;
  const wasWrongAll = S.wrongAll; S.showChapterPicker = false; S.wrongAll = false; if (wasWrongAll) S.wrongOnly = false;
  S.qCh = idx; S.qIdx = 0; clearHold(); clearQuizAnswerState(); S.showSummary = false; S.showStats = false; S.quizSettingsChapterOpen = false;
  saveProgress(); saveV10Settings();
}
function setQuizTypeFilter(kind) {
  if (S.quizTypeFilter === kind) return;
  S.quizTypeFilter = kind; clearHold(); clearQuizAnswerState();
  if (S.wrongAll) { S.wrongAllPos = 0; if (wrongAllPool().length) syncedWrongPos(); } else S.qIdx = 0;
  saveV10Settings(); if (quizPoolSize() > 0) saveProgress();
}
function setQuizSource(kind) {
  if (kind === '全部') { S.wrongAll = false; S.wrongOnly = false; S.favOnly = false; S.quizHideDone = false; }
  else if (kind === '未做') { S.favOnly = false; S.wrongAll = false; S.wrongOnly = false; S.quizHideDone = true; }
  else if (kind === '错题') { S.favOnly = false; S.wrongAll = false; S.wrongOnly = true; }
  else if (kind === '收藏') { S.favOnly = true; }
  else if (kind === '全部错题') { S.wrongAll = true; S.wrongOnly = true; S.wrongAllPos = 0; }
  clearHold(); clearQuizAnswerState(); S.qIdx = 0;
  if (S.wrongAll && wrongAllPool().length) syncedWrongPos();
  saveV10Settings();
}
function quizSourceSelected(kind) {
  if (kind === '未做') return plainUndone();
  if (kind === '错题') return S.wrongOnly && !S.wrongAll;
  if (kind === '收藏') return S.favOnly;
  if (kind === '全部错题') return S.wrongAll;
  return !S.quizHideDone && !S.wrongOnly && !S.wrongAll && !S.favOnly;
}
function quizSourceLabel(kind) { if (kind === '未做') return '只练未做'; if (kind === '错题') return '只看错题'; if (kind === '收藏') return '只看收藏'; if (kind === '全部错题') return '全部错题'; return '全部题目'; }
function toggleWrongOnly() { if (S.favOnly) S.favOnly = false; if (S.wrongAll) { S.wrongAll = false; S.wrongOnly = false; } else S.wrongOnly = !S.wrongOnly; clearHold(); clearQuizAnswerState(); S.qIdx = 0; saveV10Settings(); }
function toggleWrongAll() { if (S.favOnly) S.favOnly = false; if (S.wrongAll) { S.wrongAll = false; S.wrongOnly = false; S.qIdx = 0; } else { S.wrongAll = true; S.wrongOnly = true; S.wrongAllPos = 0; if (wrongAllPool().length) syncedWrongPos(); } clearHold(); clearQuizAnswerState(); saveV10Settings(); }
function toggleQuizHideDone() { if (S.favOnly) return; S.quizHideDone = !S.quizHideDone; clearHold(); clearQuizAnswerState(); S.qIdx = 0; saveV10Settings(); }
function toggleQuizAutoRemoveDone() { S.quizAutoRemoveDone = !S.quizAutoRemoveDone; saveV10Settings(); }
function resetQuizFilters() { S.quizTypeFilter = '全部'; S.quizHideDone = false; S.favOnly = false; S.wrongOnly = false; S.wrongAll = false; S.wrongAllPos = 0; clearHold(); clearQuizAnswerState(); S.qIdx = 0; saveV10Settings(); }
function toggleFavoriteCurrent() {
  if (quizPoolSize() === 0) return;
  const key = currentQuizKey();
  S.quizFavorites = S.quizFavorites.includes(key) ? S.quizFavorites.filter(x => x !== key) : S.quizFavorites.concat([key]);
  saveV10Settings(); if (S.favOnly) { S.qIdx = 0; clearQuizAnswerState(); }
}
function quizJumpItems() {
  if (S.wrongAll) return wrongAllPool().map((p, i) => ({ pos: i, ch: p[0], qi: p[1] }));
  return quizIndices().map((qi, i) => ({ pos: i, ch: S.qCh, qi }));
}
function quizJumpBg(item) { const st = S.wrongObj[item.ch + '|' + item.qi]; if (!st) return C.card; if (st.attempts === 0) return C.card; if (st.wrong > 0 && st.rightStreak < 2) return C.danger; if (st.rightStreak >= 2) return C.green; return C.correctBg; }
function quizJumpColor(item) { const st = S.wrongObj[item.ch + '|' + item.qi]; if (!st) return C.text; if (st.attempts === 0) return C.text; if (st.wrong > 0 && st.rightStreak < 2) return '#FFFFFF'; if (st.rightStreak >= 2) return '#FFFFFF'; return '#2F4A1F'; }
function jumpToQuizItem(item) { clearHold(); if (S.wrongAll) { S.wrongAllPos = item.pos; syncedWrongPos(); } else S.qIdx = item.pos; clearQuizAnswerState(); S.showQuizJump = false; saveProgress(); }
function nextQuizQuestion() {
  if (S.wrongAll) { const pool = wrongAllPool(); if (!pool.length) return; S.wrongAllPos = (S.wrongAllPos + 1) % pool.length; syncedWrongPos(); clearQuizAnswerState(); saveProgress(); return; }
  const pool = quizIndices(); if (!pool.length) return;
  const curOrig = currentQuizOrigIdx();
  if (plainUndone() && S.quizAutoRemoveDone) {
    clearHold(); const fresh = quizIndices();
    if (!fresh.length) { S.qIdx = 0; clearQuizAnswerState(); return; }
    let nextPos = 0; for (let i = 0; i < fresh.length; i++) { if (fresh[i] > curOrig) { nextPos = i; break; } }
    S.qIdx = nextPos; clearQuizAnswerState(); saveProgress(); return;
  }
  S.qIdx = (clamp(S.qIdx, 0, pool.length - 1) + 1) % pool.length; clearQuizAnswerState(); saveProgress();
}
function prevQuizQuestion() {
  if (S.wrongAll) { const pool = wrongAllPool(); if (!pool.length) return; S.wrongAllPos = (S.wrongAllPos - 1 + pool.length) % pool.length; syncedWrongPos(); clearQuizAnswerState(); saveProgress(); return; }
  const pool = quizIndices(); if (!pool.length) return;
  const curOrig = currentQuizOrigIdx();
  if (plainUndone() && S.quizAutoRemoveDone) {
    clearHold(); const fresh = quizIndices();
    if (!fresh.length) { S.qIdx = 0; clearQuizAnswerState(); return; }
    let prevPos = fresh.length - 1; for (let i = fresh.length - 1; i >= 0; i--) { if (fresh[i] < curOrig) { prevPos = i; break; } }
    S.qIdx = prevPos; clearQuizAnswerState(); saveProgress(); return;
  }
  S.qIdx = (clamp(S.qIdx, 0, pool.length - 1) - 1 + pool.length) % pool.length; clearQuizAnswerState(); saveProgress();
}
function isMultiQuiz(q) { return q.options.length !== 2 && q.answer.split(',').filter(x => x.trim()).length > 1; }
function quizOptionLetter(q, oi, opt) { return (oi < 2 && q.options.length === 2) ? opt : String.fromCharCode(65 + oi); }
function toggleQuizPick(letter) { if (S.submitted) return; const q = currentQuizQ(); if (!q) return; if (isMultiQuiz(q)) { S.picked = S.picked.includes(letter) ? S.picked.filter(x => x !== letter) : S.picked.concat([letter]); } else S.picked = [letter]; }
function quizPickedText() { const q = currentQuizQ(); if (!q) return ''; if (q.options.length === 2) return S.picked.join(','); return S.picked.slice().sort().join(','); }
function quizAnswerText() {
  const q = currentQuizQ(); if (!q) return '';
  if (q.options.length === 2) return q.answer;
  const parts = [];
  q.answer.split(',').map(x => x.trim()).filter(Boolean).forEach(l => { const li = l.charCodeAt(0) - 65; if (li >= 0 && li < q.options.length) parts.push(l + '.' + q.options[li]); });
  return parts.join('；');
}
function submitQuiz() {
  if (S.submitted || !S.picked.length) return;
  const ch = currentQuizChIdx(), qi = currentQuizOrigIdx(); const q = currentQuizQ(); if (!q) return;
  const answeredKey = ch + '|' + qi;
  const keepUndone = plainUndone();
  const oldPool = quizIndices();
  const ok = isOk(q, S.picked);
  const base = quizExplanation(ch, q);
  const quick = quickLinkedTips(q);
  S.quizExplain = quick ? (base + ' 【快快记】' + quick) : base;
  S.submitted = true;
  if (keepUndone) { S.quizHoldPool = oldPool; S.quizHoldChapter = S.qCh; S.quizHoldType = S.quizTypeFilter; }
  record(ch, qi, ok);
  if (!ok) boostLinked(q.stem + ' ' + quizCorrectAnswerTexts(q).join(' '));
  if (S.wrongAll) {
    const pool = wrongAllPool();
    if (!pool.length) { S.wrongAll = false; S.wrongOnly = false; }
    else { const idx = pool.findIndex(p => p[0] === ch && p[1] === qi); S.wrongAllPos = idx >= 0 ? idx : clamp(S.wrongAllPos, 0, pool.length - 1); syncedWrongPos(); }
  }
  if (currentQuizKey() !== answeredKey) { clearQuizAnswerState(); }
  else { S.wrongCompareMatches = ok ? [] : findWrongCompareMatches(q); S.wrongComparePos = 0; S.wrongCompareShowCard = false; }
  saveProgress(); recordStudy();
}
function statTotals() { let attempts = 0, correct = 0, today = 0, best = 0; const t = todayStr(); Object.keys(S.wrongObj).forEach(k => { const st = S.wrongObj[k]; attempts += st.attempts || 0; correct += st.correct || 0; if (st.todayDate === t) today += st.todayCount || 0; if ((st.rightStreak || 0) > best) best = st.rightStreak || 0; }); return { attempts, correct, today, streakBest: best }; }
function weakChapterRank() {
  let bestCh = -1, bestWrong = 0;
  CHAPTERS.forEach((ch, c) => { let n = 0; ch.questions.forEach((q, i) => { const st = S.wrongObj[c + '|' + i]; if (st && st.wrong > 0 && st.rightStreak < 2) n++; }); if (n > bestWrong) { bestWrong = n; bestCh = c; } });
  return bestCh < 0 ? '暂无明显薄弱章节' : CHAPTERS[bestCh].title + '（待练错题 ' + bestWrong + '）';
}
function openCurrentQuizNote() { S.quizNoteDraft = S.quizNotes[currentQuizKey()] || ''; S.showQuizNoteEditor = true; S.showQuizCorrectionEditor = false; }
function saveCurrentQuizNote() {
  const key = currentQuizKey(); const text = (S.quizNoteDraft || '').trim();
  if (text) S.quizNotes[key] = text; else delete S.quizNotes[key];
  S.showQuizNoteEditor = false; saveV10Settings();
}
function openCurrentQuizCorrection() {
  const rec = S.quizCorrections[currentQuizKey()];
  if (rec) { const i = rec.indexOf('\u0001'); S.quizCorrectionCategory = i >= 0 ? (rec.slice(0, i) || '题干有误') : (rec || '题干有误'); S.quizCorrectionNote = i >= 0 ? rec.slice(i + 1) : ''; }
  else { S.quizCorrectionCategory = '题干有误'; S.quizCorrectionNote = ''; }
  S.quizCorrectionTip = ''; S.showQuizCorrectionEditor = true; S.showQuizNoteEditor = false;
}
function saveCurrentQuizCorrection() {
  if (!S.quizCorrectionCategory) { S.quizCorrectionTip = '请选择纠错分类'; return; }
  if (S.quizCorrectionCategory === '其他' && !(S.quizCorrectionNote || '').trim()) { S.quizCorrectionTip = '分类为“其他”时，请填写补充说明'; return; }
  S.quizCorrections[currentQuizKey()] = S.quizCorrectionCategory + '\u0001' + (S.quizCorrectionNote || '').trim();
  S.showQuizCorrectionEditor = false; S.quizCorrectionTip = ''; saveV10Settings();
}
function deleteCurrentQuizCorrection() { delete S.quizCorrections[currentQuizKey()]; S.quizCorrectionNote = ''; S.quizCorrectionTip = '纠错记录已删除'; S.showQuizCorrectionEditor = false; saveV10Settings(); }
function quizCorrectionText(rec) { if (!rec) return ''; const i = rec.indexOf('\u0001'); const cat = i >= 0 ? rec.slice(0, i) : rec; const note = i >= 0 ? rec.slice(i + 1) : ''; return note ? cat + '（' + note + '）' : cat; }

// ---- 解析生成 ----
function trimEndPunct(s) { let t = String(s || ''); while (t && '。；;，,'.includes(t.charAt(t.length - 1))) t = t.slice(0, -1); return t.trim(); }
function quizCardBrief(c) {
  const ans = (c.answer || '').trim();
  if (c.deck === '中药总论') {
    let t = ans.replace(/•/g, ' ').replace(/·/g, ' ').replace(/\s+/g, ' ').trim();
    const d = t.indexOf('。'); if (d > 0 && d < 90) t = t.slice(0, d);
    if (t.length > 100) t = t.slice(0, 100).trim() + '…';
    return trimEndPunct(t);
  }
  let head = '【功效】'; let st = ans.indexOf(head);
  if (st < 0) { head = '【主治】'; st = ans.indexOf(head); }
  if (st >= 0) {
    let seg = ans.slice(st + head.length);
    const nl = seg.indexOf('\n'); if (nl >= 0) seg = seg.slice(0, nl);
    const nx = seg.indexOf('【'); if (nx >= 0) seg = seg.slice(0, nx);
    seg = trimEndPunct(seg.replace(/\s+/g, ' ').trim());
    if (seg.length >= 2) return seg;
  }
  let first = ans;
  const nl2 = first.indexOf('\n'); if (nl2 >= 0) first = first.slice(0, nl2);
  first = first.replace(/\s+/g, ' ').trim();
  const d2 = first.indexOf('。'); if (d2 > 0) first = first.slice(0, d2);
  first = first.replace(/^.*?(功效为|功效：|功能主治为|功能：|主治为)/, '').trim();
  first = first.replace(/^[（(][^）)]*[）)]/, '').trim();
  return trimEndPunct(first);
}
function quizBestHerbCard(tag) { let best = null, bestScore = -1, bestLen = -1; CARDS.forEach(c => { if (c.tag.trim() !== tag || c.deck === '中药总论') return; const ans = c.answer || ''; const score = ans.includes('【功效】') ? 2 : (ans.includes('功效') ? 1 : 0); const ef = quizCardBrief(c); if (ef.length >= 2 && (score > bestScore || (score === bestScore && ef.length > bestLen))) { best = c; bestScore = score; bestLen = ef.length; } }); return best; }
function quizBestGeneralCard(tag) { let best = null, bestLen = -1; CARDS.forEach(c => { if (c.tag.trim() !== tag || c.deck !== '中药总论') return; const ef = quizCardBrief(c); if (ef.length > bestLen) { best = c; bestLen = ef.length; } }); return best; }
function quizClamp(text) { let t = String(text || '').replace(/\s+/g, ' ').trim(); if (t.length > 150) t = t.slice(0, 150).trim() + '…'; return t; }
function quizSummarySnippet(ch, ansTexts) {
  const summary = (ch >= 0 && ch < CHAPTERS.length) ? (CHAPTERS[ch].summary || '') : '';
  const s = summary.replace(/\[内容提要\]/g, '').replace(/\s+/g, ' ').trim();
  if (s.length < 4) return '';
  for (const a of ansTexts) {
    if (a === '正确' || a === '错误') continue;
    const key = a.replace(/[《》“”"'‘’（）()\s]/g, '').trim();
    if (key.length < 2) continue;
    const idx = s.indexOf(key); if (idx < 0) continue;
    let start = Math.max(idx - 24, 0);
    if (start > 0) { const sp = s.indexOf(' ', start); if (sp >= 0 && sp < idx) start = sp + 1; }
    let end = Math.min(idx + key.length + 60, s.length);
    let snip = s.slice(start, end).trim();
    if (snip.length > 115) snip = snip.slice(0, 115).trim() + '…';
    return '教材提要：' + snip + (end < s.length ? '…' : '');
  }
  return '';
}
function quizExplanation(ch, q) {
  try {
    const ansTexts = quizCorrectAnswerTexts(q);
    const ansJoined = ansTexts.join(' ');
    const stem = q.stem || '';
    const lines = [];
    const ansTags = [];
    CARDS.forEach(c => { if (c.deck === '中药总论') return; const nm = (c.tag || '').trim(); if (nm.length >= 2 && ansJoined.includes(nm) && !ansTags.includes(nm)) ansTags.push(nm); });
    ansTags.sort((a, b) => b.length - a.length);
    const chosen = [];
    for (const nm of ansTags) {
      if (lines.length >= 2) break;
      if (chosen.some(x => x.includes(nm))) continue;
      const c = quizBestHerbCard(nm);
      if (c) { const ef = quizCardBrief(c); if (ef.length >= 2) { lines.push(nm + '：' + ef + '。'); chosen.push(nm); } }
    }
    if (lines.length) return quizClamp(lines.join(' '));
    let stemName = '', stemPos = 1000000, stemLen = 0;
    CARDS.forEach(c => { if (c.deck === '中药总论') return; const nm = (c.tag || '').trim(); if (nm.length < 2) return; const pos = stem.indexOf(nm); if (pos >= 0 && (pos < stemPos || (pos === stemPos && nm.length > stemLen))) { stemName = nm; stemPos = pos; stemLen = nm.length; } });
    if (stemName.length >= 2) { const c = quizBestHerbCard(stemName); if (c) { const ef = quizCardBrief(c); if (ef.length >= 2) return quizClamp(stemName + '：' + ef + '。'); } }
    const seenTheory = [];
    CARDS.forEach(c => {
      if (lines.length >= 2) return;
      if (c.deck !== '中药总论') return;
      const nm = (c.tag || '').trim(); if (nm.length < 2 || seenTheory.includes(nm)) return;
      if (stem.includes(nm) || ansJoined.includes(nm)) { const ef = quizCardBrief(c); if (ef.length >= 2) { seenTheory.push(nm); lines.push(nm + '：' + ef + '。'); } }
    });
    if (!lines.length && stem.includes('中药') && ansJoined.includes('中医理论')) { const c3 = quizBestGeneralCard('中药概念'); if (c3) { const ef = quizCardBrief(c3); if (ef.length >= 2) lines.push('中药概念：' + ef + '。'); } }
    if (lines.length) return quizClamp(lines.join(' '));
    const snip = quizSummarySnippet(ch, ansTexts);
    if (snip) return quizClamp(snip);
    return '答案是' + ansTexts.join('、') + '，请对照本章提要和教材相关内容复习。';
  } catch (e) { return ''; }
}

// ---- 快快记联动 ----
function herbNameOf(text) { let t = String(text || ''); const a = t.indexOf('：'); const b = t.indexOf(':'); let cut = -1; if (a >= 0 && b >= 0) cut = Math.min(a, b); else if (a >= 0) cut = a; else if (b >= 0) cut = b; if (cut >= 0) t = t.slice(0, cut); return t.trim(); }
function findQuick(name) {
  const nm = String(name || '').trim(); if (nm.length < 2) return { ci: -1, g: null };
  for (let ci = 0; ci < QUICK.length; ci++) { for (const g of QUICK[ci].groups) { for (const pr of g.paragraphs) { if (pr.kind === 'herb') { const h = herbNameOf(pr.text); if (h === nm) return { ci, g }; } } } }
  for (let ci = 0; ci < QUICK.length; ci++) { for (const g of QUICK[ci].groups) { for (const pr of g.paragraphs) { if (pr.kind === 'herb') { const h = herbNameOf(pr.text); if (h.length >= 2 && (h.includes(nm) || nm.includes(h))) return { ci, g }; } } } }
  return { ci: -1, g: null };
}
function quickTipsFor(name) { const g = findQuick(name).g; if (!g) return []; return g.paragraphs.filter(p => p.kind === 'tip').map(p => p.text); }
function quickLinkedTips(q) {
  const names = [];
  CARDS.forEach(c => { const nm = (c.tag || '').trim(); if (nm.length >= 2 && q.stem.includes(nm) && !names.includes(nm)) names.push(nm); });
  for (const ch of QUICK) { for (const g of ch.groups) { for (const pr of g.paragraphs) { if (pr.kind === 'herb') { const h = herbNameOf(pr.text); if (h.length >= 2 && names.includes(h)) { const tips = g.paragraphs.filter(p => p.kind === 'tip').map(p => p.text); if (tips.length) { let o = '【' + g.label + '】' + tips.join(' '); if (o.length > 180) o = o.slice(0, 180).trim() + '…'; return o; } } } } } }
  return '';
}

// ================= 模拟考试 =================
function examPool() {
  const out = []; const scope = S.examScopeIdxs.filter(x => x >= 0 && x < CHAPTERS.length);
  const chs = scope.length ? scope : CHAPTERS.map((c, i) => i);
  for (const c of chs) {
    CHAPTERS[c].questions.forEach((q, i) => {
      if (S.examTypes.length && !S.examTypes.includes(quizTypeKeyOf(q))) return;
      const key = c + '|' + i; const st = S.wrongObj[key];
      if (S.examSource === '收藏') { if (!S.quizFavorites.includes(key)) return; }
      else if (S.examSource === '未做') { if (st && st.attempts > 0) return; }
      else if (S.examSource === '错题') { if (!(st && st.wrong > 0 && st.rightStreak < 2)) return; }
      out.push([c, i]);
    });
  }
  return out;
}
function examScopeSummary() { const valid = S.examScopeIdxs.filter(x => x >= 0 && x < CHAPTERS.length).length; const n = examPool().length; return valid === 0 ? ('全卷 · ' + n + ' 题') : ('已选 ' + valid + ' 章 · ' + n + ' 题'); }
function examSaveCurrent() { S.examAnswers[S.examPos] = S.examPicked.slice().sort(); }
function examAnswered(p) { return p === S.examPos ? S.examPicked.length > 0 : ((S.examAnswers[p] || []).length > 0); }
function examAnsweredCount() { let n = 0; S.examChL.forEach((c, p) => { if (examAnswered(p)) n++; }); return n; }
function examLoadPos(pos) { S.examPicked = (S.examAnswers[pos] || []).slice(); }
function examCurQ() { const c = S.examChL[S.examPos], i = S.examQiL[S.examPos]; if (c == null || i == null || !CHAPTERS[c]) return null; return CHAPTERS[c].questions[i] || null; }
function examIsMulti() { const q = examCurQ(); return q ? isMultiQuiz(q) : false; }
function examIsCorrectAt(p) {
  const c = S.examChL[p], i = S.examQiL[p]; if (c == null || i == null || !CHAPTERS[c]) return false;
  const q = CHAPTERS[c].questions[i]; if (!q) return false;
  const pk = p === S.examPos ? S.examPicked : (S.examAnswers[p] || []);
  return isOk(q, pk);
}
function examScore() { let right = 0; const total = S.examChL.length; for (let p = 0; p < total; p++) if (examIsCorrectAt(p)) right++; return { right, total, pct: total > 0 ? Math.round(right * 100 / total) : 0 }; }
function examChapterStats() { const seen = {}; const order = []; const total = S.examChL.length; for (let p = 0; p < total; p++) { const c = S.examChL[p]; if (!seen[c]) { seen[c] = [0, 0]; order.push(c); } seen[c][1]++; if (examIsCorrectAt(p)) seen[c][0]++; } return order.map(c => ((CHAPTERS[c] && CHAPTERS[c].title) || '') + '：' + seen[c][0] + '/' + seen[c][1]).join('；'); }
function examTypeStats() {
  const order = ['A', 'B', 'D', 'X', '判断', '其他']; const seen = {}; const total = S.examChL.length;
  for (let p = 0; p < total; p++) { const c = S.examChL[p], i = S.examQiL[p]; if (!CHAPTERS[c] || !CHAPTERS[c].questions[i]) continue; const k = quizTypeKeyOf(CHAPTERS[c].questions[i]) || '其他'; if (!seen[k]) seen[k] = [0, 0]; seen[k][1]++; if (examIsCorrectAt(p)) seen[k][0]++; }
  const parts = []; order.forEach(k => { if (!seen[k]) return; const label = k === '其他' ? '其他题型' : quizTypeTextOf(k); parts.push(label + ' ' + seen[k][0] + '/' + seen[k][1]); });
  return parts.length ? parts.join('｜') : '暂无';
}
function startExam() {
  const pool = examPool();
  if (!pool.length) { S.examSetupTip = '当前范围/题型/来源没有可用题目，请调整筛选'; return; }
  S.examSetupTip = '';
  const order = shuffle(pool.map((p, i) => i));
  let want = parseInt(String(S.examCount).trim(), 10); if (isNaN(want) || want <= 0) want = 30; want = Math.min(want, pool.length);
  S.examChL = []; S.examQiL = [];
  for (let i = 0; i < want; i++) { S.examChL.push(pool[order[i]][0]); S.examQiL.push(pool[order[i]][1]); }
  S.examAnswers = {}; S.examPos = 0; S.examPicked = []; S.examMarked = []; S.showExamCard = false; S.showExamConfirm = false;
  let mins = parseInt(String(S.examTimeMin).trim(), 10); if (isNaN(mins) || mins <= 0) mins = 30;
  S.examLeft = mins * 60; S.examGraded = false; S.examMode = 2;
}
function finishExam() { if (S.examGraded) return; S.examChL.forEach((cc, pi) => { const qq = CHAPTERS[cc].questions[S.examQiL[pi]]; const pk = S.examAnswers[pi] || []; record(cc, S.examQiL[pi], isOk(qq, pk)); }); S.examGraded = true; }
function finishExamUi() { if (S.examMode !== 2) return; examSaveCurrent(); finishExam(); S.examMode = 3; }
function requestExamFinish() { examSaveCurrent(); if (S.examChL.length - examAnsweredCount() > 0) S.showExamConfirm = true; else finishExamUi(); }

// ================= 复习 =================
function dueCardsFor() {
  const now = nowMs();
  return CARDS.filter(c => {
    if (S.dueDeck === '今日所学') return S.todayLearned.includes(c.id);
    return (S.dueDeck === '全部' || c.deck === S.dueDeck) && (!S.reviewOnlyKey || c.isKey) && (c.next === 0 || c.next <= now);
  });
}
function selectableDecks() { const seen = []; CARDS.forEach(c => { if (!seen.includes(c.deck)) seen.push(c.deck); }); return seen; }
function quizPoolCards() { return CARDS.filter(c => S.selDecks.includes(c.deck) && (!S.quizOnlyKey || c.isKey)); }
function quizRangeSummary() { const all = selectableDecks(); if (!S.selDecks.length) return '未选牌组'; if (S.selDecks.length === all.length) return '全部牌组'; if (S.selDecks.length === 1) return S.selDecks[0]; return S.selDecks[0] + ' 等 ' + S.selDecks.length + ' 个牌组'; }
function startRandomQuiz() {
  const pool = quizPoolCards();
  if (!pool.length) { S.quizTip = '当前筛选下没有卡片，请调整范围。'; return; }
  const sh = shuffle(pool); const n = parseInt(S.quizCountN, 10); const fc = (!isNaN(n) && n > 0) ? Math.min(n, sh.length) : sh.length;
  S.quizCards = sh.slice(0, fc); S.quizPos = 0; S.quizFlip = false; S.quizTip = ''; S.quizRunning = true;
}

// ================= 药典 / 快快记 =================
function herbCards() { return CARDS.filter(c => HERB_DECK_ORDER.includes(c.deck)); }
function herbSearchResults() {
  const kw = (S.herbKw || '').trim().toLowerCase(); if (!kw) return [];
  const terms = kw.split(/\s+/).filter(Boolean);
  return herbCards().filter(c => { const hay = (c.tag + ' ' + c.question + ' ' + c.answer + ' ' + c.needling + ' ' + c.deck).toLowerCase(); return terms.every(t => hay.includes(t)); }).slice(0, 60);
}
function herbDeckList() { const hc = herbCards(); return HERB_DECK_ORDER.filter(d => hc.some(c => c.deck === d)); }
function similarHerbs(c) { const kws = ['清热','祛风','活血','化痰','止咳','利水','补气','止血','安神','解表','理气','温里','化湿','消食','平肝','收涩','止痛','解毒']; return herbCards().filter(it => it.id !== c.id && it.deck === c.deck && kws.some(kw => (c.answer || '').includes(kw) && (it.answer || '').includes(kw))).slice(0, 6); }
function quickMasteredCount(ci) { if (ci < 0 || ci >= QUICK.length) return 0; let n = 0; QUICK[ci].groups.forEach((g, gi) => { if (S.quickMastered.includes(ci + '|' + gi)) n++; }); return n; }
function quickTotalGroups() { return QUICK.reduce((a, ch) => a + ch.groups.length, 0); }
function quickGroupHasTips(g) { return g.paragraphs.some(p => p.kind === 'tip' && p.text); }
function isQuickMastered(ci, gi) { return S.quickMastered.includes(ci + '|' + gi); }
function toggleQuickMastered(ci, gi) { const k = ci + '|' + gi; S.quickMastered = S.quickMastered.includes(k) ? S.quickMastered.filter(x => x !== k) : S.quickMastered.concat([k]); saveV10Settings(); }
function startQuickPractice() {
  const all = [], un = [];
  QUICK.forEach((ch, ci) => ch.groups.forEach((g, gi) => { all.push([ci, gi]); if (!S.quickMastered.includes(ci + '|' + gi)) un.push([ci, gi]); }));
  const pool = un.length ? un : all; if (!pool.length) return;
  const nx = pool[Math.floor(Math.random() * pool.length)];
  S.quickPickCi = nx[0]; S.quickPickGi = nx[1]; S.quickPickShow = false; S.quickPickKey = nx[0] + '-' + nx[1] + '-' + nowMs();
  S.quickKw = ''; S.herbViewMode = 'quick'; S.quickChapterIdx = -1; saveV10Settings();
}
function groupSpeech(g) { return g.paragraphs.map(p => p.kind === 'tip' ? '口诀：' + p.text : p.text).join(' '); }

// ================= 我的 / 报告 / 导入 =================
function parseDay(s) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim()); if (!m) return null; const y = +m[1], mo = +m[2], da = +m[3]; const d = new Date(y, mo - 1, da); if (isNaN(d.getTime())) return null; if (d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== da) return null; d.setHours(0, 0, 0, 0); return d; }
function daysToDate(s) { const d = parseDay(s); if (!d) return null; const a = new Date(); a.setHours(0, 0, 0, 0); const b = new Date(d); b.setHours(0, 0, 0, 0); return Math.round((b.getTime() - a.getTime()) / 86400000); }
function examCountdown() { if (!S.examDateSaved) return ''; const d = daysToDate(S.examDateSaved); if (d === null) return ''; if (d > 0) return '距考试 ' + d + ' 天'; if (d === 0) return '今天考试'; return '考试已过 ' + (-d) + ' 天'; }
function chapAttempts(ci) { const ch = CHAPTERS[ci]; if (!ch) return 0; let n = 0; ch.questions.forEach((q, i) => { const w = S.wrongObj[ci + '|' + i]; if (w) n += w.attempts || 0; }); return n; }
function chapCorrect(ci) { const ch = CHAPTERS[ci]; if (!ch) return 0; let n = 0; ch.questions.forEach((q, i) => { const w = S.wrongObj[ci + '|' + i]; if (w) n += w.correct || 0; }); return n; }
function chapAcc(ci) { const a = chapAttempts(ci); return a > 0 ? Math.floor(chapCorrect(ci) * 100 / a) : 0; }
function weakList() { return CHAPTERS.map((c, i) => i).filter(i => chapAttempts(i) >= 10 && chapAcc(i) < 70).sort((a, b) => chapAcc(a) - chapAcc(b)); }
function reportToday() { return S.studyDaily[todayStr()] || 0; }
function dueCountAll() { const now = nowMs(); return CARDS.filter(c => c.deck !== '__none__' && (c.next === 0 || c.next <= now)).length; }
function pctText() { let att = 0, cor = 0; Object.keys(S.wrongObj).forEach(k => { att += S.wrongObj[k].attempts || 0; cor += S.wrongObj[k].correct || 0; }); const p = att > 0 ? Math.round(cor * 1000 / att) / 10 : 0; return p === Math.round(p) ? String(Math.round(p)) : String(p); }
function handleBatchImport() {
  const lines = (S.importText || '').split('\n'); const nc = CARDS.slice(); let added = 0; const now = nowMs();
  lines.forEach((ln, i) => {
    const line = ln.trim(); if (!line) return;
    const parts = line.replace(/｜/g, '|').split('|');
    if (parts.length >= 2) { const q = parts[0].trim(), a = parts[1].trim(), n = parts.length >= 3 ? parts[2].trim() : ''; if (q && a) { nc.push({ id: now + '_' + i, deck: (S.importDeck || '').trim() || '未分类', tag: (S.importTag || '').trim() || '知识点', question: q, answer: a, needling: n, isKey: !!S.importAsKey, level: 0, next: now }); added++; } }
  });
  if (added > 0) { CARDS = nc; persistCards(); S.importText = ''; S.importTip = '已导入 ' + added + ' 张新卡片'; }
  else S.importTip = '格式提示：每行输入“问题|答案|刺法(选填)”';
}

// ================= 云同步 =================
function pwdHashOf(pw) { let h = 5381; const s = 'nzy-cloud-' + pw; for (let i = 0; i < s.length; i++) { h = ((h * 33) + s.charCodeAt(i)) & 0xFFFFFFFF; } return (h >>> 0).toString(36); }
function pwdHashOld(pw) { let h = 5381; const s = 'nzy-cloud-' + pw; for (let i = 0; i < s.length; i++) { h = ((h * 33) + s.charCodeAt(i)) & 0x7FFFFFFF; } return (h >>> 0).toString(36); }
function makeCloudPayload(withNext) {
  const tt = todayStr(); const wb = [];
  Object.keys(S.wrongObj).forEach(k => { const v = S.wrongObj[k]; let ds; if (v.todayDate === tt) ds = 'T'; else if ((v.todayDate || '').length === 10) ds = v.todayDate.slice(2).replace(/-/g, ''); else ds = v.todayDate || ''; wb.push(k + '=' + v.wrong + ',' + v.rightStreak + ',' + v.attempts + ',' + v.correct + ',' + v.todayCount + ',' + ds); });
  const states = [];
  CARDS.forEach(c => { if (c.level > 0 || c.isKey || c.next > 0) states.push(c.id + '=' + c.level + ',' + (c.isKey ? '1' : '0') + ',' + (withNext ? String(c.next) : '0')); });
  const p = { app: 'nzy-sync-v4', profile: { nickname: S.nickname, avatarText: S.avatarText, avatarBg: S.avatarBg, avatarUri: '', totalReviews: S.totalReviews, todayReviews: S.todayReviews, streakDays: S.streakDays, lastStudyDate: S.lastStudyDate }, wrongCompact: wb.join(';'), quizProgress: S.qCh + ':' + S.qIdx, cardStates: states.join(';'), todayLearnedIds: S.todayLearned };
  let out = JSON.stringify(p);
  if (out.length > 30000 && withNext) out = makeCloudPayload(false);
  return out;
}
function importCloudPayload(rawIn) {
  try {
    const data = JSON.parse(rawIn);
    const wc = data.wrongCompact || '';
    if (wc) {
      const wb = {}; const tt = todayStr();
      wc.split(';').forEach(ent => {
        if (!ent) return; const eq = ent.indexOf('='); if (eq < 0) return;
        const f = ent.slice(eq + 1).split(','); const ds0 = f[5] || ''; let ds;
        if (ds0 === 'T') ds = tt; else if (ds0.length === 6 && !ds0.includes('-')) ds = '20' + ds0.slice(0, 2) + '-' + ds0.slice(2, 4) + '-' + ds0.slice(4, 6); else ds = ds0;
        const iv = (i) => parseInt(f[i] || '0', 10) || 0;
        wb[ent.slice(0, eq)] = { wrong: iv(0), rightStreak: iv(1), attempts: iv(2), correct: iv(3), todayCount: iv(4), todayDate: ds };
      });
      S.wrongObj = wb; saveWrong();
    }
    const cs = data.cardStates || ''; const stateMap = {};
    if (cs) {
      cs.split(';').forEach(ent => {
        if (!ent) return; const eq = ent.indexOf('=');
        if (eq > 0) { const f = ent.slice(eq + 1).split(','); stateMap[ent.slice(0, eq)] = [parseInt(f[0] || '0', 10) || 0, f[1] === '1', parseInt(f[2] || '0', 10) || 0]; }
        else { const bar = ent.indexOf('|'); if (bar > 2) { const head = ent.slice(0, bar); let idPart = '', lvPart = ''; const matched = CARDS.find(c => head.startsWith(c.id) && head.length === c.id.length + 2); if (matched) { idPart = matched.id; lvPart = head.charAt(matched.id.length); } else { let idEnd = head.length - 1; while (idEnd > 0 && /[0-9]/.test(head.charAt(idEnd - 1))) idEnd--; idPart = head.slice(0, idEnd); lvPart = head.slice(idEnd, head.length - 1); } stateMap[idPart] = [parseInt(lvPart, 10) || 0, head.charAt(head.length - 1) === '1', parseInt(ent.slice(bar + 1), 10) || 0]; } }
      });
    }
    if (Object.keys(stateMap).length) {
      CARDS.forEach(c => { const st = stateMap[c.id]; if (st) { c.isKey = st[1]; c.level = st[0]; c.next = st[2]; } });
      persistCards();
    }
    if (data.profile && data.profile.nickname != null) {
      const po = data.profile;
      S.nickname = po.nickname || S.nickname; S.avatarText = po.avatarText || S.avatarText; if (typeof po.avatarBg === 'number') S.avatarBg = po.avatarBg;
      S.totalReviews = po.totalReviews || 0; S.todayReviews = po.todayReviews || 0; S.streakDays = po.streakDays || 0; S.lastStudyDate = po.lastStudyDate || '';
    }
    if (Array.isArray(data.todayLearnedIds)) { S.todayLearned = data.todayLearnedIds.slice(); LS.set('todaylearned', S.todayLearned.join(',')); }
    if (data.quizProgress) { const p2 = String(data.quizProgress).split(':'); if (p2.length >= 2) { const ci = parseInt(p2[0], 10), qi = parseInt(p2[1], 10); if (!isNaN(ci) && !isNaN(qi) && ci >= 0 && ci < CHAPTERS.length) { S.qCh = ci; S.qIdx = clamp(qi, 0, Math.max(CHAPTERS[ci].questions.length - 1, 0)); saveProgress(); } } }
    saveProfile();
    let msg = '导入成功：已恢复错题本、练习进度、卡片进度与个人资料';
    if (data.avatarImgB64) msg += restoreAvatarFromB64(data.avatarImgB64);
    return msg;
  } catch (e) { return '导入失败：云端记录格式不正确，请重新上传一次'; }
}
function makeBackupJson() { return JSON.stringify({ app: 'herb-study-backup-v2', exportedAt: String(nowMs()), wrongBook: wrongRaw(), quizProgress: S.qCh + ':' + S.qIdx, profile: { nickname: S.nickname, avatarText: S.avatarText, avatarBg: S.avatarBg, avatarUri: '', totalReviews: S.totalReviews, todayReviews: S.todayReviews, streakDays: S.streakDays, lastStudyDate: S.lastStudyDate }, cards: CARDS, todayLearnedIds: S.todayLearned }); }
function importBackupJson(rawIn) {
  try {
    const data = JSON.parse(rawIn);
    if (data.wrongBook) { const raw = typeof data.wrongBook === 'string' ? data.wrongBook : JSON.stringify(data.wrongBook); if (raw && raw !== '{}') { try { S.wrongObj = JSON.parse(raw); saveWrong(); } catch (e) {} } }
    if (data.profile && data.profile.nickname != null) { const po = data.profile; S.nickname = po.nickname || S.nickname; S.avatarText = po.avatarText || S.avatarText; if (typeof po.avatarBg === 'number') S.avatarBg = po.avatarBg; S.totalReviews = po.totalReviews || 0; S.todayReviews = po.todayReviews || 0; S.streakDays = po.streakDays || 0; S.lastStudyDate = po.lastStudyDate || ''; saveProfile(); }
    if (Array.isArray(data.cards) && data.cards.length) { CARDS = data.cards.map(o => ({ id: o.id || '', deck: o.deck || '', tag: o.tag || '', question: o.question || '', answer: o.answer || '', needling: o.needling || '', isKey: !!o.isKey, level: o.level || 0, next: o.next || o.nextReviewTime || 0 })); persistCards(); }
    if (Array.isArray(data.todayLearnedIds)) { S.todayLearned = data.todayLearnedIds.slice(); LS.set('todaylearned', S.todayLearned.join(',')); }
    if (data.quizProgress) { const p2 = String(data.quizProgress).split(':'); if (p2.length >= 2) { const ci = parseInt(p2[0], 10), qi = parseInt(p2[1], 10); if (!isNaN(ci) && !isNaN(qi) && ci >= 0 && ci < CHAPTERS.length) { S.qCh = ci; S.qIdx = clamp(qi, 0, Math.max(CHAPTERS[ci].questions.length - 1, 0)); saveProgress(); } } }
    return '导入成功：已恢复错题本、练习进度、卡片进度与个人资料';
  } catch (e) { return '导入失败：JSON格式不正确，请粘贴完整备份文本'; }
}
function restoreAvatarFromB64(b64) {
  try {
    if (!b64) return '';
    S.avatarData = 'data:image/jpeg;base64,' + b64; S.avatarImgB64 = b64; S.avatarUri = 'photo'; LS.set('avatardata', S.avatarData); saveProfile(); saveCloudConfig();
    return '（照片头像已还原）';
  } catch (e) { return '（头像还原失败）'; }
}
async function cloudHttp(method, urlStr, body) {
  const opt = { method, headers: { 'Content-Type': 'application/json' }, cache: 'no-store' };
  if (body != null) opt.body = body;
  const r = await fetch(urlStr, opt);
  const text = await r.text();
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return text;
}
function jObj(text) { try { return JSON.parse(text) || {}; } catch (e) { return {}; } }
async function cloudRegister() {
  if (S.cloudBusy) return;
  const acc = (S.cloudAccount || '').trim().toLowerCase(), pw = S.cloudPwd || '';
  if (acc.length < 3) { S.cloudLoginTip = '账号至少3个字符（如手机号、学号或英文名）'; render(); return; }
  if (pw.length < 6) { S.cloudLoginTip = '密码至少6位，请重新输入'; render(); return; }
  S.cloudBusy = true; S.cloudLoginTip = '正在注册…'; render();
  try {
    ensureAvatarB64();
    const key = encodeURIComponent(CLOUD_KEY_BUILTIN);
    const reg = jObj(await cloudHttp('GET', CLOUD_REGISTRY_URL, null));
    const accounts = reg.accounts || {};
    if (accounts[acc]) { S.cloudLoginTip = '这个账号已被注册，请改用「登录」'; S.cloudBusy = false; render(); return; }
    const created = jObj(await cloudHttp('POST', 'https://api.jsonstorage.net/v1/json?apiKey=' + key, makeCloudPayload(true)));
    const uri = created.uri || '';
    if (!uri) { S.cloudLoginTip = '注册失败：云端未返回记录，请重试'; S.cloudBusy = false; render(); return; }
    let avUri = '';
    if (S.avatarImgB64) { try { const av = JSON.stringify({ app: 'nzy-avatar-v1', avatarImgB64: S.avatarImgB64, updatedAt: new Date().toString() }); const cav = jObj(await cloudHttp('POST', 'https://api.jsonstorage.net/v1/json?apiKey=' + key, av)); avUri = cav.uri || ''; } catch (e2) { avUri = ''; } }
    S.cloudAvatarUrl = avUri; S.cloudUrl = uri; S.cloudAccount = acc; S.cloudLoggedIn = true;
    const entry = { uri: uri, pwdHash: pwdHashOf(pw) }; if (avUri) entry.avatarUri = avUri; accounts[acc] = entry; reg.accounts = accounts;
    await cloudHttp('PUT', CLOUD_REGISTRY_URL + '?apiKey=' + key, JSON.stringify(reg)); saveCloudConfig();
    S.cloudLoginTip = '注册成功 ✓ 已为你生成专属云记录，当前学习记录已上传。以后删App重装，登录同一账号就能找回。';
  } catch (e) { S.cloudLoginTip = '注册失败：网络或云端异常，请检查网络后重试'; }
  S.cloudBusy = false; render();
}
async function cloudLogin() {
  if (S.cloudBusy) return;
  const acc = (S.cloudAccount || '').trim().toLowerCase(), pw = S.cloudPwd || '';
  if (acc.length < 3) { S.cloudLoginTip = '请输入账号'; render(); return; }
  if (!pw) { S.cloudLoginTip = '请输入密码'; render(); return; }
  S.cloudBusy = true; S.cloudLoginTip = '正在登录…'; render();
  try {
    const reg = jObj(await cloudHttp('GET', CLOUD_REGISTRY_URL, null));
    const accounts = reg.accounts || {}; const entry = accounts[acc];
    if (!entry || !entry.uri) { S.cloudLoginTip = '没有这个账号，请先点「注册新账号」'; S.cloudBusy = false; render(); return; }
    const storedHash = entry.pwdHash || '';
    if (storedHash !== pwdHashOf(pw) && storedHash !== pwdHashOld(pw)) { S.cloudLoginTip = '密码不正确，请重新输入'; S.cloudBusy = false; render(); return; }
    if (storedHash === pwdHashOld(pw) && storedHash !== pwdHashOf(pw)) { try { const reg2 = jObj(await cloudHttp('GET', CLOUD_REGISTRY_URL, null)); const acc2 = reg2.accounts || {}; if (acc2[acc]) { acc2[acc].pwdHash = pwdHashOf(pw); reg2.accounts = acc2; await cloudHttp('PUT', CLOUD_REGISTRY_URL + '?apiKey=' + encodeURIComponent(CLOUD_KEY_BUILTIN), JSON.stringify(reg2)); } } catch (e3) {} }
    S.cloudUrl = entry.uri || ''; if (entry.avatarUri) S.cloudAvatarUrl = entry.avatarUri; S.cloudAccount = acc; S.cloudLoggedIn = true; saveCloudConfig();
    S.cloudLoginTip = '登录成功 ✓ 已找回你的专属云记录，现在点「从云端下载」即可恢复。';
  } catch (e) { S.cloudLoginTip = '登录失败：网络或云端异常，请检查网络后重试'; }
  S.cloudBusy = false; render();
}
function cloudLogout() { S.cloudLoggedIn = false; S.cloudAccount = ''; S.cloudPwd = ''; S.cloudUrl = ''; S.cloudAvatarUrl = ''; S.cloudLoginTip = '已退出登录。重新登录同一账号即可找回云记录。'; saveCloudConfig(); render(); }
async function verifyCloudAvatar(url) { try { const t = S.cloudAvatarUrl || url; const b = await cloudHttp('GET', t, null); return b.includes('nzy-avatar-v1') && b.includes('avatarImgB64'); } catch (e) { return false; } }
async function syncRegistryAvatarUrl() {
  try {
    const acc = (S.cloudAccount || '').trim().toLowerCase(); if (!acc || !S.cloudAvatarUrl) return;
    const key = encodeURIComponent(CLOUD_KEY_BUILTIN);
    const reg = jObj(await cloudHttp('GET', CLOUD_REGISTRY_URL, null)); const accounts = reg.accounts || {}; const entry = accounts[acc] || {};
    entry.avatarUri = S.cloudAvatarUrl; entry.uri = entry.uri || S.cloudUrl; entry.pwdHash = entry.pwdHash || pwdHashOf(S.cloudPwd || ''); accounts[acc] = entry; reg.accounts = accounts;
    const body = JSON.stringify(reg);
    for (let i = 0; i < 3; i++) { await cloudHttp('PUT', CLOUD_REGISTRY_URL + '?apiKey=' + key, body); const chk = await cloudHttp('GET', CLOUD_REGISTRY_URL, null); if (chk.includes(S.cloudAvatarUrl)) break; }
  } catch (e) {}
}
async function saveCloudAvatar() {
  if (!S.avatarImgB64) return false;
  try {
    const key = encodeURIComponent(CLOUD_KEY_BUILTIN);
    const body = JSON.stringify({ app: 'nzy-avatar-v1', avatarImgB64: S.avatarImgB64, updatedAt: new Date().toString() });
    if (!S.cloudAvatarUrl) { const created = jObj(await cloudHttp('POST', 'https://api.jsonstorage.net/v1/json?apiKey=' + key, body)); const uri2 = created.uri || ''; if (!uri2) return false; S.cloudAvatarUrl = uri2; saveCloudConfig(); await syncRegistryAvatarUrl(); }
    else await cloudHttp('PUT', S.cloudAvatarUrl + '?apiKey=' + key, body);
    return await verifyCloudAvatar(S.cloudAvatarUrl);
  } catch (e) { return false; }
}
async function restoreSeparateAvatar() {
  if (!S.cloudAvatarUrl) return '（云端暂时没有照片头像记录，请在原设备先上传一次）';
  let step = '读取云端头像';
  try { const body = await cloudHttp('GET', S.cloudAvatarUrl, null); const d = jObj(body); const b64 = d.avatarImgB64 || ''; if (!b64) return '（云端头像记录为空，请在原设备重新上传一次）'; step = '解码头像'; return restoreAvatarFromB64(b64); }
  catch (e) { return '（头像还原失败：卡在「' + step + '」，请把这句提示截图发我）'; }
}
async function cloudUpload() {
  if (S.cloudBusy) return;
  if (!S.cloudLoggedIn) { S.cloudTip = '请先登录或注册账号，再上传。账号能保证删App重装后找得回来。'; S.cloudLoginTip = S.cloudTip; render(); return; }
  S.cloudBusy = true; S.cloudTip = '正在上传学习记录到云端…'; render();
  try {
    ensureAvatarB64();
    const payload = makeCloudPayload(true); const key = encodeURIComponent(CLOUD_KEY_BUILTIN);
    let url = S.cloudUrl;
    if (!url) { const created = jObj(await cloudHttp('POST', 'https://api.jsonstorage.net/v1/json?apiKey=' + key, payload)); url = created.uri || ''; if (!url) { S.cloudTip = '上传失败：云端未返回链接，请重试'; S.cloudBusy = false; render(); return; } S.cloudUrl = url; saveCloudConfig(); }
    else { const sep = url.includes('?apiKey=') ? '&' : '?'; await cloudHttp('PUT', url + sep + 'apiKey=' + key, payload); }
    let avTip = '本次未带照片头像（当前不是照片头像或头像为空）';
    if (S.avatarImgB64) avTip = (await saveCloudAvatar()) ? '照片头像已确认传上云端' : '照片头像未确认传上云端，请把这句截图发我';
    S.cloudTip = '上传成功 ✓ 学习记录已存到你的云端（账号：' + S.cloudAccount + '）；' + avTip;
  } catch (e) { S.cloudTip = '上传失败：网络或云端异常，请检查网络后重试'; }
  S.cloudBusy = false; render();
}
async function cloudDownload() {
  if (S.cloudBusy) return;
  if (!S.cloudLoggedIn || !S.cloudUrl) { S.cloudTip = '请先登录账号再下载。登录成功后点「从云端下载」即可恢复。'; S.cloudLoginTip = S.cloudTip; render(); return; }
  S.cloudBusy = true; S.cloudTip = '正在从云端下载学习记录…'; render();
  try {
    const body = await cloudHttp('GET', S.cloudUrl, null);
    if (!body || body === '{}') S.cloudTip = '云端暂无记录，先点一次「上传到云端」';
    else { const tip = (body.includes('nzy-sync-v3') || body.includes('nzy-sync-v4')) ? importCloudPayload(body) : importBackupJson(body); let avMsg = ''; if (!(S.avatarData && S.avatarImgB64)) avMsg = await restoreSeparateAvatar(); S.cloudTip = '下载成功 ✓ ' + tip + avMsg; }
  } catch (e) { S.cloudTip = '下载失败：网络或云端异常，请检查网络后重试'; }
  S.cloudBusy = false; render();
}

// ---- 头像照片 base64（云同步用） ----
function ensureAvatarB64() {
  if (!S.avatarData) return;
  if (S.avatarImgB64) return;
  const b64 = S.avatarData.replace(/^data:image\/[a-zA-Z]+;base64,/, '');
  if (b64.length < 22000) { S.avatarImgB64 = b64; S.avatarTip = '头像读取成功：已带上照片（约' + Math.floor(b64.length / 1024) + 'KB），将随云端一起保存'; }
  else S.avatarTip = '头像读取失败：图片为空或过大，请重新选一次头像';
}
