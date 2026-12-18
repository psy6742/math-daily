/* 일일 연산 챌린지 v3 — 앱 로직 (보호자 모드 · 아이 모드 · 오답 정정) */
(function () {
  'use strict';
  var MD = window.MathDaily;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  // ---------- 교육과정 평탄화 ----------
  // 단원 표시: 교과서 단원 번호를 붙여 "6. 덧셈과 뺄셈(3)" 형태로 (보충학습은 번호 없이)
  function chLabelOf(ch) {
    if (!ch) return '';
    return (ch.no ? ch.no + '. ' : '') + (ch.title || '');
  }
  var FLAT = [];
  CURRICULUM.forEach(function (g) {
    g.chapters.forEach(function (ch) {
      ch.steps.forEach(function (st) {
        FLAT.push({ ci: FLAT.length, grade: g.grade, sem: g.sem, ch: ch.no, chTitle: ch.title, chLabel: chLabelOf(ch), no: st.no, title: st.title, ins: st.ins, gen: st.gen, p: st.p || {} });
      });
    });
  });
  function stepByCi(ci) { return FLAT[ci] || FLAT[0]; }
  function isGrid(st) { return st.gen === 'grid100'; }
  function isDrawClock(st) { return st.gen === 'clock' && st.p.mode === 'draw'; }
  function isVert(st) { return st.p && st.p.form === 'v'; }

  // ---------- 저장 ----------
  var STORE_KEY = 'mathDaily.v3';
  function defaultState() {
    return { mode: null, ci: 0, code: '', view: 'worksheet', records: {}, daily: null, history: {}, pin: '', recent: [] };
  }
  function loadState() {
    var s = defaultState();
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) { var d = JSON.parse(raw); if (d && typeof d === 'object') { for (var k in s) if (k in d) s[k] = d[k]; } }
      if (!raw) { // v2 기록은 최고 기록만 참고하지 않고 새로 시작
        localStorage.removeItem('mathDaily.v1');
      }
    } catch (e) { }
    if (typeof s.ci !== 'number' || s.ci < 0 || s.ci >= FLAT.length) s.ci = 0;
    if (!s.code || !MD.parseCode(s.code) || MD.parseCode(s.code).ci !== s.ci) s.code = MD.makeCode(s.ci);
    if (!s.records || typeof s.records !== 'object') s.records = {};
    if (!s.history || typeof s.history !== 'object') s.history = {};
    if (!Array.isArray(s.recent)) s.recent = [];
    if (s.mode !== 'parent' && s.mode !== 'kid') s.mode = (window.innerWidth >= 900 ? 'kid' : 'parent');
    return s;
  }
  var S = loadState();
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { } }
  save();

  function todayStr(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function fmtTime(ms) { ms = Math.max(0, Math.round(ms)); var m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000), t = Math.floor((ms % 1000) / 100); return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + t; }
  function fmtShort(ms) { ms = Math.max(0, Math.round(ms)); var m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000); return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0'); }
  function fmtBest(ms) { var sec = Math.max(1, Math.round(ms / 1000)); return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); }
  function dateKo(d) { d = d || new Date(); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + ['일', '월', '화', '수', '목', '금', '토'][d.getDay()] + '요일'; }

  // ---------- 문제지 ----------
  var wsCache = {};
  function getProbs(ci, code) {
    var key = ci + '|' + code;
    if (!wsCache[key]) { var st = stepByCi(ci); wsCache[key] = MD.genWorksheet(st.gen, code, st.p); }
    return wsCache[key];
  }
  function sizeClass(st) {
    if (isGrid(st)) return 'sz-l';
    if (st.gen === 'clock') return 'sz-l';
    var g = st.grade;
    if (g <= 2) return isVert(st) ? 'sz-l' : 'sz-xl';
    if (g === 3) return 'sz-m';
    if (g === 4) return 'sz-m';
    return 'sz-s';
  }
  function workLineCount(st) {
    if (isGrid(st) || st.gen === 'clock') return 0;
    if (!isVert(st)) return 0;
    return st.grade >= 4 ? 3 : 2;
  }
  function sheetHeadHTML(st, code) {
    return '<div class="ws-head">' +
      '<div class="ws-line1"><span class="ws-grade">' + st.grade + '학년 ' + (st.sem === 3 ? '보충학습' : st.sem + '학기') + '</span><span class="ws-sep">·</span><span class="ws-chapter">' + esc(st.chLabel) + '</span>' +
      '<span class="ws-code">No. <b>#' + code + '</b></span></div>' +
      '<div class="ws-line2"><span class="ws-step">' + st.no + ') ' + esc(st.title) + '</span></div>' +
      '<div class="ws-ins">' + esc(st.ins) + '</div>' +
      '</div>';
  }
  function nameRowHTML() {
    return '<div class="ws-name"><span class="nmk">이름</span><span class="nmv i1"></span>' +
      '<span class="nmk">날짜</span><span class="nmv i2"></span>' +
      '<span class="nmk">시간</span><span class="nmv i3"></span></div>';
  }
  function buildSheetHTML(probs, st, code) {
    if (isGrid(st)) {
      return sheetHeadHTML(st, code) + nameRowHTML() +
        '<div class="gridhead"><span class="gno">No. ________</span><span>월&nbsp;&nbsp;&nbsp;&nbsp;일&nbsp;&nbsp;&nbsp;&nbsp;(&nbsp;&nbsp;&nbsp;분&nbsp;&nbsp;&nbsp;초)</span></div>' +
        '<div class="gridbody">' + probs[0].html + '</div>';
    }
    var lines = 0; // 세로셈·나눗셈 아래 가로 점선(풀이 줄)은 인쇄하지 않는다
    var items = probs.map(function (p, i) {
      var wl = '';
      return '<div class="ws-item"><div class="ws-num">' + (i + 1) + '</div><div class="ws-body">' + p.html + wl + '</div></div>';
    }).join('');
    return sheetHeadHTML(st, code) + nameRowHTML() + '<div class="ws-grid">' + items + '</div>';
  }
  function setPageStyle(landscape) {
    var ps = document.getElementById('printPageStyle');
    if (!ps) { ps = document.createElement('style'); ps.id = 'printPageStyle'; document.head.appendChild(ps); }
    ps.textContent = landscape ? '@page{size:A4 landscape;margin:9mm 10mm}' : '@page{size:A4 portrait;margin:10mm 11mm}';
  }
  function updatePrintSheet() {
    var st = stepByCi(S.ci);
    var ps = $('#printSheet');
    ps.className = 'sheet ' + sizeClass(st) + (isGrid(st) ? ' gridsheet' : '') + (st.gen === 'divShare' ? ' longstep' : '');
    ps.innerHTML = buildSheetHTML(getProbs(S.ci, S.code), st, S.code);
    document.body.classList.toggle('gridmode', isGrid(st));
    setPageStyle(isGrid(st));
  }
  function doPrint() { updatePrintSheet(); window.print(); }

  // ---------- 토스트 / 모달 ----------
  var toastTimer = null;
  function showToast(msg) {
    var t = $('#toast'); if (!t) return; t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 1900);
  }
  function closeModal() { $('#modalRoot').innerHTML = ''; }
  function openModal(inner, centered) {
    $('#modalRoot').innerHTML = '<div class="modal-back"' + (centered ? ' style="align-items:center"' : '') + '><div class="modal' + (centered ? ' gate' : '') + '">' + inner + '</div></div>';
    var back = $('#modalRoot .modal-back');
    back.addEventListener('mousedown', function (e) { if (e.target === back) closeModal(); });
  }

  // 보호자 모드 전환은 아이 모드의 '보호자' 버튼으로 바로 이동해요 (인증·PIN 없음)

  // =========================================================
  //  보호자 모드
  // =========================================================
  var ansErr = '';
  function parentHead() {
    return '<header class="ph-head"><div class="brand"><img class="logo" src="assets/icon-180.png" alt=""><div><strong>일일 연산 챌린지</strong><span>초등 1~6학년 · 10문제</span></div></div>' +
      '<div class="head-right"><button class="modebtn" id="btnKidMode">🎒 아이 모드</button><button class="iconbtn" id="btnSettings" aria-label="설정">⚙️</button></div></header>';
  }
  function worksheetViewHTML(st, probs) {
    var sheet = buildSheetHTML(probs, st, S.code);
    var cnt = isGrid(st) ? '10×10칸 1세트 · A4 가로 한 장' : '10문제 · A4 한 장';
    return '<div class="ph-body">' +
      '<section class="selbar">' +
      '<div class="sb-top"><span class="sg"><b>' + st.grade + '학년 ' + (st.sem === 3 ? '보충학습' : st.sem + '학기') + '</b> · ' + esc(st.chLabel) + '</span>' +
      '<button class="chgbtn" id="btnPick">바꾸기 <span>▾</span></button></div>' +
      '<div class="st"><em>' + st.no + ')</em>' + esc(st.title) + '</div>' +
      '<div class="si">' + esc(st.ins) + '</div>' +
      '</section>' +
      '<section class="card paper-card">' +
      '<div class="pc-head"><span class="setno">#' + S.code + '</span><span class="meta">' + cnt + '</span><button class="smallbtn" id="btnNewCode">🔄 다른 문제지</button></div>' +
      '<div class="paper-shell"><div class="sheet preview-sheet ' + sizeClass(st) + (isGrid(st) ? ' gridsheet' : '') + (st.gen === 'divShare' ? ' longstep' : '') + '" id="sheetPreview">' + sheet + '</div></div>' +
      '<div class="actions"><button class="btn-primary" id="btnPrint">🖨️ 문제지만 출력하기</button><button class="btn-secondary" id="btnAnswer">✅ 폰에서 정답 확인</button></div>' +
      '<div class="printnote"><span>답 자리는 인쇄용으로 깨끗하게 비워 둬요 · 정답지·풀이는 인쇄되지 않아요</span><span>예전 문제지는 번호 <b>#' + S.code + '</b>로 찾을 수 있어요</span></div>' +
      '</section></div>';
  }

  // ---------- 단계 선택 시트 ----------
  var pk = null;
  function openPickerSheet() {
    var st = stepByCi(S.ci);
    pk = { grade: st.grade, sem: st.sem, ch: st.ch };
    renderPickerSheet();
  }
  function semestersOf(grade) {
    var out = [];
    CURRICULUM.forEach(function (g) { if (g.grade === grade) out.push(g.sem); });
    return out.sort();
  }
  function semLabel(s) { return s === 3 ? '보충' : s + '학기'; }
  function renderPickerSheet() {
    var grades = [1, 2, 3, 4, 5, 6].map(function (g) { return '<button class="chip' + (g === pk.grade ? ' on' : '') + '" data-pg="' + g + '">' + g + '학년</button>'; }).join('');
    var sems = semestersOf(pk.grade);
    if (sems.indexOf(pk.sem) < 0) pk.sem = sems[0];
    var semHTML = sems.map(function (s) { return '<button class="' + (s === pk.sem ? 'on' : '') + '" data-ps="' + s + '">' + semLabel(s) + '</button>'; }).join('');
    var grp = CURRICULUM.filter(function (g) { return g.grade === pk.grade && g.sem === pk.sem; })[0];
    var chs = grp ? grp.chapters : [];
    if (chs.length && !chs.some(function (c) { return c.no === pk.ch; })) pk.ch = chs[0].no;
    var chHTML = chs.map(function (c) { return '<button class="chip soft' + (c.no === pk.ch ? ' on' : '') + '" data-pc="' + c.no + '">' + esc(chLabelOf(c)) + '</button>'; }).join('');
    var ch = chs.filter(function (c) { return c.no === pk.ch; })[0] || chs[0];
    var rows = (ch ? ch.steps : []).map(function (s) {
      var ci = FLAT.map(function (f) { return f; }).filter(function (f) { return f.grade === pk.grade && f.sem === pk.sem && f.ch === ch.no && f.no === s.no; })[0];
      var idx = ci ? ci.ci : 0;
      var on = idx === S.ci;
      return '<button class="strow' + (on ? ' on' : '') + '" data-pci="' + idx + '"><span class="n">' + s.no + '</span><span class="tt">' + esc(s.title) + '</span><span class="ck">' + (on ? '✓ 지금 단계' : '›') + '</span></button>';
    }).join('');
    openModal(
      '<div class="sm-grab"></div>' +
      '<div class="sm-head"><h3>단계 바꾸기</h3><button class="sm-close" id="pkClose">✕</button></div>' +
      '<div class="sm-body">' +
      '<div class="sm-sec"><div class="lbl">학년</div><div class="chips g6">' + grades + '</div></div>' +
      '<div class="sm-sec"><div class="lbl">학기</div><div class="seg2">' + semHTML + '</div></div>' +
      '<div class="sm-sec"><div class="lbl">단원</div><div class="chips wrap">' + chHTML + '</div></div>' +
      '<div class="sm-sec"><div class="lbl">세부 유형 <em>' + (ch ? ch.steps.length : 0) + '개 · 고르면 바로 바뀌어요</em></div><div class="steps-list">' + rows + '</div></div>' +
      '</div>' +
      '<div class="sm-foot"><span class="note">바꾸면 새 문제지 번호로 새 문제가 만들어져요.</span><button class="btn" id="pkCancel">닫기</button></div>'
    );
    var centered = S.mode === 'kid' && window.innerWidth >= 900;
    var mEl = $('#modalRoot .modal'); if (mEl) { mEl.classList.add('sheet-modal'); if (centered) mEl.classList.add('center'); }
    var back = $('#modalRoot .modal-back'); if (back) { back.classList.add('sheetback'); if (centered) back.classList.add('center'); }
    $('#pkClose').addEventListener('click', closeModal);
    $('#pkCancel').addEventListener('click', closeModal);
    $$('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { pk.grade = +b.getAttribute('data-pg'); pk.sem = semestersOf(pk.grade)[0]; renderPickerSheet(); }); });
    $$('[data-ps]').forEach(function (b) { b.addEventListener('click', function () { pk.sem = +b.getAttribute('data-ps'); renderPickerSheet(); }); });
    $$('[data-pc]').forEach(function (b) { b.addEventListener('click', function () { pk.ch = +b.getAttribute('data-pc'); renderPickerSheet(); }); });
    $$('[data-pci]').forEach(function (b) { b.addEventListener('click', function () { selectCi(+b.getAttribute('data-pci')); }); });
  }
  function answeredProblemHTML(p) {
    var html = String(p.html), ans = p.ans || {};
    if (ans.ui && ans.ui.kind === 'fracs') {
      var parts = ans.parts || [], j = 0;
      return html.replace(/<span class="fracslot"><\/span>/g, function () {
        var v = parts[j++]; return '<span class="ans frans">' + (v != null ? v : esc(ans.html || '')) + '</span>';
      });
    }
    if (ans.ui && ans.ui.kind === 'vdiv') {
      return html.replace('<span class="vdivslot"></span>', '<span class="ans vans">' + esc(ans.html || '') + '</span>');
    }
    if (ans.ui && ans.ui.kind === 'boxes' && ans.parts && ans.parts.length) {
      var k = 0;
      return html.replace(/<span class="blank[^"]*"[^>]*><\/span>/g, function () {
        var v = ans.parts[k++]; return '<span class="ans">' + (v != null ? v : '') + '</span>';
      });
    }
    return MD.withAnswer(html, ans.html || '');
  }
  function answerViewHTML() {
    var st = stepByCi(S.ci), probs = getProbs(S.ci, S.code);
    var rows = probs.map(function (p, i) {
      return '<div class="ans-item"><div class="ans-no">' + (i + 1) + '</div><div class="ans-body"><div class="ans-q">' + answeredProblemHTML(p) + '</div><div class="ans-s">풀이: ' + esc(p.sol) + '</div></div></div>';
    }).join('');
    var recent = (S.recent || []).slice(0, 8).map(function (r) {
      return '<button class="rc' + (r.code === S.code ? ' on' : '') + '" data-recent="' + r.code + '">#' + r.code + '</button>';
    }).join('');
    return '<div class="ph-body">' +
      '<div class="ans-head"><button class="backbtn" id="btnBackSheet">← 문제지로</button><span class="badge-only">🔒 폰에서만 · 인쇄 안 됨</span></div>' +
      '<div class="card"><div class="lbl" style="padding:10px 12px 0">문제지 번호로 정답 찾기</div>' +
      '<div class="codebox"><input id="codeInput" maxlength="7" value="' + S.code + '" placeholder="#XXXXXXX" autocapitalize="characters" autocomplete="off" spellcheck="false"><button id="btnLoadCode">확인</button></div>' +
      (ansErr ? '<div class="codeerr">' + esc(ansErr) + '</div>' : '') +
      (recent ? '<div class="recent"><span style="font-size:10.5px;color:var(--ink3);align-self:center;font-weight:700">최근 문제지</span>' + recent + '</div>' : '') +
      '</div>' +
      '<div class="card" style="padding:12px 12px 4px">' +
      '<div class="pc-head"><span class="setno">#' + S.code + '</span><span class="meta">' + st.grade + '학년 ' + (st.sem === 3 ? '보충' : st.sem + '학기') + ' · ' + esc(st.chLabel) + ' · ' + st.no + ') ' + esc(st.title) + '</span></div>' +
      '<div class="ans-info">' + (isGrid(st) ? '표 전체의 정답이에요.' : '1~10번 정답과 풀이예요.') + ' 이 화면은 종이로 인쇄되지 않아요.</div>' +
      '<div class="ans-list">' + rows + '</div></div></div>';
  }
  function renderParent() {
    var st = stepByCi(S.ci);
    var probs = getProbs(S.ci, S.code);
    $('#app').innerHTML = '<div id="screenParent">' + parentHead() + (S.view === 'answer' ? answerViewHTML() : worksheetViewHTML(st, probs)) + '</div>';
    bindParent();
  }
  function selectCi(ci) {
    if (S.mode === 'kid') {
      if (ci === S.ci) { closeModal(); return; }
      stopKidTimer();
      recordDailyHistory();
      S.ci = ci; S.code = MD.makeCode(ci); S.view = 'worksheet'; ansErr = ''; S.daily = null;
      kid.phase = 'ready'; kid.res = null; kid.problems = []; kid.paused = false; kid.done = []; kid.editing = false; kid.returnTo = null;
      save(); closeModal(); render(); return;
    }
    S.ci = ci; S.code = MD.makeCode(ci); S.view = 'worksheet'; ansErr = ''; save(); closeModal(); render();
  }
  function loadCode(raw) {
    var p = MD.parseCode(raw);
    if (!p || p.ci >= FLAT.length) { ansErr = '문제지 번호가 올바르지 않아요. 7자리 숫자·영문 (예: #7K4F9Q2)'; render(); return false; }
    ansErr = '';
    S.ci = p.ci; S.code = p.code;
    S.recent = [{ code: p.code, ci: p.ci }].concat((S.recent || []).filter(function (r) { return r.code !== p.code; })).slice(0, 8);
    save(); render(); return true;
  }
  function bindParent() {
    var bPick = $('#btnPick'); if (bPick) bPick.addEventListener('click', openPickerSheet);
    var bNew = $('#btnNewCode'); if (bNew) bNew.addEventListener('click', function () { S.code = MD.makeCode(S.ci); ansErr = ''; save(); render(); showToast('새 문제지를 만들었어요'); });
    var bPrint = $('#btnPrint'); if (bPrint) bPrint.addEventListener('click', doPrint);
    var bAns = $('#btnAnswer'); if (bAns) bAns.addEventListener('click', function () { S.view = 'answer'; ansErr = ''; save(); render(); });
    var bBack = $('#btnBackSheet'); if (bBack) bBack.addEventListener('click', function () { S.view = 'worksheet'; ansErr = ''; save(); render(); });
    var bLoad = $('#btnLoadCode'); if (bLoad) bLoad.addEventListener('click', function () { loadCode($('#codeInput').value); });
    var cIn = $('#codeInput'); if (cIn) {
      cIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') loadCode(cIn.value); });
      cIn.addEventListener('input', function () { cIn.value = cIn.value.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 7); });
    }
    $$('[data-recent]').forEach(function (b) { b.addEventListener('click', function () { loadCode(b.getAttribute('data-recent')); }); });
    var bSet = $('#btnSettings'); if (bSet) bSet.addEventListener('click', openSettings);
    var bKid = $('#btnKidMode'); if (bKid) bKid.addEventListener('click', function () { enterKidMode(); });
  }

  // ---------- 설정 ----------
  function openSettings() {
    openModal(
      '<h3>보호자 설정 <button class="close" id="setClose">✕</button></h3>' +
      '<div class="set-block"><h4>💾 기록 백업 (내보내기 · 불러오기)</h4><p>최고 기록과 오늘의 도전 상황만 들어 있어요. 이름·전화번호 같은 개인정보는 아무것도 저장하지 않아요.</p>' +
      '<div class="set-row"><button class="sbtn green" id="btnExport">⬇️ 내보내기</button><button class="sbtn" id="btnImport">⬆️ 불러오기</button><input type="file" id="importFile" accept=".json,application/json,text/plain" hidden></div></div>' +
      '<div class="set-block"><h4>🎒 오늘의 도전</h4><p>아이의 오늘 도전 기록(차수·결과)을 처음부터 다시 시작하게 해요. 단계별 최고 기록은 그대로 남아요.</p>' +
      '<div class="set-row"><button class="sbtn" id="btnResetDaily">오늘의 도전 초기화</button><button class="sbtn primary" id="btnGoKid">🎒 아이 모드로 전환</button></div></div>' +
      '<div style="font-size:10.5px;color:var(--ink3);line-height:1.5;padding:0 2px">일일 연산 챌린지 v3.5 · 기기 localStorage에만 저장 · 서버로 보내는 정보 없음 · 아이 모드의 ⚙️ 설정 버튼은 바로 전환돼요</div>'
    );
    $('#setClose').addEventListener('click', closeModal);
    $('#btnExport').addEventListener('click', exportData);
    $('#btnImport').addEventListener('click', function () { $('#importFile').click(); });
    $('#importFile').addEventListener('change', function (e) { var f = e.target.files && e.target.files[0]; if (!f) return; var rd = new FileReader(); rd.onload = function () { importData(String(rd.result || '')); }; rd.readAsText(f); });
    $('#btnResetDaily').addEventListener('click', function () { if (S.history) delete S.history[todayStr()]; S.daily = null; save(); closeModal(); showToast('오늘의 도전을 초기화했어요'); if (S.mode === 'kid') { stopKidTimer(); kid.phase = 'ready'; render(); } });
    $('#btnGoKid').addEventListener('click', function () { closeModal(); enterKidMode(); });
  }
  function exportData() {
    var payload = { app: 'math-daily', version: 3, exportedAt: new Date().toISOString(), data: S };
    try {
      var blob = new Blob([JSON.stringify(payload, null, 1)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a'); a.href = url; a.download = 'math-daily-backup-' + todayStr().replace(/-/g, '') + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      showToast('기록 파일을 내려받았어요');
    } catch (e) { showToast('내보내기에 실패했어요'); }
  }
  function importData(text) {
    var obj;
    try { obj = JSON.parse(text); } catch (e) { showToast('파일을 읽을 수 없어요 (JSON 아님)'); return; }
    var d = obj && obj.data ? obj.data : obj;
    if (!d || typeof d !== 'object' || !('records' in d || 'ci' in d || 'daily' in d)) { showToast('일일 연산 기록 파일이 아니에요'); return; }
    if (!window.confirm('지금 기기의 기록을 가져온 기록으로 덮어쓸까요?')) return;
    var ns = defaultState();
    for (var k in ns) if (k in d) ns[k] = d[k];
    if (typeof ns.ci !== 'number' || ns.ci < 0 || ns.ci >= FLAT.length) ns.ci = 0;
    if (!ns.code || !MD.parseCode(ns.code) || MD.parseCode(ns.code).ci !== ns.ci) ns.code = MD.makeCode(ns.ci);
    if (typeof ns.pin !== 'string') ns.pin = '';
    if (!ns.records || typeof ns.records !== 'object') ns.records = {};
    if (!ns.history || typeof ns.history !== 'object') ns.history = {};
    if (!Array.isArray(ns.recent)) ns.recent = [];
    if (ns.mode !== 'parent' && ns.mode !== 'kid') ns.mode = S.mode;
    ns.view = 'worksheet';
    S = ns; wsCache = {}; save(); closeModal(); showToast('기록을 불러왔어요'); render();
  }

  // =========================================================
  //  아이 모드
  // =========================================================
  // =========================================================
  //  아이 모드
  // =========================================================
  var kid = {
    phase: 'ready', cur: 0, problems: [], entries: [], timerStart: 0, timerId: null, pen: false,
    grid: null, gridSel: -1, clock: null, clockTouched: false, clockAnswers: [], clockDrafts: [], res: null,
    done: [], editing: false, returnTo: null, paused: false, pausedElapsed: 0
  };
  var calView = null;
  function resetCalView() { var n = new Date(); calView = new Date(n.getFullYear(), n.getMonth(), 1); }
  function kidDoneCount() { var n = 0; for (var i = 0; i < 10; i++) if (kid.done && kid.done[i]) n++; return n; }
  function firstUnsolved() { for (var i = 0; i < 10; i++) if (!(kid.done && kid.done[i])) return i; return -1; }
  function elapsedNow() { return kid.paused ? Math.max(0, kid.pausedElapsed) : Math.max(0, performance.now() - kid.timerStart); }
  function enterKidMode() { S.mode = 'kid'; kid.phase = 'ready'; kid.problems = []; kid.res = null; kid.paused = false; stopKidTimer(); resetCalView(); save(); render(); }
  function enterParentMode() { stopKidTimer(); kid.paused = false; S.mode = 'parent'; save(); render(); }
  function recordDailyHistory() {
    if (!S.daily || !S.daily.done || !S.daily.date) return;
    if (!S.history || typeof S.history !== 'object') S.history = {};
    var a = Math.floor(Number(S.daily.attempt)); if (!(a >= 1 && a <= 3)) a = 1;
    var prev = S.history[S.daily.date];
    var pa = (prev && prev.done !== false) ? Math.floor(Number(prev.attempt)) : 0;
    if (!(pa >= 1 && pa <= 3) || a < pa) { S.history[S.daily.date] = { attempt: a, done: true }; save(); }
  }
  function ensureDaily() {
    var t = todayStr();
    if (!S.daily || S.daily.date !== t || S.daily.ci !== S.ci) { S.daily = { date: t, ci: S.ci, attempt: 1, results: [], done: false }; save(); }
    recordDailyHistory();
  }
  function stopKidTimer() { if (kid.timerId) { clearInterval(kid.timerId); kid.timerId = null; } }
  function tickTimer() { if (kid.phase !== 'solve') return; var el = document.getElementById('kTimerVal'); if (el) el.textContent = fmtTime(elapsedNow()); }
  function setPaused(p) {
    if (kid.phase !== 'solve') return;
    if (p === kid.paused) return;
    if (p) { kid.pausedElapsed = Math.max(0, performance.now() - kid.timerStart); kid.paused = true; }
    else { kid.timerStart = performance.now() - kid.pausedElapsed; kid.paused = false; }
    var cov = document.getElementById('pauseCover'); if (cov) cov.hidden = !kid.paused;
    var btn = document.getElementById('btnPause');
    if (btn) { btn.innerHTML = kid.paused ? '▶ 계속' : '⏸ 멈춤'; btn.classList.toggle('on', kid.paused); }
    tickTimer();
  }
  function pauseCoverHTML() {
    return '<div class="pause-cover" id="pauseCover"' + (kid.paused ? '' : ' hidden') + '>' +
      '<div class="pcbox"><div class="pctitle">⏸ 잠시 멈춤</div>' +
      '<div class="pcsub">시간이 멈춰 있어요.<br>준비되면 다시 시작해요!</div>' +
      '<button type="button" class="pcresume" id="btnPauseResume">▶ 다시 시작</button></div></div>';
  }

  function render() {
    closeModal();
    if (S.mode === 'kid') {
      document.body.classList.add('kidmode');
      if (window.innerWidth < 900) { renderKidSmall(); return; }
      if (!$('#screenKid')) $('#app').innerHTML = '<div id="screenKid"></div>';
      enterKidView();
    } else {
      stopKidTimer();
      document.body.classList.remove('kidmode');
      renderParent();
    }
  }
  function renderKidSmall() {
    stopKidTimer();
    $('#app').innerHTML = '<div id="screenKid"><div class="ksmall"><div class="box"><h3>🎒 아이 모드</h3><p>아이 모드는 아이패드 가로 화면(1180×820)에 맞춰져 있어요.<br>보호자 모드에서 문제지를 고르고 출력할 수 있어요.</p><button class="sbtn primary" id="btnSmallParent">보호자 모드로 가기</button></div></div></div>';
    $('#btnSmallParent').addEventListener('click', enterParentMode);
  }
  function enterKidView() {
    ensureDaily();
    stopKidTimer();
    resetCalView();
    if (S.daily.results.length >= S.daily.attempt) { kid.phase = 'result'; renderKidResult(); }
    else { kid.phase = 'ready'; kid.res = null; renderKidReady(); }
  }
  function startAttempt() {
    var st = stepByCi(S.ci);
    ensureDaily();
    resetCalView();
    var seed = S.daily.date + '|' + S.ci + '|' + S.daily.attempt;
    kid.problems = MD.genWorksheet(st.gen, seed, st.p);
    kid.entries = kid.problems.map(initEntry);
    kid.cur = 0; kid.phase = 'solve'; kid.pen = false; kid.res = null; kid.clockTouched = false;
    kid.done = []; for (var di = 0; di < 10; di++) kid.done.push(false);
    kid.editing = false; kid.returnTo = null; kid.paused = false; kid.pausedElapsed = 0;
    kid.clockAnswers = []; kid.clockDrafts = [];
    if (isGrid(st)) {
      var rows = kid.problems[0].ans.rows;
      kid.grid = rows.map(function (r) { return r.map(function () { return ''; }); });
      kid.gridSel = -1;
    } else { kid.grid = null; }
    if (isDrawClock(st)) { kid.clock = { ha: 0, m: 0, mode: 'hour' }; kid.clockTouched = false; }
    else { kid.clock = null; }
    stopKidTimer();
    kid.timerStart = performance.now();
    kid.timerId = setInterval(tickTimer, 100);
    renderKidSolve();
  }

  // ---------- 아이 모드 답 입력 UI (유형별) ----------
  function isLongDivP(p) { return /class="ldiv"/.test(String((p && p.html) || '')); }
  function isVertArithP(p) { return /class="vert"/.test(String((p && p.html) || '')); }
  function countBlanks(html) { var m = String(html).match(/<span class="blank[^"]*"[^>]*><\/span>/g); return m ? m.length : 0; }
  function koEul(word) {
    var s = String(word == null ? '' : word); if (!s) return s;
    var c = s.charCodeAt(s.length - 1);
    var has = (c >= 0xAC00 && c <= 0xD7A3) ? ((c - 0xAC00) % 28 !== 0) : false;
    return s + (has ? '을' : '를');
  }
  function uiOf(p) {
    var ans = (p && p.ans) || {};
    if (ans.ui && ans.ui.kind === 'boxes') return 'boxes';
    if (ans.ui && ans.ui.kind === 'fracs') return 'fracs';
    if (ans.ui && ans.ui.kind === 'vdiv') return 'vdiv';
    if (ans.k === 'unit') return 'unit';
    if (ans.k === 'sym') return 'sym';
    if (isLongDivP(p)) return 'vdiv';
    if (ans.k === 'num') {
      if (ans.f && ans.f.d > 1 && /class="(?:fr|mx)"/.test(String(ans.html || ''))) return (ans.f.n >= ans.f.d) ? 'mixed' : 'frac';
      if (isVertArithP(p)) return 'vgrid';
    }
    return 'text';
  }
  function initEntry(p) {
    var kind = uiOf(p), ans = (p && p.ans) || {}, ui = ans.ui || {};
    if (kind === 'boxes') {
      var n = (ui.n != null) ? ui.n : (ans.parts ? ans.parts.length : countBlanks(p.html));
      return { ui: 'boxes', vals: new Array(n).fill(''), sel: (ui.start != null ? ui.start : 0), max: ui.max || null, need: ui.need || null, join: ui.join || null, units: ui.units || null };
    }
    if (kind === 'frac') return { ui: 'frac', w: '', n: '', d: '', sel: 'n' };
    if (kind === 'mixed') return { ui: 'mixed', w: '', n: '', d: '', sel: 'w' };
    if (kind === 'fracs') {
      var cnt = (ui.n != null) ? ui.n : (ans.parts ? ans.parts.length : 2);
      var items = []; for (var i = 0; i < cnt; i++) items.push({ n: '', d: '' });
      return { ui: 'fracs', items: items, sel: 0, part: 'n' };
    }
    if (kind === 'vdiv') {
      return { ui: 'vdiv', q: ['', '', '', '', ''], r: ['', '', '', '', ''], part: 'q', sel: 0, rem: !!(ui.rem != null ? ui.rem : (ans.k === 'rem')) };
    }
    if (kind === 'vgrid') {
      var dec = String(ans.html || '').indexOf('.') >= 0;
      return { ui: 'vgrid', cells: ['', '', '', '', ''], sel: dec ? 0 : 4, dir: dec ? 1 : -1 };
    }
    if (kind === 'unit') return { ui: 'unit', val: '', units: ans.units || [] };
    if (kind === 'sym') return { ui: 'sym', val: '' };
    return { ui: 'text', val: '' };
  }
  function replaceNthBlank(html, idx, repl) {
    var i = 0;
    return String(html).replace(/<span class="blank[^"]*"[^>]*><\/span>/g, function (m) { return (i++ === idx) ? repl : m; });
  }
  function replaceAllBlanks(html, fn) {
    var i = 0;
    return String(html).replace(/<span class="blank[^"]*"[^>]*><\/span>/g, function (m) { return fn(i++, m); });
  }
  function fracWidgetHTML(e) {
    var w = e.ui === 'mixed' ? '<button type="button" class="kfcell kfw' + (e.sel === 'w' ? ' sel' : '') + (e.w ? '' : ' empty') + '" data-fk="w">' + esc(e.w || '') + '</button>' : '';
    return '<span class="kfracbox' + (e.ui === 'mixed' ? ' mixed' : '') + '" id="kFrac">' + w +
      '<span class="kfracf">' +
      '<button type="button" class="kfcell' + (e.sel === 'n' ? ' sel' : '') + (e.n ? '' : ' empty') + '" data-fk="n">' + esc(e.n || '') + '</button>' +
      '<i class="kfbar"></i>' +
      '<button type="button" class="kfcell' + (e.sel === 'd' ? ' sel' : '') + (e.d ? '' : ' empty') + '" data-fk="d">' + esc(e.d || '') + '</button>' +
      '</span></span>';
  }
  function fracsSlotHTML(e, i) {
    var it = e.items[i], sel = (e.sel === i);
    return '<span class="kfracslot">' +
      '<button type="button" class="kfcell' + (sel && e.part === 'n' ? ' sel' : '') + (it.n ? '' : ' empty') + '" data-fi="' + i + '" data-fp="n">' + esc(it.n || '') + '</button>' +
      '<i class="kfbar"></i>' +
      '<button type="button" class="kfcell' + (sel && e.part === 'd' ? ' sel' : '') + (it.d ? '' : ' empty') + '" data-fi="' + i + '" data-fp="d">' + esc(it.d || '') + '</button></span>';
  }
  function vgridHTML(e) {
    var out = '<span class="vgrid" id="vGrid">';
    for (var j = 0; j < 5; j++) out += '<button type="button" class="vcell' + (j === e.sel ? ' sel' : '') + (e.cells[j] ? ' filled' : '') + '" data-vcell="' + j + '">' + esc(e.cells[j] || '') + '</button>';
    return out + '</span>';
  }
  // 세로셈 가로줄(바): 기본은 식 너비, 선택·입력한 앞쪽 칸에 맞춰 왼쪽으로 동적으로 길어짐
  function updateVLine() {
    var vert = $('#kProb .vert'), vl = vert && $('.vline', vert), vg = document.getElementById('vGrid');
    if (!vert || !vl || !vg) return;
    var rows = $$('.vr', vert).filter(function (r) { return !r.classList.contains('res'); });
    var eqW = 0;
    rows.forEach(function (r) { var w = r.getBoundingClientRect().width; if (w > eqW) eqW = w; });
    var cells = $$('.vcell', vg);
    if (!cells.length) return;
    var vrRight = vert.getBoundingClientRect().right;
    var minActive = 5;
    cells.forEach(function (c, i) { if (c.classList.contains('sel') || c.classList.contains('filled')) { if (i < minActive) minActive = i; } });
    var w2 = eqW;
    if (minActive < 5) { var left = cells[minActive].getBoundingClientRect().left; w2 = Math.max(eqW, vrRight - left); }
    vl.style.width = w2.toFixed(1) + 'px';
  }
  function vdivGridHTML(e, part) {
    var cells = part === 'q' ? e.q : e.r;
    var out = '<span class="vgrid vdivgrid ' + part + 'grid">';
    for (var j = 0; j < 5; j++) out += '<button type="button" class="vcell' + (e.part === part && j === e.sel ? ' sel' : '') + (cells[j] ? ' filled' : '') + '" data-vp="' + part + '" data-vi="' + j + '">' + esc(cells[j] || '') + '</button>';
    return out + '</span>';
  }
  function problemHTMLForEntry(p, e) {
    var html = String(p.html);
    if (e.ui === 'boxes') {
      return replaceAllBlanks(html, function (i) {
        var v = e.vals[i] || '';
        return '<button type="button" class="kblank kbox' + (i === e.sel ? ' sel' : '') + (v ? '' : ' empty') + '" data-bi="' + i + '">' + esc(v) + '</button>';
      });
    }
    if (e.ui === 'frac' || e.ui === 'mixed') return replaceNthBlank(html, 0, fracWidgetHTML(e));
    if (e.ui === 'fracs') {
      var k = 0;
      return html.replace(/<span class="fracslot"><\/span>/g, function () { return fracsSlotHTML(e, k++); });
    }
    if (e.ui === 'vgrid') return replaceNthBlank(html, 0, vgridHTML(e));
    if (e.ui === 'vdiv') {
      var out = html.replace('<span class="vdivslot"></span>', vdivGridHTML(e, 'q'));
      if (e.rem) out += '<span class="vremwrap"><span class="vdots">⋯</span>' + vdivGridHTML(e, 'r') + '</span>';
      return out;
    }
    var val = e.val || '';
    return replaceNthBlank(html, 0, '<span class="blank kblank' + (val ? '' : ' empty') + '" id="kBlank">' + esc(val) + '</span>');
  }
  // ---------- 입력값 → 답 문자열 / 표시 / 채점 ----------
  function numDigitsMatch(str, target) {
    if (!str || !/^[0-9]+$/.test(str) || !target) return false;
    for (var cut = 0; cut <= str.length; cut++) {
      var cand = cut === str.length ? str : (cut === 0 ? '0.' + str : str.slice(0, cut) + '.' + str.slice(cut));
      var f = MD.parseNum(cand);
      if (f && f.n === target.n && f.d === target.d) return true;
    }
    return false;
  }
  function numDigitsFormat(str, target) {
    if (!str) return '';
    for (var cut = 0; cut <= str.length; cut++) {
      var cand = cut === str.length ? str : (cut === 0 ? '0.' + str : str.slice(0, cut) + '.' + str.slice(cut));
      var f = MD.parseNum(cand);
      if (f && target && f.n === target.n && f.d === target.d) return cand;
    }
    return str;
  }
  function entryRaw(p, e) {
    var ans = (p && p.ans) || {};
    if (e.ui === 'boxes') {
      if (ans.k === 'time') {
        var th = e.vals[0] || '', tm = e.vals[1];
        if (tm === undefined || tm === '') return th ? (th + '시') : '';
        return th + '시 ' + tm + '분';
      }
      if (e.units) return e.vals.map(function (v, i) { return v ? (v + (e.units[i] || '')) : ''; }).filter(function (x) { return x !== ''; }).join(' ');
      if (e.join === 'concat') return e.vals.join('');
      return e.vals.join(', ');
    }
    if (e.ui === 'frac') return (e.n || '') + '/' + (e.d || '');
    if (e.ui === 'mixed') {
      if (e.w) return e.w + ' ' + (e.n || '') + '/' + (e.d || '');
      return (e.n || '') + '/' + (e.d || '');
    }
    if (e.ui === 'fracs') return e.items.map(function (it) { return (it.n || '') + '/' + (it.d || ''); }).join(', ');
    if (e.ui === 'vdiv') {
      var q = e.q.join(''), r = e.r.join('');
      return e.rem ? (q + ' ⋯ ' + r) : q;
    }
    if (e.ui === 'vgrid') return e.cells.join('');
    return e.val || '';
  }
  function entryDisplay(p, e) {
    var ans = (p && p.ans) || {};
    if (e.ui === 'boxes') {
      if (ans.k === 'time') {
        var dh = e.vals[0] || '', dm = e.vals[1];
        if (dm === undefined || dm === '') return dh ? (dh + '시') : '';
        return (dh + '시 ' + dm + '분').trim();
      }
      if (e.units) return e.vals.map(function (v, i) { return v ? (v + (e.units[i] || '')) : '—'; }).join(' ');
      return e.vals.filter(function (x) { return x !== ''; }).join(', ');
    }
    if (e.ui === 'frac') return (e.n || e.d) ? (e.n + '/' + e.d) : '';
    if (e.ui === 'mixed') {
      if (!e.w && !e.n && !e.d) return '';
      return (e.w ? e.w + ' ' : '') + (e.n || '') + '/' + (e.d || '');
    }
    if (e.ui === 'fracs') return e.items.map(function (it) { return (it.n || '-') + '/' + (it.d || '-'); }).join(', ');
    if (e.ui === 'vdiv') {
      var q = e.q.join(''), r = e.r.join('');
      var qf = ans.k === 'rem' ? numDigitsFormat(q, ans.q) : numDigitsFormat(q, ans.f);
      var rf = e.rem ? numDigitsFormat(r, ans.r) : '';
      return e.rem ? (qf + ' ⋯ ' + rf) : qf;
    }
    if (e.ui === 'vgrid') return numDigitsFormat(e.cells.join(''), ans.f) || e.cells.join('');
    return e.val || '';
  }
  function entryAnswerParts(p, e) {
    var ans = (p && p.ans) || {};
    if (e.ui === 'boxes') {
      if (ans.k === 'time') return [e.vals[0] || '—', (e.vals[1] !== '' && e.vals[1] != null) ? e.vals[1] : (ans.m === 0 ? '0' : '—')];
      if (e.join === 'concat') return e.vals.map(function (x) { return x === '' ? '' : x; });
      return e.vals.map(function (x) { return x === '' ? '—' : x; });
    }
    if (e.ui === 'frac') return [(e.n || e.d) ? ((e.n || '?') + '/' + (e.d || '?')) : '—'];
    if (e.ui === 'mixed') return [(!e.w && !e.n && !e.d) ? '—' : ((e.w ? e.w + ' ' : '') + (e.n || '?') + '/' + (e.d || '?'))];
    if (e.ui === 'fracs') return e.items.map(function (it) { return (it.n || it.d) ? ((it.n || '?') + '/' + (it.d || '?')) : '—'; });
    if (e.ui === 'vdiv') return [entryDisplay(p, e) || '—'];
    if (e.ui === 'vgrid') return [entryDisplay(p, e) || '—'];
    return [e.val || '—'];
  }
  function entryFilled(p, e) {
    if (e.ui === 'boxes') {
      if (e.need) return e.need.every(function (idx) { return (e.vals[idx] || '') !== ''; });
      return e.vals.every(function (x) { return x !== ''; });
    }
    if (e.ui === 'frac') return e.n !== '' && e.d !== '';
    if (e.ui === 'mixed') return e.n !== '' && e.d !== '';
    if (e.ui === 'fracs') return e.items.every(function (it) { return it.n !== '' && it.d !== ''; });
    if (e.ui === 'vdiv') return !!e.q.join('') && (!e.rem || !!e.r.join(''));
    if (e.ui === 'vgrid') return !!e.cells.join('');
    return (e.val || '').trim() !== '';
  }
  function entryCheck(p, e) {
    var ans = (p && p.ans) || {};
    if (e.ui === 'vdiv') {
      var q = e.q.join(''), r = e.r.join('');
      if (!q) return false;
      if (e.rem) return !!r && numDigitsMatch(q, ans.q) && numDigitsMatch(r, ans.r);
      return numDigitsMatch(q, ans.f);
    }
    if (e.ui === 'vgrid') {
      var cells = e.cells.join('');
      if (!cells) return false;
      return numDigitsMatch(cells, ans.f);
    }
    return MD.checkAnswer(ans, entryRaw(p, e));
  }
  function clearEntry(e) {
    if (e.ui === 'boxes') { e.vals = e.vals.map(function () { return ''; }); e.sel = 0; }
    else if (e.ui === 'frac' || e.ui === 'mixed') { e.w = ''; e.n = ''; e.d = ''; e.sel = e.ui === 'mixed' ? 'w' : 'n'; }
    else if (e.ui === 'fracs') { e.items.forEach(function (it) { it.n = ''; it.d = ''; }); e.sel = 0; e.part = 'n'; }
    else if (e.ui === 'vgrid') { e.cells = ['', '', '', '', '']; e.sel = e.dir > 0 ? 0 : 4; }
    else if (e.ui === 'vdiv') { e.q = ['', '', '', '', '']; e.r = ['', '', '', '', '']; e.part = 'q'; e.sel = 0; }
    else e.val = '';
  }
  function backEntry(e) {
    if (e.ui === 'boxes') {
      var v = e.vals[e.sel] || '';
      if (v) { e.vals[e.sel] = v.slice(0, -1); return; }
      for (var j = e.sel - 1; j >= 0; j--) if (e.vals[j]) { e.vals[j] = e.vals[j].slice(0, -1); e.sel = j; return; }
      return;
    }
    if (e.ui === 'frac' || e.ui === 'mixed') {
      var cur = e[e.sel] || '';
      if (cur) { e[e.sel] = cur.slice(0, -1); return; }
      var order = e.ui === 'mixed' ? ['d', 'n', 'w'] : ['d', 'n'];
      var pos = order.indexOf(e.sel);
      for (var k = pos + 1; k < order.length; k++) { if (e[order[k]]) { e[order[k]] = e[order[k]].slice(0, -1); e.sel = order[k]; return; } }
      return;
    }
    if (e.ui === 'fracs') {
      var it = e.items[e.sel]; var c = it[e.part] || '';
      if (c) { it[e.part] = c.slice(0, -1); return; }
      if (e.part === 'd') { e.part = 'n'; var c2 = it.n || ''; if (c2) { it.n = c2.slice(0, -1); return; } }
      if (e.sel > 0) { e.sel--; e.part = 'd'; var pr = e.items[e.sel].d || ''; if (pr) e.items[e.sel].d = pr.slice(0, -1); }
      return;
    }
    if (e.ui === 'vgrid') {
      if (e.cells[e.sel]) { e.cells[e.sel] = ''; return; }
      var stp = e.dir > 0 ? 1 : -1;
      for (var q2 = e.sel + stp; q2 >= 0 && q2 < 5; q2 += stp) { if (e.cells[q2]) { e.cells[q2] = ''; e.sel = q2; return; } }
      return;
    }
    if (e.ui === 'vdiv') {
      var arr = e.part === 'q' ? e.q : e.r;
      if (arr[e.sel]) { arr[e.sel] = ''; return; }
      for (var s = e.sel - 1; s >= 0; s--) { if (arr[s]) { arr[s] = ''; e.sel = s; return; } }
      if (e.part === 'q' && e.rem) {
        for (var s2 = 4; s2 >= 0; s2--) if (e.r[s2]) { e.r[s2] = ''; e.part = 'r'; e.sel = s2; return; }
      }
      return;
    }
    e.val = (e.val || '').slice(0, -1);
  }
  function refreshBlank() {
    var e = kid.entries[kid.cur]; if (!e) return;
    if (e.ui === 'boxes') {
      $$('#kProb [data-bi]').forEach(function (b) {
        var i = +b.getAttribute('data-bi'); var v = e.vals[i] || '';
        b.textContent = v; b.classList.toggle('sel', i === e.sel); b.classList.toggle('empty', !v);
      });
    } else if (e.ui === 'frac' || e.ui === 'mixed') {
      $$('#kFrac [data-fk]').forEach(function (b) {
        var k = b.getAttribute('data-fk'); var v = e[k] || '';
        b.textContent = v; b.classList.toggle('sel', k === e.sel); b.classList.toggle('empty', !v);
      });
    } else if (e.ui === 'fracs') {
      $$('#kProb [data-fi][data-fp]').forEach(function (b) {
        var i = +b.getAttribute('data-fi'), fp = b.getAttribute('data-fp');
        var v = e.items[i][fp] || '';
        b.textContent = v; b.classList.toggle('sel', e.sel === i && e.part === fp); b.classList.toggle('empty', !v);
      });
    } else if (e.ui === 'vgrid') {
      var g = document.getElementById('vGrid');
      if (g) $$('[data-vcell]', g).forEach(function (b, idx) { b.textContent = e.cells[idx] || ''; b.classList.toggle('sel', idx === e.sel); b.classList.toggle('filled', !!e.cells[idx]); });
      updateVLine();
    } else if (e.ui === 'vdiv') {
      $$('#kProb [data-vp]').forEach(function (b) {
        var vp = b.getAttribute('data-vp'), vi = +b.getAttribute('data-vi');
        var arr = vp === 'q' ? e.q : e.r;
        b.textContent = arr[vi] || ''; b.classList.toggle('sel', e.part === vp && e.sel === vi); b.classList.toggle('filled', !!arr[vi]);
      });
    } else {
      var b0 = document.getElementById('kBlank');
      if (b0) { var val = e.val || ''; b0.textContent = val; b0.classList.toggle('empty', !val); }
    }
  }
  function shakeEl(el) { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

  function padHTMLFor(st, p, e) {
    var ans = (p && p.ans) || {};
    var out = '';
    if (e.ui === 'sym') {
      out += '<div class="kextra"><span class="ph">알맞은 기호를 고르세요</span></div>';
      out += '<div class="kclears"><button type="button" data-key="clear">지우기</button></div>';
      out += '<div class="kkeys ksym">' +
        '<button type="button" data-key="<">＜</button><button type="button" data-key=">">＞</button><button type="button" data-key="=">＝</button>' +
        '<button type="button" class="ok symok" data-key="ok">확인 ↵</button></div>';
      return out;
    }
    var extraHTML = '';
    if (e.ui === 'unit') {
      extraHTML = e.units.map(function (u) { return '<button type="button" data-x="u:' + esc(u) + '">' + esc(u) + '</button>'; }).join('');
    } else if (e.ui === 'text') {
      var extra = (st.grade <= 2 && ans.k === 'num') ? [] : MD.extraKeys(ans);
      extraHTML = extra.length ? extra.map(function (k) { return '<button type="button" data-x="' + esc(k) + '">' + (k === ' ' ? '␣' : esc(k)) + '</button>'; }).join('') : '<span class="ph">' + (st.grade <= 2 && ans.k === 'num' ? '숫자만 입력하세요' : esc(MD.placeholderFor(ans))) + '</span>';
    } else {
      var msgs = { boxes: '빈칸을 눌러 차례로 숫자를 쓰세요', frac: '위(분자)·아래(분모) 칸에 숫자만', mixed: '자연수·분자·분모 칸에 숫자만', fracs: '각 분수의 위·아래 칸에 숫자만', vgrid: '칸을 눌러 자리를 고르고 숫자 입력', vdiv: '몫 칸(과 ⋯ 나머지 칸)에 숫자 입력' };
      extraHTML = '<span class="ph">' + (msgs[e.ui] || '') + '</span>';
    }
    var keys = '<button type="button" class="clearall" data-key="clear">전체 지우기</button>';
    [1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(function (n) { keys += '<button type="button" data-key="' + n + '">' + n + '</button>'; });
    keys += '<button type="button" data-key="0">0</button><button type="button" class="delkey" data-key="back">⌫ 하나 지우기</button><button type="button" class="ok" data-key="ok">확인 ↵</button>';
    return '<div class="kextra" id="kExtra">' + extraHTML + '</div>' + '<div class="kkeys k5">' + keys + '</div>';
  }
  function hintFor(st, p, e) {
    var ans = (p && p.ans) || {};
    if (e.ui === 'unit') return '숫자를 넣고 단위 버튼도 눌러 단위까지 쓰세요';
    if (e.ui === 'boxes') return '빈칸을 눌러 고른 뒤 숫자 키패드로 입력하세요';
    if (e.ui === 'frac') return '칸을 눌러 분자·분모를 숫자로만 입력하세요';
    if (e.ui === 'mixed') return '자연수·분자·분모 칸을 눌러 숫자로만 입력하세요';
    if (e.ui === 'fracs') return '분수마다 위(분자)·아래(분모) 칸에 숫자만 입력하세요';
    if (e.ui === 'sym') return '<, >, = 중 알맞은 기호를 고르세요';
    if (e.ui === 'vgrid') { var vDec = String(ans.html || '').indexOf('.') >= 0; return vDec ? '소수점은 빼고 숫자만 · 왼쪽 칸부터 입력' : '일의 자리 칸부터 입력 · 칸을 눌러 자리 바꾸기'; }
    if (e.ui === 'vdiv') return e.rem ? '몫 칸과 ⋯ 뒤 나머지 칸을 숫자로 입력' : '몫 칸을 눌러 숫자를 입력 (소수점은 빼고 숫자만)';
    return MD.placeholderFor(ans);
  }

  // ---------- 아이 모드 문제 화면 ----------
  function kidHeaderHTML(resMs) {
    var st = stepByCi(S.ci), best = S.records[stageKey()];
    var res = S.daily.results, att = S.daily.attempt;
    var stage = '';
    [1, 2, 3].forEach(function (n) {
      if (n > 1) stage += '<span class="arrow">→</span>';
      var r = res[n - 1], cls = '';
      if (r && (r.ok || r.fixed)) cls = ' ok';
      else if (n === att && (kid.phase === 'solve' || kid.phase === 'ready') && !S.daily.done) cls = ' cur';
      var inner = (r ? (r.ok || r.fixed ? '✓ ' : '· ') : '') + n + '차';
      if (n === 3) inner += ' <small style="font-weight:700;opacity:.8">마지막</small>';
      if (r) inner += ' <small style="font-weight:700;opacity:.85">' + (r.ok ? (r.fixed ? '만점*' : '10/10') : r.correct + '/' + r.total) + '</small>';
      stage += '<span class="st' + cls + '">' + inner + '</span>';
    });
    var tval = kid.phase === 'solve' ? fmtTime(elapsedNow()) : (kid.phase === 'ready' ? fmtTime(0) : fmtTime(resMs || 0));
    var stInfo = st.grade + '학년 ' + (st.sem === 3 ? '보충' : st.sem + '학기') + ' · ' + esc(st.chLabel) + ' · ' + st.no + ') ' + esc(st.title);
    return '<header class="khead">' +
      '<div class="kbrand"><img class="logo" src="assets/icon-180.png" alt=""><div><strong>일일 연산 챌린지</strong>' +
      '<button type="button" class="kstagesel" id="btnKidPick"><span class="kstxt">' + stInfo + '</span><b class="kschg">단계 바꾸기 ▾</b></button></div></div>' +
      '<div class="kstage">' + stage + '</div>' +
      '<div class="ktimer">' +
      '<div class="timerbox"><span class="tl">⏱ 걸린 시간</span><span class="tv" id="kTimerVal">' + tval + '</span></div>' +
      (kid.phase === 'solve' ? '<button type="button" class="kpause' + (kid.paused ? ' on' : '') + '" id="btnPause">' + (kid.paused ? '▶ 계속' : '⏸ 멈춤') + '</button>' : '') +
      '<div class="bestbox"><span class="bl">🏆 이 단계 최고 기록</span><span class="bv" id="kBestVal">' + (best ? fmtBest(best.ms) : '아직 없음') + '</span><span class="bs">' + st.grade + '학년 ' + st.no + ') ' + esc(st.title) + '</span></div>' +
      '<button class="kparent" id="btnKidParent">⚙️ 설정</button>' +
      '</div></header>';
  }
  function bindKidHeader() {
    var kb = $('#btnKidParent'); if (kb) kb.addEventListener('click', enterParentMode);
    var kp = $('#btnKidPick'); if (kp) kp.addEventListener('click', openPickerSheet);
    var bp = $('#btnPause'); if (bp) bp.addEventListener('click', function () { setPaused(!kid.paused); });
    var brs = $('#btnPauseResume'); if (brs) brs.addEventListener('click', function () { setPaused(false); });
  }
  function stageKey() { var st = stepByCi(S.ci); return st.grade + ':' + st.sem + ':' + st.ch + ':' + st.no; }
  function renderKidReady() {
    var st = stepByCi(S.ci), att = S.daily.attempt;
    var gridNote = isGrid(st) ? '100칸 표가 나오고' : '1번 문제가 나오고';
    $('#screenKid').innerHTML = kidHeaderHTML(0) +
      '<div class="kready"><div class="readycard">' +
      '<div class="ready-badge">🎒 오늘의 연산 · ' + att + '차 도전' + (att === 3 ? ' (마지막)' : '') + '</div>' +
      '<div class="ready-grade">' + st.grade + '학년 ' + (st.sem === 3 ? '보충학습' : st.sem + '학기') + ' · ' + esc(st.chLabel) + '</div>' +
      '<div class="ready-title">' + st.no + ') ' + esc(st.title) + '</div>' +
      '<div class="ready-inst">' + esc(st.ins) + '</div>' +
      '<div class="ready-note">▶ 시작하기를 누르면 ' + gridNote + ' 그때부터 <b>걸린 시간</b>이 재져요.<br>설정으로 나가지 않고도 위 <b>단계 바꾸기</b>로 학년·학기·단원·유형을 바로 고를 수 있어요.</div>' +
      '<div class="ready-btns"><button type="button" class="pickbtn" id="btnReadyPick">단계 바꾸기 ▾</button><button type="button" class="startbtn" id="btnStart">▶ 시작하기</button></div>' +
      '</div></div>';
    bindKidHeader();
    $('#btnStart').addEventListener('click', function () { startAttempt(); });
    var rp = $('#btnReadyPick'); if (rp) rp.addEventListener('click', openPickerSheet);
  }
  function kidProgressListHTML() {
    var list = '';
    var frontier = firstUnsolved();
    for (var i = 0; i < 10; i++) {
      var isDone = !!(kid.done && kid.done[i]);
      var isCur = i === kid.cur;
      var isFront = i === frontier;
      var cls = isDone ? 'done' : '';
      if (isCur) cls += (cls ? ' ' : '') + 'cur';
      var txt = isDone ? (isCur ? '다시 보는 중' : '완료') : (isCur ? '푸는 중' : (kid.editing && isFront ? '이어서 풀기' : ''));
      if (kid.editing && isFront && !isCur) cls += ' pending';
      var clickable = isDone || (kid.editing && isFront);
      var inner = '<span class="n">' + (i + 1) + '</span><span class="t">' + (i + 1) + '번 ' + txt + '</span>';
      if (clickable) list += '<button type="button" class="kli ' + cls.trim() + '" data-go="' + i + '">' + inner + '</button>';
      else list += '<div class="kli ' + cls.trim() + '">' + inner + '</div>';
    }
    return list;
  }
  function kidSideHTML() {
    var st = stepByCi(S.ci);
    return '<aside class="kpanel kprog"><h4>문제 진행 <em>' + kidDoneCount() + ' / 10 풀었어</em></h4><div class="klist">' + kidProgressListHTML() + '</div>' +
      '<div class="krule"><b>하루 최대 3차!</b> 10문제를 다 맞히면 그날 연산 끝! 🎉<br>틀리면 오답을 함께 점검하고 새 10문제로 다시 도전해요.<br>3차는 마지막 도전이에요.</div></aside>' +
      '<div class="kprob-top" style="display:none"></div>';
  }
  function kidActionsHTML() {
    return '<div class="kactions"><button class="kbtn' + (kid.pen ? ' on' : '') + '" id="btnPen">✏️ 펜 메모' + (kid.pen ? ' 켜짐' : '') + '</button><button class="kbtn" id="btnPenClear"' + (kid.pen ? '' : ' hidden') + '>🧽 지우기</button><span class="sp"></span><button class="kbtn" id="btnRestart">↻ 이번 도전 처음부터</button></div>';
  }
  function renderKidSolve() {
    var st = stepByCi(S.ci), p = kid.problems[kid.cur], e = kid.entries[kid.cur];
    if (isGrid(st)) return renderKidGrid();
    if (isDrawClock(st)) return renderKidDrawClock();
    var kind = e.ui;
    var plainLen = String(p.html).replace(/<[^>]+>/g, '').length;
    var isArrow = /class="arrowfig"/.test(String(p.html));
    var isUnitSum = /class="uvert"|class="hunitsum"|class="lunitsum"/.test(String(p.html));
    var lenCls = isArrow ? '' : (isUnitSum && plainLen > 24 ? ' kprob-md' : (plainLen > 46 ? ' kprob-sm' : (plainLen > 24 ? ' kprob-md' : '')));
    var center = '<div class="kprob kprob-' + kind + lenCls + '" id="kProb">' + problemHTMLForEntry(p, e) + '</div>';
    $('#screenKid').innerHTML = kidHeaderHTML() +
      '<div class="kbody">' +
      '<aside class="kpanel kprog"><h4>문제 진행 <em>' + kidDoneCount() + ' / 10 풀었어</em></h4><div class="klist">' + kidProgressListHTML() + '</div>' +
      '<div class="krule"><b>하루 최대 3차!</b> 10문제를 다 맞히면 그날 연산 끝! 🎉<br>틀리면 오답을 함께 점검하고 새 10문제로 다시 도전해요.<br>3차는 마지막 도전이에요.</div></aside>' +
      '<main class="kpanel kmain">' +
      '<div class="kprob-top"><span class="no">' + (kid.cur + 1) + '번</span><span>' + st.grade + '학년 · ' + esc(st.title) + '</span><span class="sp"></span><span>' + (kid.editing ? '답 다시 보기' : S.daily.attempt + '차 도전') + '</span></div>' +
      '<div class="kins">' + esc(st.ins) + '</div>' +
      '<div class="kprobwrap" id="kProbWrap">' + center + '<canvas id="penCanvas" class="kpen' + (kid.pen ? ' on' : '') + '"></canvas></div>' +
      '<div class="kprogressbar"><i style="width:' + (kidDoneCount() / 10 * 100) + '%"></i></div>' +
      kidActionsHTML() +
      pauseCoverHTML() +
      '</main>' +
      '<aside class="kpanel kpad">' + padHTMLFor(st, p, e) + '<div class="khint" id="kHint">' + esc(hintFor(st, p, e)) + '</div></aside>' +
      '</div>';
    bindKidSolve();
    tickTimer();
  }
  function renderKidDrawClock() {
    var st = stepByCi(S.ci), p = kid.problems[kid.cur];
    var step = 1; // 전 학년 공통: 분침도 1분(6°) 눈금씩
    var cmode = (kid.clock && kid.clock.mode) || 'hour';
    var center = '<div class="clockplay" id="clockPlay">' +
      '<div class="ctarget">' + esc(koEul(p.ans.html)) + ' 시계에 그려 보세요</div>' +
      clockPlaySvg(kid.clock.ha, kid.clock.m) +
      '<div class="handtoggle">' +
      '<button type="button" class="handbtn hour' + (cmode === 'hour' ? ' on' : '') + '" data-handmode="hour">🔵 시침 돌리기</button>' +
      '<button type="button" class="handbtn min' + (cmode === 'min' ? ' on' : '') + '" data-handmode="min">🔴 분침 돌리기</button>' +
      '</div>' +
      '<div class="ctip">시계판을 누르거나 드래그하면 선택한 바늘만 움직여요 · 바늘 끝 손잡이를 끄는 바늘이 바로 선택돼요</div></div>';
    $('#screenKid').innerHTML = kidHeaderHTML() +
      '<div class="kbody">' +
      '<aside class="kpanel kprog"><h4>문제 진행 <em>' + kidDoneCount() + ' / 10 풀었어</em></h4><div class="klist">' + kidProgressListHTML() + '</div>' +
      '<div class="krule"><b>하루 최대 3차!</b> 10문제를 다 맞히면 그날 연산 끝! 🎉<br>틀리면 오답을 함께 점검하고 새 10문제로 다시 도전해요.<br>3차는 마지막 도전이에요.</div></aside>' +
      '<main class="kpanel kmain">' +
      '<div class="kprob-top"><span class="no">' + (kid.cur + 1) + '번</span><span>' + st.grade + '학년 · ' + esc(st.title) + '</span><span class="sp"></span><span>' + (kid.editing ? '답 다시 보기' : S.daily.attempt + '차 도전') + '</span></div>' +
      '<div class="kins">' + esc(st.ins) + '</div>' +
      '<div class="kprobwrap" id="kProbWrap">' + center + '<canvas id="penCanvas" class="kpen' + (kid.pen ? ' on' : '') + '"></canvas></div>' +
      '<div class="kprogressbar"><i style="width:' + (kidDoneCount() / 10 * 100) + '%"></i></div>' +
      kidActionsHTML() +
      pauseCoverHTML() +
      '</main>' +
      '<aside class="kpanel kpad"><div class="kextra clockextra" id="kExtra">' +
      '<button type="button" data-x="hdown">시침 −</button><button type="button" data-x="hup">시침 +</button>' +
      '<button type="button" data-x="mdown">분침 −' + step + '분</button><button type="button" data-x="mup">분침 +' + step + '분</button></div>' +
      '<div class="kkeys kclock"><button type="button" class="ok clockok" data-key="ok">확인 ↵</button></div>' +
      '<div class="khint" id="kHint">시침·분침 모두 작은 눈금(6°·1분)씩 움직여요</div></aside>' +
      '</div>';
    bindKidSolve();
    initClockPlay();
    tickTimer();
  }

  function goProblem(i) {
    if (kid.phase !== 'solve' || kid.paused) return;
    if (i < 0 || i > 9 || i === kid.cur) return;
    var st = stepByCi(S.ci), frontier = firstUnsolved();
    var clickable = !!(kid.done && kid.done[i]) || (kid.editing && i === frontier);
    if (!clickable) return; // 아직 안 푼 뒤쪽 번호는 건너뛸 수 없어요
    var drawClock = isDrawClock(st);
    if (drawClock) saveClockDraft(kid.cur);
    if (kid.editing && i === frontier) {
      kid.cur = frontier; kid.editing = false; kid.returnTo = null;
    } else {
      if (!kid.editing) { kid.returnTo = kid.cur; kid.editing = true; }
      kid.cur = i;
    }
    if (drawClock) loadClockDraft(kid.cur);
    renderKidSolve();
  }
  function saveClockDraft(i) {
    if (!kid.clock) return;
    kid.clockDrafts[i] = { ha: kid.clock.ha, m: kid.clock.m, touched: !!kid.clockTouched };
  }
  function loadClockDraft(i) {
    var ans = kid.clockAnswers[i];
    var d = ans ? { ha: ans.ha, m: ans.m, touched: true } : (kid.clockDrafts[i] || { ha: 0, m: 0, touched: false });
    kid.clock = { ha: ((d.ha % 360) + 360) % 360, m: d.m, mode: 'hour' };
    kid.clockTouched = !!d.touched;
  }
  function bindKidSolve() {
    bindKidHeader();
    $$('#screenKid .kkeys button, #screenKid .kclears button').forEach(function (b) { b.addEventListener('click', function () { kidPress(b.getAttribute('data-key')); }); });
    $$('#kExtra button').forEach(function (b) { b.addEventListener('click', function () { kidPress(b.getAttribute('data-x')); }); });
    $$('#screenKid .kli[data-go]').forEach(function (b) { b.addEventListener('click', function () { goProblem(+b.getAttribute('data-go')); }); });
    $$('#kProb [data-bi]').forEach(function (b) {
      b.addEventListener('click', function () { var e = kid.entries[kid.cur]; if (e && e.ui === 'boxes') { e.sel = +b.getAttribute('data-bi'); refreshBlank(); } });
    });
    $$('#kFrac [data-fk]').forEach(function (b) {
      b.addEventListener('click', function () { var e = kid.entries[kid.cur]; if (e && (e.ui === 'frac' || e.ui === 'mixed')) { e.sel = b.getAttribute('data-fk'); refreshBlank(); } });
    });
    $$('#kProb [data-fi][data-fp]').forEach(function (b) {
      b.addEventListener('click', function () { var e = kid.entries[kid.cur]; if (e && e.ui === 'fracs') { e.sel = +b.getAttribute('data-fi'); e.part = b.getAttribute('data-fp'); refreshBlank(); } });
    });
    $$('#vGrid [data-vcell]').forEach(function (b) {
      b.addEventListener('click', function () {
        var e = kid.entries[kid.cur]; if (!e || e.ui !== 'vgrid') return;
        var idx = +b.getAttribute('data-vcell'); e.sel = idx; e.dir = idx < 4 ? 1 : -1; refreshBlank();
      });
    });
    $$('#kProb [data-vp]').forEach(function (b) {
      b.addEventListener('click', function () {
        var e = kid.entries[kid.cur]; if (!e || e.ui !== 'vdiv') return;
        e.part = b.getAttribute('data-vp'); e.sel = +b.getAttribute('data-vi'); refreshBlank();
      });
    });
    var bp = $('#btnPen'); if (bp) bp.addEventListener('click', function () { kid.pen = !kid.pen; renderKidSolve(); });
    var bc = $('#btnPenClear'); if (bc) bc.addEventListener('click', clearPen);
    var br = $('#btnRestart'); if (br) br.addEventListener('click', function () {
      kid.entries = kid.problems.map(initEntry);
      kid.cur = 0; kid.pen = false; kid.done = []; for (var di = 0; di < 10; di++) kid.done.push(false);
      kid.editing = false; kid.returnTo = null; kid.paused = false; kid.pausedElapsed = 0;
      if (isDrawClock(stepByCi(S.ci))) { kid.clock = { ha: 0, m: 0, mode: 'hour' }; kid.clockTouched = false; kid.clockAnswers = []; kid.clockDrafts = []; }
      renderKidSolve(); showToast('이번 도전을 처음부터 다시 해요 (시간은 계속 가요)');
    });
    initPen();
    var ce = kid.entries[kid.cur];
    if (ce && ce.ui === 'vgrid') updateVLine();
  }
  function kidPress(key) {
    if (kid.phase !== 'solve' || kid.paused) return;
    var st = stepByCi(S.ci), p = kid.problems[kid.cur], e = kid.entries[kid.cur];
    if (isDrawClock(st)) {
      var step = 1;
      // 시침·분침 독립 이동: 분침을 움직여도 시침은 따라 움직이지 않는다.
      // 시침·분침 모두 작은 눈금(6°·1분) 단위.
      if (key === 'hup') { kid.clock.ha = (kid.clock.ha + 6) % 360; kid.clockTouched = true; redrawClock(); return; }
      if (key === 'hdown') { kid.clock.ha = (kid.clock.ha - 6 + 360) % 360; kid.clockTouched = true; redrawClock(); return; }
      if (key === 'mup') { kid.clock.m = (kid.clock.m + step) % 60; kid.clockTouched = true; redrawClock(); return; }
      if (key === 'mdown') { kid.clock.m = (kid.clock.m - step + 60) % 60; kid.clockTouched = true; redrawClock(); return; }
      if (key === 'ok') { kidConfirm(); return; }
      return;
    }
    if (key === 'ok') { kidConfirm(); return; }
    if (key && key.indexOf('u:') === 0) {
      if (e.ui !== 'unit') return;
      var u = key.slice(2);
      if (!e.val || !/[0-9]$/.test(e.val)) { showToast('숫자를 먼저 쓰고 단위를 눌러 주세요'); return; }
      e.val = e.val + u; refreshBlank(); return;
    }
    if (key === 'clear') { clearEntry(e); refreshBlank(); return; }
    if (key === 'back') { backEntry(e); refreshBlank(); return; }
    if (e.ui === 'sym') {
      if (key === '<' || key === '>' || key === '=') { e.val = key; refreshBlank(); }
      return;
    }
    if (!/^[0-9]$/.test(key)) {
      if (e.ui === 'text' && key) {
        if (e.val.length >= 40) return;
        e.val = (e.val || '') + (key === '␣' ? ' ' : key); refreshBlank();
      }
      return;
    }
    if (e.ui === 'boxes') {
      var v = e.vals[e.sel] || '';
      var mx = (e.max && e.max[e.sel] != null) ? e.max[e.sel] : 3;
      if (v.length >= mx) return;
      e.vals[e.sel] = v + key; refreshBlank(); return;
    }
    if (e.ui === 'frac' || e.ui === 'mixed') {
      if (e.sel === 'w' && e.ui !== 'mixed') return;
      var fv = e[e.sel] || '';
      if (fv.length >= 3) return;
      e[e.sel] = fv + key; refreshBlank(); return;
    }
    if (e.ui === 'fracs') {
      var it = e.items[e.sel]; var pv = it[e.part] || '';
      if (pv.length >= 3) return;
      it[e.part] = pv + key; refreshBlank(); return;
    }
    if (e.ui === 'vgrid') {
      e.cells[e.sel] = key;
      if (e.dir > 0) { if (e.sel < 4) e.sel++; } else { if (e.sel > 0) e.sel--; }
      refreshBlank(); return;
    }
    if (e.ui === 'vdiv') {
      var arr = e.part === 'q' ? e.q : e.r;
      arr[e.sel] = key;
      if (e.sel < 4) e.sel++;
      refreshBlank(); return;
    }
    if (e.ui === 'unit') {
      if (e.val.length >= 30) return;
      if (e.val && !/[0-9]$/.test(e.val)) e.val += ' ';
      e.val += key; refreshBlank(); return;
    }
    if (e.val.length >= 40) return;
    e.val = (e.val || '') + key; refreshBlank();
  }
  function kidConfirm() {
    if (kid.phase !== 'solve' || kid.paused) return;
    var st = stepByCi(S.ci), p = kid.problems[kid.cur], e = kid.entries[kid.cur];
    if (isDrawClock(st)) {
      if (!kid.clockTouched) { showToast('시계를 눌러 시각을 먼저 맞춰 보세요'); return; }
      kid.clockAnswers[kid.cur] = { ha: kid.clock.ha, m: kid.clock.m };
      saveClockDraft(kid.cur);
      kid.done[kid.cur] = true;
      if (kid.editing) {
        var rt = (kid.returnTo != null) ? kid.returnTo : firstUnsolved();
        kid.editing = false; kid.returnTo = null; kid.cur = rt;
        loadClockDraft(rt); renderKidSolve(); return;
      }
      if (kidDoneCount() >= 10) { finishAttempt(); return; }
      kid.cur = firstUnsolved();
      loadClockDraft(kid.cur);
      renderKidSolve(); return;
    }
    if (!entryFilled(p, e)) {
      var target = null;
      if (e.ui === 'boxes') {
        for (var i = 0; i < e.vals.length; i++) {
          var req = e.need ? e.need.indexOf(i) >= 0 : true;
          if (req && !e.vals[i]) { target = $('#kProb [data-bi="' + i + '"]'); break; }
        }
      }
      if (!target) target = $('#kFrac') || $('#vGrid') || document.getElementById('kBlank') || $('#kProb');
      shakeEl(target);
      return;
    }
    kid.done[kid.cur] = true;
    if (kid.editing) {
      var rt2 = (kid.returnTo != null) ? kid.returnTo : firstUnsolved();
      kid.editing = false; kid.returnTo = null; kid.cur = rt2;
      renderKidSolve(); return;
    }
    if (kidDoneCount() >= 10) { finishAttempt(); return; }
    kid.cur = firstUnsolved();
    renderKidSolve();
  }
  function initPen() {
    var c = document.getElementById('penCanvas'); if (!c) return;
    var wrap = $('#kProbWrap'); if (!wrap) return;
    var r = wrap.getBoundingClientRect();
    var dpr = window.devicePixelRatio || 1;
    c.width = Math.max(1, Math.round(r.width * dpr)); c.height = Math.max(1, Math.round(r.height * dpr));
    c.style.width = r.width + 'px'; c.style.height = r.height + 'px';
    var ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 2.6; ctx.strokeStyle = '#2B4067';
    var drawing = false, lx = 0, ly = 0;
    function pos(e) { var b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
    c.addEventListener('pointerdown', function (e) { if (!kid.pen) return; drawing = true; var p = pos(e); lx = p[0]; ly = p[1]; try { c.setPointerCapture(e.pointerId); } catch (er) { } e.preventDefault(); });
    c.addEventListener('pointermove', function (e) { if (!drawing) return; var p = pos(e); ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(p[0], p[1]); ctx.stroke(); lx = p[0]; ly = p[1]; e.preventDefault(); });
    c.addEventListener('pointerup', function () { drawing = false; });
    c.addEventListener('pointercancel', function () { drawing = false; });
  }
  function clearPen() { var c = document.getElementById('penCanvas'); if (!c) return; var ctx = c.getContext('2d'); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height); ctx.restore(); }

  // ---------- 인터랙티브 시계 ----------
  function clockPlaySvg(haDeg, m) {
    var cx = 150, cy = 150;
    var s = '<svg id="clockSvg" viewBox="0 0 300 300" width="300" height="300">';
    s += '<circle cx="150" cy="150" r="132" fill="#fff" stroke="#2B4067" stroke-width="5"/>';
    for (var i = 0; i < 60; i++) {
      var a = i * Math.PI / 30, r1 = i % 5 === 0 ? 106 : 118, r2 = 126;
      s += '<line x1="' + (cx + r1 * Math.sin(a)).toFixed(1) + '" y1="' + (cy - r1 * Math.cos(a)).toFixed(1) + '" x2="' + (cx + r2 * Math.sin(a)).toFixed(1) + '" y2="' + (cy - r2 * Math.cos(a)).toFixed(1) + '" stroke="#2B4067" stroke-width="' + (i % 5 === 0 ? 3 : 1.4) + '"/>';
    }
    for (var k = 1; k <= 12; k++) {
      var b = k * Math.PI / 6;
      s += '<text x="' + (cx + 88 * Math.sin(b)).toFixed(1) + '" y="' + (cy - 88 * Math.cos(b) + 7).toFixed(1) + '" text-anchor="middle" font-size="20" font-weight="800" fill="#2B4067">' + k + '</text>';
    }
    var ha = haDeg * Math.PI / 180, ma = m * Math.PI / 30;
    var hx = cx + 62 * Math.sin(ha), hy = cy - 62 * Math.cos(ha);
    var mx = cx + 100 * Math.sin(ma), my = cy - 100 * Math.cos(ma);
    s += '<line id="hourHand" x1="150" y1="150" x2="' + hx.toFixed(1) + '" y2="' + hy.toFixed(1) + '" stroke="#2B4067" stroke-width="11" stroke-linecap="round"/>';
    s += '<line id="minHand" x1="150" y1="150" x2="' + mx.toFixed(1) + '" y2="' + my.toFixed(1) + '" stroke="#D9564F" stroke-width="6" stroke-linecap="round"/>';
    s += '<circle cx="150" cy="150" r="9" fill="#2B4067"/>';
    // 바늘 끝 둥근 손잡이(보이는 손잡이 + 넓은 투명 히트박스)
    s += '<circle id="hourKnobVis" cx="' + hx.toFixed(1) + '" cy="' + hy.toFixed(1) + '" r="12" fill="#2B4067" stroke="#fff" stroke-width="3"/>';
    s += '<circle id="minKnobVis" cx="' + mx.toFixed(1) + '" cy="' + my.toFixed(1) + '" r="11" fill="#D9564F" stroke="#fff" stroke-width="3"/>';
    s += '<circle id="hourKnob" cx="' + hx.toFixed(1) + '" cy="' + hy.toFixed(1) + '" r="30" fill="#2B4067" opacity="0.001"/>';
    s += '<circle id="minKnob" cx="' + mx.toFixed(1) + '" cy="' + my.toFixed(1) + '" r="30" fill="#D9564F" opacity="0.001"/>';
    s += '</svg>';
    return s;
  }
  function redrawClock() {
    if (!kid.clock) return;
    var haDeg = kid.clock.ha, m = kid.clock.m;
    var ha = haDeg * Math.PI / 180, ma = m * Math.PI / 30;
    var cx = 150, cy = 150;
    var hx = cx + 62 * Math.sin(ha), hy = cy - 62 * Math.cos(ha);
    var mx = cx + 100 * Math.sin(ma), my = cy - 100 * Math.cos(ma);
    var hh = document.getElementById('hourHand'), mh = document.getElementById('minHand');
    var hk = document.getElementById('hourKnob'), mk = document.getElementById('minKnob');
    var hkv = document.getElementById('hourKnobVis'), mkv = document.getElementById('minKnobVis');
    if (hh) { hh.setAttribute('x2', hx.toFixed(1)); hh.setAttribute('y2', hy.toFixed(1)); }
    if (mh) { mh.setAttribute('x2', mx.toFixed(1)); mh.setAttribute('y2', my.toFixed(1)); }
    if (hk) { hk.setAttribute('cx', hx.toFixed(1)); hk.setAttribute('cy', hy.toFixed(1)); }
    if (mk) { mk.setAttribute('cx', mx.toFixed(1)); mk.setAttribute('cy', my.toFixed(1)); }
    if (hkv) { hkv.setAttribute('cx', hx.toFixed(1)); hkv.setAttribute('cy', hy.toFixed(1)); }
    if (mkv) { mkv.setAttribute('cx', mx.toFixed(1)); mkv.setAttribute('cy', my.toFixed(1)); }
    var svg = document.getElementById('clockSvg');
    if (svg) { svg.classList.toggle('mode-hour', kid.clock.mode !== 'min'); svg.classList.toggle('mode-min', kid.clock.mode === 'min'); }
    $$('#screenKid [data-handmode]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-handmode') === (kid.clock.mode || 'hour')); });
    saveClockDraft(kid.cur);
  }
  function initClockPlay() {
    var svg = document.getElementById('clockSvg'); if (!svg) return;
    var stepMin = 1; // 전 학년 공통: 분침도 1분(6°) 눈금에 스냅
    var drag = null;
    function pt(e) {
      var b = svg.getBoundingClientRect();
      var x = (e.clientX - b.left) / b.width * 300, y = (e.clientY - b.top) / b.height * 300;
      return { x: x, y: y, ang: Math.atan2(x - 150, 150 - y) };
    }
    function apply(hand, p) {
      var deg = (p.ang * 180 / Math.PI + 360) % 360;
      if (hand === 'min') {
        // 분침만 독립적으로 이동 (시침은 따라오지 않음)
        kid.clock.m = (Math.round(deg / 6 / stepMin) * stepMin) % 60;
      } else {
        // 시침: 정각 숫자(30°)만이 아니라 숫자 사이 작은 눈금(6°) 단위로 스냅
        kid.clock.ha = (Math.round(deg / 6) * 6) % 360;
      }
      kid.clockTouched = true; redrawClock();
    }
    svg.addEventListener('pointerdown', function (e) {
      if (kid.paused) return;
      var p = pt(e);
      var ha = kid.clock.ha * Math.PI / 180, ma = kid.clock.m * Math.PI / 30;
      var hx = 150 + 62 * Math.sin(ha), hy = 150 - 62 * Math.cos(ha);
      var mx = 150 + 100 * Math.sin(ma), my = 150 - 100 * Math.cos(ma);
      var dh = Math.hypot(p.x - hx, p.y - hy), dm = Math.hypot(p.x - mx, p.y - my);
      var hand;
      if (Math.min(dh, dm) <= 30) hand = (dh <= dm) ? 'hour' : 'min'; // 바늘 끝 손잡이를 잡으면 그 바늘 자동 선택
      else hand = (kid.clock.mode === 'min') ? 'min' : 'hour';        // 시계판 아무 곳이나 누르면 선택된 바늘만
      kid.clock.mode = hand;
      drag = hand;
      apply(hand, p);
      try { svg.setPointerCapture(e.pointerId); } catch (er) { }
      e.preventDefault();
    });
    svg.addEventListener('pointermove', function (e) { if (!drag || kid.paused) return; apply(drag, pt(e)); e.preventDefault(); });
    svg.addEventListener('pointerup', function () { drag = null; });
    svg.addEventListener('pointercancel', function () { drag = null; });
    $$('#screenKid [data-handmode]').forEach(function (b) {
      b.addEventListener('click', function () { if (kid.paused) return; kid.clock.mode = b.getAttribute('data-handmode'); redrawClock(); });
    });
  }

  // ---------- 10×10 칸 아이 모드 ----------
  function renderKidGrid() {
    var st = stepByCi(S.ci), p = kid.problems[0];
    var rows = p.ans.rows;
    var filledCount = 0;
    kid.grid.forEach(function (row) { row.forEach(function (v) { if (v !== '') filledCount++; }); });
    var body = p.html;
    var idx = 0;
    body = body.replace(/<td data-v="(-?\d+)"><\/td>/g, function (m, v) {
      var r = Math.floor(idx / rows[0].length), c = idx % rows[0].length;
      var val = kid.grid[r][c];
      var cls = (val ? ' filled' : '') + (kid.gridSel === idx ? ' sel' : '');
      var out = '<td><button data-cell="' + idx + '" class="' + cls.trim() + '">' + esc(val || '') + '</button></td>';
      idx++;
      return out;
    });
    $('#screenKid').innerHTML = kidHeaderHTML() +
      '<div class="kbody" style="grid-template-columns:180px minmax(0,1fr) 300px">' +
      '<aside class="kpanel kprog"><h4>100칸 채우기 <em id="gDone">' + filledCount + ' / 100</em></h4>' +
      '<div class="krule"><b>한 판에 100칸!</b> 표의 모든 칸을 채우면 채점해요.<br>칸을 누르고 오른쪽 숫자 키패드로 입력하세요.<br>100칸을 다 맞히면 오늘 연산 끝! 🎉</div></aside>' +
      '<main class="kpanel kmain" style="padding:8px 10px 6px">' +
      '<div class="kprob-top"><span class="no">10×10</span><span>' + st.grade + '학년 · ' + esc(st.title) + '</span><span class="sp"></span><span>' + S.daily.attempt + '차 도전</span></div>' +
      '<div class="kins">' + esc(st.ins) + '</div>' +
      '<div class="kprobwrap" style="align-items:flex-start;overflow:auto"><div class="gridkid" id="gridKid">' + body + '</div></div>' +
      '<div class="kprogressbar"><i style="width:' + (filledCount / 100 * 100) + '%"></i></div>' +
      pauseCoverHTML() +
      '</main>' +
      '<aside class="kpanel kpad"><div class="kextra"><span class="ph">칸을 먼저 누르세요</span></div>' +
      '<div class="kkeys k5" id="gKeys"></div><div class="khint">선택한 칸: <b id="gSel">없음</b></div></aside>' +
      '</div>';
    var keys = '<button type="button" class="clearall" data-gkey="clear">전체 지우기</button>';
    [1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(function (n) { keys += '<button type="button" data-gkey="' + n + '">' + n + '</button>'; });
    keys += '<button type="button" data-gkey="0">0</button><button type="button" class="delkey" data-gkey="back">⌫ 하나 지우기</button><button type="button" class="ok" data-gkey="ok">채점</button>';
    $('#gKeys').innerHTML = keys;
    $$('#gridKid button[data-cell]').forEach(function (b) {
      b.addEventListener('click', function () {
        kid.gridSel = +b.getAttribute('data-cell');
        $$('#gridKid button[data-cell]').forEach(function (x) { x.classList.remove('sel'); });
        b.classList.add('sel');
        var r = Math.floor(kid.gridSel / 10), c = kid.gridSel % 10;
        var el = $('#gSel'); if (el) el.textContent = (r + 1) + '행 ' + (c + 1) + '열';
      });
    });
    $$('#screenKid [data-gkey]').forEach(function (b) {
      b.addEventListener('click', function () { gridPress(b.getAttribute('data-gkey')); });
    });
    bindKidHeader();
    tickTimer();
  }
  function gridPress(key) {
    if (kid.paused) return;
    if (kid.gridSel < 0) { showToast('먼저 채울 칸을 눌러 주세요'); return; }
    var r = Math.floor(kid.gridSel / 10), c = kid.gridSel % 10;
    if (key === 'ok') { finishAttempt(); return; }
    if (key === 'back') { kid.grid[r][c] = kid.grid[r][c].slice(0, -1); }
    else if (key === 'clear') { kid.grid[r][c] = ''; }
    else if (kid.grid[r][c].length < 3) kid.grid[r][c] += key;
    var btn = $('#gridKid button[data-cell="' + kid.gridSel + '"]');
    if (btn) { btn.textContent = kid.grid[r][c]; btn.classList.toggle('filled', !!kid.grid[r][c]); }
    var filled = 0; kid.grid.forEach(function (row) { row.forEach(function (v) { if (v !== '') filled++; }); });
    var d = $('#gDone'); if (d) d.textContent = filled + ' / 100';
    var bar = $('#screenKid .kprogressbar i'); if (bar) bar.style.width = (filled) + '%';
  }

  // ---------- 채점 ----------
  function attemptTotal() { return isGrid(stepByCi(S.ci)) ? 100 : 10; }
  function reviewQHTML(p, parts) {
    var arr = Array.isArray(parts) ? parts : [parts];
    var ans = p.ans || {};
    if (ans.ui && ans.ui.kind === 'fracs') {
      var j = 0;
      return String(p.html).replace(/<span class="fracslot"><\/span>/g, function () {
        var v = arr[j++]; return '<span class="rvblank fracv">' + esc(v == null ? '—' : v) + '</span>';
      });
    }
    if (ans.ui && ans.ui.kind === 'vdiv') {
      return String(p.html).replace('<span class="vdivslot"></span>', '<span class="rvblank">' + esc(arr[0] || '—') + '</span>');
    }
    var i = 0;
    return String(p.html).replace(/<span class="blank[^"]*"[^>]*><\/span>/g, function () {
      var v = arr[i++]; return '<span class="rvblank">' + esc(v == null ? '—' : v) + '</span>';
    });
  }
  function gridInfoOf(p) {
    var h = String((p && p.html) || '');
    var opM = h.match(/<th class="corner">([^<]*)<\/th>/);
    var thead = h.match(/<thead>([\s\S]*?)<\/thead>/);
    var cols = [];
    if (thead) { var re = /<th>([^<]*)<\/th>/g, m; while ((m = re.exec(thead[1]))) cols.push(m[1]); }
    var rbody = h.match(/<tbody>([\s\S]*?)<\/tbody>/);
    var rws = [];
    if (rbody) { var re2 = /<tr><th>([^<]*)<\/th>/g, m2; while ((m2 = re2.exec(rbody[1]))) rws.push(m2[1]); }
    return { op: opM ? opM[1] : '', cols: cols, rows: rws };
  }
  // 시계 그리기 채점: 분침은 목표 분과 정확히 같아야 하고, 시침은 목표 시각의 실제 각도
  // ((h%12)*30 + m*0.5)에서 ±12° 이내여야 정답 (1시 30분에 시침을 1·2 정각에 두면 15° 차이 → 오답)
  function clockHandsCheck(p, ca) {
    if (!ca || typeof ca !== 'object') return false;
    if (Number(ca.m) !== Number(p.ans.m)) return false;
    var target = (((p.ans.h % 12) * 30) + p.ans.m * 0.5 + 360) % 360;
    var ha = Number(ca.ha); if (!isFinite(ha)) return false;
    var raw = ((ha - target) % 360 + 360) % 360;
    var diff = raw > 180 ? 360 - raw : raw;
    return diff <= 12;
  }
  function clockHandsLabel(ca) {
    if (!ca) return '';
    var ha = ((Number(ca.ha) % 360) + 360) % 360;
    var hu = ha / 30, lab;
    if (Math.abs(hu - Math.round(hu)) < 1e-6) {
      var hn = Math.round(hu) % 12; if (hn === 0) hn = 12;
      lab = '시침 ' + hn + ' 정각 위치';
    } else {
      var lo = Math.floor(hu); var loH = lo === 0 ? 12 : lo; var hiH = lo + 1 > 12 ? 1 : lo + 1;
      lab = '시침 ' + loH + '·' + hiH + ' 사이';
    }
    return lab + ' · 분침 ' + Number(ca.m) + '분';
  }
  function finishAttempt() {
    var st = stepByCi(S.ci);
    if (isGrid(st)) {
      var filled = 0; kid.grid.forEach(function (r) { r.forEach(function (v) { if (v !== '') filled++; }); });
      if (filled < 100 && !window.confirm('아직 ' + (100 - filled) + '칸이 비어 있어요. 그래도 채점할까요?')) return;
    }
    var ms = Math.round(elapsedNow());
    stopKidTimer();
    kid.paused = false;
    var probs = kid.problems;
    var marks = [], wrongCells = [], gridInfo = null;
    if (isGrid(st)) {
      var rows = probs[0].ans.rows, okAll = true;
      for (var r = 0; r < rows.length; r++) for (var c = 0; c < rows[r].length; c++) {
        if (kid.grid[r][c] === '' || Number(kid.grid[r][c]) !== rows[r][c]) { okAll = false; wrongCells.push([r, c, kid.grid[r][c], rows[r][c]]); }
      }
      marks = [okAll];
      gridInfo = gridInfoOf(probs[0]);
    } else if (isDrawClock(st)) {
      marks = probs.map(function (p, i) { return clockHandsCheck(p, kid.clockAnswers[i]); });
    } else {
      marks = probs.map(function (p, i) { return entryCheck(p, kid.entries[i]); });
    }
    var correct = isGrid(st) ? (100 - wrongCells.length) : marks.filter(Boolean).length;
    var total = attemptTotal();
    var wrong = [], items = [];
    if (!isGrid(st) && isDrawClock(st)) {
      probs.forEach(function (p, i) {
        var ca = kid.clockAnswers[i];
        var my = ca ? clockHandsLabel(ca) : '';
        if (!marks[i]) wrong.push({ i: i, my: my, ans: p.ans.html, html: p.html, parts: [my], fixed: false });
        items.push({ i: i, my: my, ans: p.ans.html, html: p.html, parts: [my], ok: !!marks[i], fixed: false });
      });
    } else if (!isGrid(st)) {
      probs.forEach(function (p, i) {
        var e = kid.entries[i];
        var my = entryDisplay(p, e);
        var parts = entryAnswerParts(p, e);
        var qhtml = reviewQHTML(p, parts);
        if (!marks[i]) wrong.push({ i: i, my: my, ans: p.ans.html, html: qhtml, parts: parts, fixed: false });
        items.push({ i: i, my: my, ans: p.ans.html, html: qhtml, parts: parts, ok: !!marks[i], fixed: false });
      });
    }
    var res = { attempt: S.daily.attempt, ok: correct === total, correct: correct, total: total, ms: ms, wrong: wrong, items: items, wrongCells: wrongCells, newRecord: false, prevBest: null, fixed: false };
    if (isGrid(st)) {
      res.gridInfo = gridInfo;
      res.gridVals = kid.grid.map(function (row) { return row.slice(); });
    }
    var best = S.records[stageKey()];
    res.prevBest = best ? best.ms : null;
    if (res.ok) {
      S.daily.done = true;
      if (res.prevBest === null || ms < res.prevBest) { res.newRecord = true; S.records[stageKey()] = { ms: ms, date: S.daily.date }; }
    } else if (S.daily.results.length + 1 >= 3) {
      S.daily.done = true;
    }
    S.daily.results.push(res);
    recordDailyHistory();
    save();
    kid.res = res;
    kid.phase = 'result';
    renderKidResult();
  }
  // 오답을 정답으로 정정 → 만점 인정
  function fixWrong(idx) {
    var res = kid.res; if (!res || !res.wrong) return;
    var w = res.wrong[idx]; if (!w || w.fixed) return;
    w.fixed = true;
    (res.items || []).forEach(function (it) { if (it.i === w.i) { it.fixed = true; it.ok = true; } });
    var remain = res.wrong.filter(function (x) { return !x.fixed; }).length;
    res.correct = res.total - remain;
    if (remain === 0) {
      res.ok = true; res.fixed = true; res.correct = res.total;
      S.daily.done = true;
      var best = S.records[stageKey()];
      if (!best || res.ms < best.ms) { res.newRecord = true; S.records[stageKey()] = { ms: res.ms, date: S.daily.date }; }
    }
    recordDailyHistory();
    save();
    renderKidResult();
    if (remain === 0) showToast(res.newRecord ? '정정 완료! 10문제 만점 + 신기록 🏆' : '정정 완료! 10문제 만점 🎉');
  }

  function encourage(n, total) {
    var pct = n / total;
    if (pct >= 0.8) return '아깝다! ' + n + '개나 맞았어.<br>틀린 문제를 함께 보면 <span class="big">다 맞힐 수 있어!</span> 💪';
    if (pct >= 0.5) return '좋아, ' + n + '개나 맞혔어!<br>틀린 문제를 보며 <span class="big">한 번 더 도전해 보자!</span> 🌟';
    return '도전한 것만으로 멋져!<br>천천히 다시 해 보면 <span class="big">분명 늘어!</span> 🌈';
  }

  function buildReviewHTML(res) {
    var st = stepByCi(S.ci);
    if (isGrid(st)) {
      if (res.wrongCells && res.wrongCells.length) {
        return '<div class="res-wrong"><h5>틀린 칸 ' + res.wrongCells.length + '개 (정답은 정답지에서 볼 수 있어요)</h5>' +
          '<div class="gridkid" style="margin-top:4px">' + gridReviewHTML(res) + '</div></div>';
      }
      return '';
    }
    var items = res.items || [];
    var wrong = res.wrong || [];
    if (!items.length && wrong.length) {
      items = wrong.map(function (w) { return { i: w.i, my: w.my, ans: w.ans, html: w.html, ok: false, fixed: w.fixed }; });
    }
    if (!items.length) return '';
    var widx = {};
    wrong.forEach(function (w, wi) { widx[w.i] = wi; });
    var unfixed = 0;
    var rows = items.map(function (it) {
      var wi = widx.hasOwnProperty(it.i) ? widx[it.i] : -1;
      var w = wi >= 0 ? wrong[wi] : null;
      var isFixed = !!(w && w.fixed);
      var ok = !!(it.ok || isFixed);
      if (!ok) unfixed++;
      return '<div class="rrow ' + (ok ? 'ok' : 'bad') + (isFixed ? ' fixed' : '') + '" data-ri="' + it.i + '">' +
        '<span class="rn">' + (it.i + 1) + '</span>' +
        '<span class="rq">' + it.html + '</span>' +
        '<span class="rmeta">' +
        '<span class="rma">내 답 <b>' + esc(it.my || '—') + '</b></span>' +
        '<span class="rans">정답 <span class="rv">' + (isFixed ? '✔ 인정' : it.ans) + '</span></span>' +
        (ok ? '' : '<button class="fixbtn" data-fix="' + wi + '">정답으로 정정</button>') +
        '</span>' +
        '</div>';
    }).join('');
    var title = unfixed
      ? '오답 점검 — 아이와 함께 확인해요 <em>' + unfixed + '문제 틀림</em> <b>· 내가 쓴 답 전체 보기</b>'
      : '10문제 모두 맞혔어요 <b>· 내가 쓴 답과 정답 전체 보기</b>';
    return '<div class="res-wrong"><h5>' + title + '</h5><div class="rlist">' + rows + '</div></div>';
  }

  function pad2n(n) { return String(n).padStart(2, '0'); }
  function calendarCardHTML() {
    if (!calView) resetCalView();
    var y = calView.getFullYear(), mo = calView.getMonth();
    var today = todayStr();
    var first = new Date(y, mo, 1).getDay();
    var dim = new Date(y, mo + 1, 0).getDate();
    var hist = (S.history && typeof S.history === 'object') ? S.history : {};
    var counts = [0, 0, 0], cells = '';
    for (var b = 0; b < first; b++) cells += '<span class="calday empty" aria-hidden="true"></span>';
    for (var d = 1; d <= dim; d++) {
      var k = y + '-' + pad2n(mo + 1) + '-' + pad2n(d);
      var rec = hist[k];
      var att = (rec && rec.done !== false) ? Math.floor(Number(rec.attempt)) : 0;
      if (!(att >= 1 && att <= 3)) att = 0;
      if (att) counts[att - 1]++;
      var cls = 'calday' + (att ? ' a' + att : '') + (k === today ? ' today' : '') + (k > today ? ' future' : '');
      cells += '<span class="' + cls + '" data-date="' + k + '"><b>' + d + '</b></span>';
    }
    var tail = (7 - ((first + dim) % 7)) % 7;
    for (var a = 0; a < tail; a++) cells += '<span class="calday empty" aria-hidden="true"></span>';
    var week = ['일', '월', '화', '수', '목', '금', '토'].map(function (w) { return '<span>' + w + '</span>'; }).join('');
    return '<div class="sidecard calcard" id="mathCal">' +
      '<div class="cal-head"><h4><b id="calTitle">' + y + '년 ' + (mo + 1) + '월</b> 연산 달력</h4>' +
      '<div class="cal-nav"><button type="button" class="calnav" id="calPrev" aria-label="이전 달" title="이전 달">‹</button><button type="button" class="calnav" id="calNext" aria-label="다음 달" title="다음 달">›</button></div></div>' +
      '<div class="cal-week">' + week + '</div>' +
      '<div class="cal-grid">' + cells + '</div>' +
      '<div class="cal-legend"><span><i class="dot a1"></i>1차 끝 ' + counts[0] + '일</span><em> · </em><span><i class="dot a2"></i>2차 ' + counts[1] + '일</span><em> · </em><span><i class="dot a3"></i>3차 ' + counts[2] + '일</span></div>' +
      '</div>';
  }
  function bindCalendar() {
    var pv = $('#calPrev'), nx = $('#calNext');
    if (pv) pv.addEventListener('click', function () { calView = new Date(calView.getFullYear(), calView.getMonth() - 1, 1); renderKidResult(); });
    if (nx) nx.addEventListener('click', function () { calView = new Date(calView.getFullYear(), calView.getMonth() + 1, 1); renderKidResult(); });
  }

  function renderKidResult() {
    var st = stepByCi(S.ci), best = S.records[stageKey()];
    if (!calView) resetCalView();
    var res = kid.res || S.daily.results[S.daily.results.length - 1];
    if (!res) return;
    if (!kid.res) kid.res = res;
    var att = res.attempt, done = S.daily.done, total = res.total || attemptTotal();
    var main, side = '';
    var remain = (res.wrong || []).filter(function (w) { return !w.fixed; }).length;
    var reviewHTML = buildReviewHTML(res);

    if (res.ok) {
      var headline, chips;
      if (res.newRecord) {
        headline = '와! 만점 받고 <em>최고 기록까지</em> 깼어!';
        var diff = res.prevBest !== null ? Math.max(0, Math.round((res.prevBest - res.ms) / 100) / 10) : null;
        chips = '<span class="recchip hot">🎉🏆 신기록! ' + (res.prevBest !== null ? '이전 최고 ' + fmtShort(res.prevBest) + ' → ' + fmtShort(res.ms) + ' (' + diff + '초 빨라요!)' : '이 단계 첫 최고 기록!') + '</span>';
      } else {
        headline = total + (isGrid(st) ? '칸 <em>모두 맞혔어!</em>' : '문제 <em>모두 맞혔어!</em>') + ' 오늘 연산 끝!';
        chips = '<span class="recchip">' + (isGrid(st) ? '100칸 만점!' : '10문제 만점!') + '</span>' + (res.prevBest !== null ? '<span class="recchip plain">최고 기록은 ' + fmtShort(res.prevBest) + ' · 이번 기록 ' + fmtShort(res.ms) + '</span>' : '');
      }
      main = '<div class="res-top"><div class="scorebig"><b>' + res.correct + '</b><small>/ ' + total + '</small></div><div><div class="res-title">' + att + '차 도전 결과' + (res.fixed ? ' · 오답 정정 완료' : '') + (res.newRecord ? ' · <span style="color:var(--orange-d)">🎉🏆 신기록!</span>' : '') + '</div><div class="res-headline">' + headline + '</div></div></div>' +
        '<div class="res-time"><span class="timepill">⏱️ 걸린 시간 ' + fmtTime(res.ms) + '</span>' + chips + '</div>' +
        '<div class="encourage" style="font-size:15.5px;color:var(--green-d);margin-top:5px">✅ 오늘 연산 공부 끝! ' + dateKo() + ' ' + (res.newRecord ? '🏆' : '🎉') + '</div>' +
        (reviewHTML || '<div class="res-emoji">' + (res.newRecord ? '🏆' : '🎉') + '</div>') +
        '<div class="res-actions"><span class="donechip">🎉 오늘의 도전 완료</span><span style="font-size:12px;color:var(--ink3);font-weight:700">내일 다시 새로운 도전이 기다려요</span></div>';
    } else {
      var last = att >= 3;
      var checkHTML = reviewHTML;
      main = '<div class="res-top"><div class="scorebig"><b>' + res.correct + '</b><small>/ ' + total + '</small></div><div><div class="res-title">' + att + '차 도전 결과</div><div class="res-headline">아쉽지만 잘했어요!</div></div></div>' +
        '<div class="res-time"><span class="timepill">⏱️ 걸린 시간 ' + fmtTime(res.ms) + '</span><span class="recchip plain">이번 기록 ' + fmtShort(res.ms) + '</span></div>' +
        (checkHTML || '<div class="encourage">' + encourage(res.correct, total) + '</div>') +
        '<div class="res-actions">' +
        (remain === 0 && !isGrid(st) ? '<span class="donechip">오답을 모두 정정했어요 — 아래 확인을 누르면 만점이 돼요</span>' : '') +
        (!last ? '<button class="nextbtn" id="btnNextAttempt">🔥 ' + (att + 1) + '차 새 문제 도전하기</button>' : '<div class="donechip blue">✅ 오늘의 도전 3번을 모두 마쳤어요! 내일 또 만나요 👋</div>') + '</div>';
    }

    // 사이드
    var tl = '';
    [1, 2, 3].forEach(function (n) {
      var r = S.daily.results[n - 1];
      if (r) tl += '<div class="tlrow ' + ((r.ok) ? 'ok' : 'fail') + '"><span class="tn">' + n + '차</span><span>' + (r.ok ? (r.fixed ? '정정 만점' : '🎉 만점!') : r.correct + ' / ' + (r.total || 10)) + '</span><span class="ts">' + (r.ok ? '✓ 완료' : '· 아쉬움') + ' · ' + fmtTime(r.ms) + '</span></div>';
      else if (n === att + 1 && !done) tl += '<div class="tlrow next"><span class="tn">' + n + '차</span><span>새 문제</span><span class="ts">다음 도전</span></div>';
      else tl += '<div class="tlrow"><span class="tn">' + n + '차</span><span style="color:var(--ink3)">' + (n === 3 ? '마지막 도전' : '준비') + '</span><span class="ts"></span></div>';
    });
    var badges = '';
    if (res.ok) {
      if (res.newRecord) badges += '<span class="badge gold">🏆 신기록</span>';
      badges += '<span class="badge green">⭐ ' + (isGrid(st) ? '100칸 만점' : '10문제 만점') + '</span>';
      badges += '<span class="badge">⏱ ' + fmtTime(res.ms) + '</span>';
    } else {
      badges += '<span class="badge">⏱ ' + fmtTime(res.ms) + '</span><span class="badge">정답 ' + res.correct + '/' + total + '</span>';
    }
    side = '<div class="sidecard"><h4>오늘의 도전</h4><div class="tl">' + tl + '</div></div>' +
      '<div class="sidecard"><h4>이 단계 최고 기록</h4><div class="bigbest"><div><div class="lb">🏆 ' + st.grade + '학년 · ' + esc(st.chLabel) + '</div><div class="lv">' + (best ? fmtBest(best.ms) : '—') + '</div></div><div class="ls">' + st.no + ') ' + esc(st.title) + '</div></div><div class="badges" style="margin-top:7px">' + badges + '</div><div class="note">같은 단계(학년·학기·단원·세부 유형) 안에서만 최고 기록을 견줘요. 오답을 정정해 만점이 되어도 똑같이 인정해요.</div></div>' +
      calendarCardHTML();

    var cls = res.ok ? 'perfect' : (res.wrong && res.wrong.length ? 'check' : 'miss');
    $('#screenKid').innerHTML = kidHeaderHTML(res.ms) + '<div class="kres ' + cls + '"><div class="maincard">' + main + '</div><div class="side">' + side + '</div></div>';
    bindKidHeader();
    bindCalendar();
    var bn = $('#btnNextAttempt'); if (bn) bn.addEventListener('click', function () { if (S.daily.attempt >= 3) return; S.daily.attempt++; save(); kid.phase = 'ready'; kid.res = null; stopKidTimer(); render(); });
    $$('[data-fix]').forEach(function (b) { b.addEventListener('click', function () { fixWrong(+b.getAttribute('data-fix')); }); });
  }
  function resumeCount(res) { return (res.wrong || []).filter(function (w) { return !w.fixed; }).length; }
  function gridReviewHTML(res) {
    var p = kid.problems[0];
    var info = res.gridInfo || (p ? gridInfoOf(p) : null);
    if (!info) return '';
    var bad = {};
    (res.wrongCells || []).forEach(function (w) { bad[w[0] + ':' + w[1]] = 1; });
    var vals = res.gridVals || kid.grid || null;
    var cols = info.cols || [], rws = info.rows || [];
    var html = '<table><thead><tr><th class="corner">' + esc(info.op || '') + '</th>';
    cols.forEach(function (c) { html += '<th>' + esc(c) + '</th>'; });
    html += '</tr></thead><tbody>';
    for (var r = 0; r < rws.length; r++) {
      html += '<tr><th>' + esc(rws[r]) + '</th>';
      for (var c = 0; c < cols.length; c++) {
        var v = vals && vals[r] ? (vals[r][c] === '' || vals[r][c] == null ? '—' : vals[r][c]) : '—';
        html += '<td><button class="' + (bad[r + ':' + c] ? 'bad' : 'good') + '">' + esc(String(v)) + '</button></td>';
      }
      html += '</tr>';
    }
    return html + '</tbody></table>';
  }

  // ---------- 키보드 ----------
  document.addEventListener('keydown', function (e) {
    if (S.mode !== 'kid' || !$('#screenKid') || kid.phase !== 'solve') return;
    if (isGrid(stepByCi(S.ci))) return;
    var p = kid.problems[kid.cur], ent = kid.entries[kid.cur];
    if (/^[0-9]$/.test(e.key)) { kidPress(e.key); e.preventDefault(); }
    else if (e.key === 'Backspace') { kidPress('back'); e.preventDefault(); }
    else if (e.key === 'Delete' || e.key === 'Escape') { kidPress('clear'); e.preventDefault(); }
    else if (e.key === 'Enter') { kidPress('ok'); e.preventDefault(); }
    else if (ent && ent.ui === 'sym' && (e.key === '<' || e.key === '>' || e.key === '=')) { kidPress(e.key); e.preventDefault(); }
    else if ('.' === e.key || '/' === e.key || ',' === e.key || ':' === e.key) { var ex = MD.extraKeys(p.ans); if (ex.indexOf(e.key) >= 0) { kidPress(e.key); e.preventDefault(); } }
  });
  window.addEventListener('resize', function () {
    if (kid.phase === 'solve') { var e = kid.entries[kid.cur]; if (e && e.ui === 'vgrid') updateVLine(); }
  });
  // iOS/iPadOS Safari 두 번 탭 확대·핀치 줌 방지
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); }, { passive: false });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); }, { passive: false });

  // 화면 높이: 아이패드 사파리·홈 화면 PWA에서 100vh가 실제 보이는 영역보다 커서 하단이 잘리던 문제 대응
  function syncAppHeight() {
    var vv = window.visualViewport;
    var h = Math.round((vv && vv.height) ? vv.height : window.innerHeight);
    if (h > 0) document.documentElement.style.setProperty('--app-h', h + 'px');
  }
  syncAppHeight();
  window.addEventListener('resize', syncAppHeight);
  window.addEventListener('orientationchange', function () { syncAppHeight(); setTimeout(syncAppHeight, 150); setTimeout(syncAppHeight, 450); });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncAppHeight);
    window.visualViewport.addEventListener('scroll', syncAppHeight);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) syncAppHeight(); });

  window.MDApp = {
    go: function (ci) { stopKidTimer(); S.mode = 'parent'; S.ci = ci; S.code = MD.makeCode(ci); S.view = 'worksheet'; save(); render(); },
    kid: function (ci) { stopKidTimer(); S.mode = 'kid'; S.ci = ci; S.code = MD.makeCode(ci); save(); kid.phase = 'ready'; kid.res = null; kid.problems = []; kid.entries = []; S.daily = null; render(); },
    start: function () { if (kid.phase === 'ready') startAttempt(); },
    list: function () { return FLAT.map(function (f) { return f.ci + '|' + f.grade + '-' + f.sem + '-' + f.ch + '-' + f.no + '|' + f.title + '|' + f.gen; }); },
    prep: function (ci) { S.ci = ci; S.code = MD.makeCode(ci); save(); updatePrintSheet(); },
    answerHTML: function (ci) { var st = stepByCi(ci); var ps = MD.genWorksheet(st.gen, 'PREVIEW' + ci, st.p); return ps.map(function (p) { return answeredProblemHTML(p); }).join('\n'); },
    kidInfo: function () {
      function plainOf(a) {
        if (!a) return '';
        function ff(f) { if (f.d === 1) return String(f.n); if (f.n > f.d) return Math.floor(f.n / f.d) + ' ' + (f.n % f.d) + '/' + f.d; return f.n + '/' + f.d; }
        if (a.k === 'num') return ff(a.f);
        if (a.k === 'sym') return a.v;
        if (a.k === 'time' || a.k === 'clock') return a.h + ':' + a.m;
        if (a.k === 'series') return a.items.map(ff).join(',');
        if (a.k === 'ratio2') return ff(a.items[0]) + ':' + ff(a.items[1]);
        if (a.k === 'rem') return ff(a.q) + '⋯' + ff(a.r);
        return '';
      }
      return { phase: kid.phase, cur: kid.cur, answers: kid.problems.map(function (p) { return p.ans.html; }), plain: kid.problems.map(function (p) { return plainOf(p.ans); }), kinds: kid.problems.map(function (p) { return p.ans.k; }), uis: kid.problems.map(function (p) { return uiOf(p); }), ansData: kid.problems.map(function (p) { var a = p.ans || {}; return { k: a.k, f: a.f || null, q: a.q || null, r: a.r || null, h: a.h, m: a.m, idx: a.idx, html: a.html, parts: a.parts || null, ui: a.ui || null, units: a.units || null, total: a.total || null, v: a.v || null, items: a.items || null, rows: a.rows || null }; }), clock: kid.clock, grid: kid.grid, entries: kid.entries, parts: kid.entries ? kid.entries.map(function (e, i) { return entryAnswerParts(kid.problems[i], e); }) : [], res: kid.res ? { ok: kid.res.ok, correct: kid.res.correct, total: kid.res.total, newRecord: kid.res.newRecord, fixed: kid.res.fixed, reviewCount: kid.res.items ? kid.res.items.length : 0, my: kid.res.items ? kid.res.items.map(function (x) { return x.my; }) : [] } : null, daily: S.daily ? { attempt: S.daily.attempt, done: S.daily.done } : null, done: (kid.done || []).slice(), editing: !!kid.editing, paused: !!kid.paused, elapsed: kid.phase === 'solve' ? elapsedNow() : 0 }; },
    setClock: function (h, m, haDeg) {
      var ha = (haDeg !== undefined) ? haDeg : (((h % 12) + m / 60) * 30);
      kid.clock = { ha: ((ha % 360) + 360) % 360, m: m, mode: (kid.clock && kid.clock.mode) || 'hour' };
      kid.clockTouched = true; redrawClock();
    },
    setHandMode: function (mode) { if (kid.clock) { kid.clock.mode = mode; redrawClock(); } },
    find: function (q) { return FLAT.filter(function (f) { return f.title.indexOf(q) >= 0; }).map(function (f) { return f.ci; }); }
  };
  try { updatePrintSheet(); } catch (e) { }
  render();
})();
