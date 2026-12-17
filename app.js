/* 일일 연산 챌린지 v3 — 앱 로직 (보호자 모드 · 아이 모드 · 오답 정정) */
(function () {
  'use strict';
  var MD = window.MathDaily;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  // ---------- 교육과정 평탄화 ----------
  var FLAT = [];
  CURRICULUM.forEach(function (g) {
    g.chapters.forEach(function (ch) {
      ch.steps.forEach(function (st) {
        FLAT.push({ ci: FLAT.length, grade: g.grade, sem: g.sem, ch: ch.no, chTitle: ch.title, no: st.no, title: st.title, ins: st.ins, gen: st.gen, p: st.p || {} });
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
    return { mode: null, ci: 0, code: '', view: 'worksheet', records: {}, daily: null, pin: '', recent: [] };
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
      '<div class="ws-line1"><span class="ws-grade">' + st.grade + '학년 ' + (st.sem === 3 ? '보충학습' : st.sem + '학기') + '</span><span class="ws-sep">·</span><span class="ws-chapter">' + esc(st.chTitle) + '</span>' +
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
    var lines = workLineCount(st);
    var items = probs.map(function (p, i) {
      var wl = lines ? '<span class="wlines">' + new Array(lines + 1).join('<i></i>') + '</span>' : '';
      return '<div class="ws-item"><div class="ws-num">' + (i + 1) + '</div><div class="ws-body">' + p.html + wl + '</div></div>';
    }).join('');
    return sheetHeadHTML(st, code) + nameRowHTML() + '<div class="ws-grid">' + items + '</div>';
  }
  function updatePrintSheet() {
    var st = stepByCi(S.ci);
    var ps = $('#printSheet');
    ps.className = 'sheet ' + sizeClass(st) + (isGrid(st) ? ' gridsheet' : '');
    ps.innerHTML = buildSheetHTML(getProbs(S.ci, S.code), st, S.code);
    document.body.classList.toggle('gridmode', isGrid(st));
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
      '<div class="sb-top"><span class="sg"><b>' + st.grade + '학년 ' + (st.sem === 3 ? '보충학습' : st.sem + '학기') + '</b> · ' + esc(st.chTitle) + '</span>' +
      '<button class="chgbtn" id="btnPick">바꾸기 <span>▾</span></button></div>' +
      '<div class="st"><em>' + st.no + ')</em>' + esc(st.title) + '</div>' +
      '<div class="si">' + esc(st.ins) + '</div>' +
      '</section>' +
      '<section class="card paper-card">' +
      '<div class="pc-head"><span class="setno">#' + S.code + '</span><span class="meta">' + cnt + '</span><button class="smallbtn" id="btnNewCode">🔄 다른 문제지</button></div>' +
      '<div class="paper-shell"><div class="sheet preview-sheet ' + sizeClass(st) + (isGrid(st) ? ' gridsheet' : '') + '" id="sheetPreview">' + sheet + '</div></div>' +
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
    var chHTML = chs.map(function (c) { return '<button class="chip soft' + (c.no === pk.ch ? ' on' : '') + '" data-pc="' + c.no + '">' + esc(c.title) + '</button>'; }).join('');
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
    var mEl = $('#modalRoot .modal'); if (mEl) mEl.classList.add('sheet-modal');
    var back = $('#modalRoot .modal-back'); if (back) back.classList.add('sheetback');
    $('#pkClose').addEventListener('click', closeModal);
    $('#pkCancel').addEventListener('click', closeModal);
    $$('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { pk.grade = +b.getAttribute('data-pg'); pk.sem = semestersOf(pk.grade)[0]; renderPickerSheet(); }); });
    $$('[data-ps]').forEach(function (b) { b.addEventListener('click', function () { pk.sem = +b.getAttribute('data-ps'); renderPickerSheet(); }); });
    $$('[data-pc]').forEach(function (b) { b.addEventListener('click', function () { pk.ch = +b.getAttribute('data-pc'); renderPickerSheet(); }); });
    $$('[data-pci]').forEach(function (b) { b.addEventListener('click', function () { selectCi(+b.getAttribute('data-pci')); }); });
  }
  function answerViewHTML() {
    var st = stepByCi(S.ci), probs = getProbs(S.ci, S.code);
    var rows = probs.map(function (p, i) {
      return '<div class="ans-item"><div class="ans-no">' + (i + 1) + '</div><div class="ans-body"><div class="ans-q">' + MD.withAnswer(p.html, p.ans.html) + '</div><div class="ans-s">풀이: ' + esc(p.sol) + '</div></div></div>';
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
      '<div class="pc-head"><span class="setno">#' + S.code + '</span><span class="meta">' + st.grade + '학년 ' + (st.sem === 3 ? '보충' : st.sem + '학기') + ' · ' + esc(st.chTitle) + ' · ' + st.no + ') ' + esc(st.title) + '</span></div>' +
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
      S.ci = ci; S.code = MD.makeCode(ci); S.view = 'worksheet'; ansErr = ''; S.daily = null;
      kid.phase = 'ready'; kid.res = null; kid.problems = [];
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
      '<div style="font-size:10.5px;color:var(--ink3);line-height:1.5;padding:0 2px">일일 연산 챌린지 v3.1 · 기기 localStorage에만 저장 · 서버로 보내는 정보 없음 · 아이 모드의 보호자 버튼은 바로 전환돼요</div>'
    );
    $('#setClose').addEventListener('click', closeModal);
    $('#btnExport').addEventListener('click', exportData);
    $('#btnImport').addEventListener('click', function () { $('#importFile').click(); });
    $('#importFile').addEventListener('change', function (e) { var f = e.target.files && e.target.files[0]; if (!f) return; var rd = new FileReader(); rd.onload = function () { importData(String(rd.result || '')); }; rd.readAsText(f); });
    $('#btnResetDaily').addEventListener('click', function () { S.daily = null; save(); closeModal(); showToast('오늘의 도전을 초기화했어요'); if (S.mode === 'kid') { stopKidTimer(); kid.phase = 'ready'; render(); } });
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
    phase: 'ready', cur: 0, inputs: [], problems: [], timerStart: 0, timerId: null, pen: false,
    grid: null, gridSel: -1, clock: null, clockTouched: false, clockAnswers: [], res: null,
    vcells: [], vsels: [], vdirs: []
  };
  function enterKidMode() { S.mode = 'kid'; kid.phase = 'ready'; kid.problems = []; kid.res = null; stopKidTimer(); save(); render(); }
  function enterParentMode() { stopKidTimer(); S.mode = 'parent'; save(); render(); }
  function ensureDaily() {
    var t = todayStr();
    if (!S.daily || S.daily.date !== t || S.daily.ci !== S.ci) { S.daily = { date: t, ci: S.ci, attempt: 1, results: [], done: false }; save(); }
  }
  function stopKidTimer() { if (kid.timerId) { clearInterval(kid.timerId); kid.timerId = null; } }
  function tickTimer() { if (kid.phase !== 'solve') return; var el = document.getElementById('kTimerVal'); if (el) el.textContent = fmtTime(performance.now() - kid.timerStart); }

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
    if (S.daily.results.length >= S.daily.attempt) { kid.phase = 'result'; renderKidResult(); }
    else { kid.phase = 'ready'; kid.res = null; renderKidReady(); }
  }
  function startAttempt() {
    var st = stepByCi(S.ci);
    ensureDaily();
    var seed = S.daily.date + '|' + S.ci + '|' + S.daily.attempt;
    kid.problems = MD.genWorksheet(st.gen, seed, st.p);
    kid.inputs = kid.problems.map(function () { return ''; });
    kid.vcells = kid.problems.map(function () { return ['', '', '', '', '']; });
    kid.vdirs = kid.problems.map(function (p) { return (String((p.ans && p.ans.html) || '').indexOf('.') >= 0) ? 1 : -1; });
    kid.vsels = kid.problems.map(function (p) { return (String((p.ans && p.ans.html) || '').indexOf('.') >= 0) ? 0 : 4; });
    kid.cur = 0; kid.phase = 'solve'; kid.pen = false; kid.res = null; kid.clockTouched = false;
    if (isGrid(st)) {
      var rows = kid.problems[0].ans.rows;
      kid.grid = rows.map(function (r) { return r.map(function () { return ''; }); });
      kid.gridSel = -1;
    } else { kid.grid = null; }
    if (isDrawClock(st)) { kid.clock = { h: 12, m: 0 }; kid.clockTouched = false; kid.clockAnswers = []; }
    else { kid.clock = null; kid.clockAnswers = []; }
    stopKidTimer();
    kid.timerStart = performance.now();
    kid.timerId = setInterval(tickTimer, 100);
    renderKidSolve();
  }

  // ---------- 세로셈 5칸 고정 격자 ----------
  function usesVGrid(st, p) {
    return !!(isVert(st) && p && p.ans && p.ans.k === 'num' && /<span class="blank[^"]*"[^>]*><\/span>/.test(String(p.html)));
  }
  function vGridJoined(i) {
    var c = kid.vcells[i] || [], out = '';
    for (var j = 0; j < 5; j++) if (c[j]) out += c[j];
    return out;
  }
  function vGridHTML(i) {
    var cells = kid.vcells[i] || ['', '', '', '', ''];
    var sel = (kid.vsels[i] == null) ? 4 : kid.vsels[i];
    var out = '<span class="vgrid" id="vGrid">';
    for (var j = 0; j < 5; j++) out += '<button type="button" class="vcell' + (j === sel ? ' sel' : '') + '" data-vcell="' + j + '">' + esc(cells[j] || '') + '</button>';
    return out + '</span>';
  }
  function vGridProblemHTML(i) {
    var p = kid.problems[i];
    return String(p.html).replace(/<span class="blank[^"]*"[^>]*><\/span>/, vGridHTML(i));
  }
  function updateVGrid() {
    var gridEl = document.getElementById('vGrid'); if (!gridEl) return;
    var i = kid.cur, cells = kid.vcells[i] || [], sel = kid.vsels[i];
    $$('[data-vcell]', gridEl).forEach(function (b, idx) {
      b.textContent = cells[idx] || '';
      b.classList.toggle('sel', idx === sel);
    });
    kid.inputs[i] = vGridJoined(i);
  }
  function vGridBackspace() {
    var i = kid.cur, cells = kid.vcells[i], sel = (kid.vsels[i] == null) ? 4 : kid.vsels[i];
    if (cells[sel]) { cells[sel] = ''; updateVGrid(); return; }
    for (var j = sel + 1; j < 5; j++) { if (cells[j]) { cells[j] = ''; kid.vsels[i] = j; updateVGrid(); return; } }
    for (var k = sel - 1; k >= 0; k--) { if (cells[k]) { cells[k] = ''; kid.vsels[i] = k; updateVGrid(); return; } }
  }
  function answerTextFor(i) {
    var st = stepByCi(S.ci), p = kid.problems[i];
    if (isGrid(st)) return kid.grid;
    if (isDrawClock(st)) return kid.clockAnswers[i] || { h: kid.clock.h, m: kid.clock.m };
    if (p && usesVGrid(st, p)) return vGridJoined(i);
    return kid.inputs[i];
  }
  function formatVGridForDisplay(p, raw) {
    var ansHtml = String((p.ans && p.ans.html) || '').replace(/<[^>]+>/g, '');
    if (ansHtml.indexOf('.') < 0 || !/^[0-9]+$/.test(raw || '')) return raw;
    var exp = parseFloat(ansHtml.replace(/[^0-9.]/g, ''));
    if (!isFinite(exp)) return raw;
    function tryMatch(s) {
      for (var cut = 0; cut <= s.length; cut++) {
        var cand = cut === s.length ? s : s.slice(0, cut) + '.' + s.slice(cut);
        if (Math.abs(parseFloat(cand) - exp) < 1e-9) return cand;
      }
      return null;
    }
    return tryMatch(raw) || tryMatch('0' + raw) || raw;
  }
  function displayAnswerFor(i) {
    var st = stepByCi(S.ci), p = kid.problems[i];
    if (isGrid(st)) return '';
    if (isDrawClock(st)) { var a = kid.clockAnswers[i]; return a ? (a.h + '시 ' + (a.m ? a.m + '분' : '정각')) : ''; }
    if (p && usesVGrid(st, p)) return formatVGridForDisplay(p, vGridJoined(i));
    return kid.inputs[i] || '';
  }
  function reviewQHTML(p, val) {
    var html = String(p.html);
    return html.replace(/<span class="blank[^"]*"[^>]*><\/span>/, '<span class="rvblank">' + esc(val || '') + '</span>');
  }
  // 세로셈 5칸 격자 채점: 입력된 숫자만 조합해 정답과 비교 (소수 답은 소수점을 뺀 숫자도 같은 수면 정답)
  function checkVGridAns(p, raw) {
    if (!raw) return false;
    if (MD.checkAnswer(p.ans, raw)) return true;
    var ansHtml = String((p.ans && p.ans.html) || '').replace(/<[^>]+>/g, '');
    if (ansHtml.indexOf('.') < 0 || !/^[0-9]+$/.test(raw)) return false;
    var exp = parseFloat(ansHtml.replace(/[^0-9.]/g, ''));
    if (!isFinite(exp)) return false;
    function match(s) {
      for (var cut = 0; cut <= s.length; cut++) {
        var cand = cut === s.length ? s : s.slice(0, cut) + '.' + s.slice(cut);
        if (Math.abs(parseFloat(cand) - exp) < 1e-9) return true;
      }
      return false;
    }
    if (match(raw)) return true;
    var padded = '0' + raw;
    return match(padded);
  }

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
    var tval = kid.phase === 'solve' ? fmtTime(performance.now() - kid.timerStart) : (kid.phase === 'ready' ? fmtTime(0) : fmtTime(resMs || 0));
    var stInfo = st.grade + '학년 ' + (st.sem === 3 ? '보충' : st.sem + '학기') + ' · ' + esc(st.chTitle) + ' · ' + st.no + ') ' + esc(st.title);
    return '<header class="khead">' +
      '<div class="kbrand"><img class="logo" src="assets/icon-180.png" alt=""><div><strong>일일 연산 챌린지</strong>' +
      '<button type="button" class="kstagesel" id="btnKidPick"><span class="kstxt">' + stInfo + '</span><b class="kschg">단계 바꾸기 ▾</b></button></div></div>' +
      '<div class="kstage">' + stage + '</div>' +
      '<div class="ktimer">' +
      '<div class="timerbox"><span class="tl">⏱ 걸린 시간</span><span class="tv" id="kTimerVal">' + tval + '</span></div>' +
      '<div class="bestbox"><span class="bl">🏆 이 단계 최고 기록</span><span class="bv" id="kBestVal">' + (best ? fmtBest(best.ms) : '아직 없음') + '</span><span class="bs">' + st.grade + '학년 ' + st.no + ') ' + esc(st.title) + '</span></div>' +
      '<button class="kparent" id="btnKidParent">🔒 보호자</button>' +
      '</div></header>';
  }
  function bindKidHeader() {
    var kb = $('#btnKidParent'); if (kb) kb.addEventListener('click', enterParentMode);
    var kp = $('#btnKidPick'); if (kp) kp.addEventListener('click', openPickerSheet);
  }
  function stageKey() { var st = stepByCi(S.ci); return st.grade + ':' + st.sem + ':' + st.ch + ':' + st.no; }

  function renderKidReady() {
    var st = stepByCi(S.ci), att = S.daily.attempt;
    var gridNote = isGrid(st) ? '100칸 표가 나오고' : '1번 문제가 나오고';
    $('#screenKid').innerHTML = kidHeaderHTML(0) +
      '<div class="kready"><div class="readycard">' +
      '<div class="ready-badge">🎒 오늘의 연산 · ' + att + '차 도전' + (att === 3 ? ' (마지막)' : '') + '</div>' +
      '<div class="ready-grade">' + st.grade + '학년 ' + (st.sem === 3 ? '보충학습' : st.sem + '학기') + ' · ' + esc(st.chTitle) + '</div>' +
      '<div class="ready-title">' + st.no + ') ' + esc(st.title) + '</div>' +
      '<div class="ready-inst">' + esc(st.ins) + '</div>' +
      '<div class="ready-note">▶ 시작하기를 누르면 ' + gridNote + ' 그때부터 <b>걸린 시간</b>이 재져요.<br>보호자 모드로 나가지 않고도 위 <b>단계 바꾸기</b>로 학년·학기·단원·유형을 바로 고를 수 있어요.</div>' +
      '<div class="ready-btns"><button type="button" class="pickbtn" id="btnReadyPick">단계 바꾸기 ▾</button><button type="button" class="startbtn" id="btnStart">▶ 시작하기</button></div>' +
      '</div></div>';
    bindKidHeader();
    $('#btnStart').addEventListener('click', function () { startAttempt(); });
    var rp = $('#btnReadyPick'); if (rp) rp.addEventListener('click', openPickerSheet);
  }

  function kidProblemHTML(p, val) {
    var html = String(p.html);
    var first = true;
    return html.replace(/<span class="blank([^"]*)"([^>]*)><\/span>/g, function (m, extra, attrs) {
      if (!first) return m;
      first = false;
      return '<span class="blank kblank' + extra + (val ? '' : ' empty') + '" id="kBlank"' + attrs + '>' + esc(val || '') + '</span>';
    });
  }

  function renderKidSolve() {
    var st = stepByCi(S.ci), p = kid.problems[kid.cur];
    if (isGrid(st)) return renderKidGrid();
    var vg = usesVGrid(st, p);
    var vDec = vg && String((p.ans && p.ans.html) || '').indexOf('.') >= 0;
    var val = kid.inputs[kid.cur];
    var extra = (st.grade <= 2 && p.ans.k === 'num') ? [] : MD.extraKeys(p.ans);
    if (vg) extra = [];
    var extraHTML = extra.length ? extra.map(function (k) { return '<button type="button" data-x="' + esc(k) + '">' + (k === ' ' ? '␣' : esc(k)) + '</button>'; }).join('') : '<span class="ph">' + (vg ? (vDec ? '소수점은 빼고 숫자만 · 왼쪽 칸부터' : '자리 칸에 한 숫자씩 · 일의 자리부터') : '숫자만 입력하면 돼요') + '</span>';
    var list = '';
    for (var i = 0; i < 10; i++) {
      var cls = i < kid.cur ? 'done' : (i === kid.cur ? 'cur' : '');
      var txt = i < kid.cur ? '완료' : (i === kid.cur ? '푸는 중' : '');
      list += '<div class="kli ' + cls + '"><span class="n">' + (i + 1) + '</span><span class="t">' + (i + 1) + '번 ' + txt + '</span></div>';
    }
    var keys = '';
    [1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(function (n) { keys += '<button type="button" data-key="' + n + '">' + n + '</button>'; });
    if (isDrawClock(st)) {
      keys += '<button type="button" data-key="ok" class="ok" style="grid-column:1/-1;grid-row:4">확인 ↵</button>';
    } else {
      keys += '<button type="button" data-key="0" style="grid-column:1 / span 2">0</button><button type="button" class="ok" data-key="ok">확인 ↵</button>';
    }
    var center;
    if (isDrawClock(st)) {
      center = '<div class="clockplay" id="clockPlay">' +
        '<div class="ctarget">' + esc(p.ans.html) + '을 시계에 그려 보세요</div>' +
        clockPlaySvg(kid.clock.h, kid.clock.m) +
        '<div class="ctime" id="clockTime">' + kid.clock.h + '시 ' + (kid.clock.m ? kid.clock.m + '분' : '정각') + '</div>' +
        '<div class="ctip">시계를 눌러 시침(파랑)·분침(빨강)을 맞춰 보세요</div></div>';
    } else if (vg) {
      center = '<div class="kprob" id="kProb">' + vGridProblemHTML(kid.cur) + '<span class="vsub">칸을 눌러 자리를 고르고, 숫자 키패드로 한 자리씩 입력하세요</span></div>';
    } else {
      center = '<div class="kprob" id="kProb">' + kidProblemHTML(p, val) + '</div>';
    }
    var khint = isDrawClock(st) ? '시각을 시계에 그려 보세요' : (vg ? (vDec ? '소수점은 빼고 숫자만 · 왼쪽 칸부터 입력' : '일의 자리 칸부터 입력 · 칸을 눌러 자리 바꾸기') : MD.placeholderFor(p.ans));
    $('#screenKid').innerHTML = kidHeaderHTML() +
      '<div class="kbody">' +
      '<aside class="kpanel kprog"><h4>문제 진행 <em>' + kid.cur + ' / 10 풀었어</em></h4><div class="klist">' + list + '</div>' +
      '<div class="krule"><b>하루 최대 3차!</b> 10문제를 다 맞히면 그날 연산 끝! 🎉<br>틀리면 오답을 함께 점검하고 새 10문제로 다시 도전해요.<br>3차는 마지막 도전이에요.</div></aside>' +
      '<main class="kpanel kmain">' +
      '<div class="kprob-top"><span class="no">' + (kid.cur + 1) + '번</span><span>' + st.grade + '학년 · ' + esc(st.title) + '</span><span class="sp"></span><span>' + S.daily.attempt + '차 도전</span></div>' +
      '<div class="kins">' + esc(st.ins) + '</div>' +
      '<div class="kprobwrap" id="kProbWrap">' + center + '<canvas id="penCanvas" class="kpen' + (kid.pen ? ' on' : '') + '"></canvas></div>' +
      '<div class="kprogressbar"><i style="width:' + (kid.cur / 10 * 100) + '%"></i></div>' +
      '<div class="kactions"><button class="kbtn' + (kid.pen ? ' on' : '') + '" id="btnPen">✏️ 펜 메모' + (kid.pen ? ' 켜짐' : '') + '</button><button class="kbtn" id="btnPenClear"' + (kid.pen ? '' : ' hidden') + '>🧽 지우기</button><span class="sp"></span><button class="kbtn" id="btnRestart">↻ 이번 도전 처음부터</button></div>' +
      '</main>' +
      '<aside class="kpanel kpad"><div class="kextra" id="kExtra">' + (isDrawClock(st) ? '<button type="button" data-x="hup">시침 +</button><button type="button" data-x="mup">분침 +5분</button>' : extraHTML) + '</div>' +
      (isDrawClock(st) ? '' : '<div class="kclears"><button type="button" data-key="back">⌫ 하나 지우기</button><button type="button" data-key="clear" class="clearall">전체 지우기</button></div>') +
      '<div class="kkeys">' + keys + '</div><div class="khint" id="kHint">' + esc(khint) + '</div></aside>' +
      '</div>';
    bindKidSolve();
    if (isDrawClock(st)) initClockPlay();
    tickTimer();
  }

  function bindKidSolve() {
    bindKidHeader();
    $$('#screenKid .kkeys button, #screenKid .kclears button').forEach(function (b) { b.addEventListener('click', function () { kidPress(b.getAttribute('data-key')); }); });
    $$('#kExtra button').forEach(function (b) { b.addEventListener('click', function () { kidPress(b.getAttribute('data-x')); }); });
    $$('#vGrid [data-vcell]').forEach(function (b) { b.addEventListener('click', function () {
      var idx = +b.getAttribute('data-vcell');
      kid.vsels[kid.cur] = idx;
      kid.vdirs[kid.cur] = idx < 4 ? 1 : -1;
      updateVGrid();
    }); });
    var bp = $('#btnPen'); if (bp) bp.addEventListener('click', function () { kid.pen = !kid.pen; renderKidSolve(); });
    var bc = $('#btnPenClear'); if (bc) bc.addEventListener('click', clearPen);
    var br = $('#btnRestart'); if (br) br.addEventListener('click', function () {
      kid.inputs = kid.inputs.map(function () { return ''; });
      kid.vcells = kid.inputs.map(function () { return ['', '', '', '', '']; });
      kid.vdirs = kid.problems.map(function (p) { return (String((p.ans && p.ans.html) || '').indexOf('.') >= 0) ? 1 : -1; });
      kid.vsels = kid.problems.map(function (p) { return (String((p.ans && p.ans.html) || '').indexOf('.') >= 0) ? 0 : 4; });
      kid.cur = 0; kid.pen = false;
      if (isDrawClock(stepByCi(S.ci))) { kid.clock = { h: 12, m: 0 }; kid.clockTouched = false; kid.clockAnswers = []; }
      renderKidSolve(); showToast('이번 도전을 처음부터 다시 해요 (시간은 계속 가요)');
    });
    initPen();
  }
  function updateKidBlank() {
    var b = document.getElementById('kBlank'); if (!b) return;
    var v = kid.inputs[kid.cur] || '';
    b.textContent = v; b.classList.toggle('empty', !v);
  }
  function kidPress(key) {
    if (kid.phase !== 'solve') return;
    var st = stepByCi(S.ci), p = kid.problems[kid.cur];
    if (isDrawClock(st)) {
      if (key === 'hup') { kid.clock.h = kid.clock.h % 12 + 1; kid.clockTouched = true; redrawClock(); return; }
      if (key === 'mup') { kid.clock.m = (kid.clock.m + 5) % 60; kid.clockTouched = true; redrawClock(); return; }
      if (key === 'ok') { kidConfirm(); return; }
      return;
    }
    if (usesVGrid(st, p)) {
      if (key === 'ok') { kidConfirm(); return; }
      if (key === 'clear') {
        var dft = (String((p.ans && p.ans.html) || '').indexOf('.') >= 0) ? 0 : 4;
        kid.vcells[kid.cur] = ['', '', '', '', ''];
        kid.vsels[kid.cur] = dft;
        kid.vdirs[kid.cur] = dft === 0 ? 1 : -1;
        updateVGrid(); return;
      }
      if (key === 'back') { vGridBackspace(); return; }
      if (/^[0-9]$/.test(key)) {
        var cells = kid.vcells[kid.cur];
        var sel = (kid.vsels[kid.cur] == null) ? 4 : kid.vsels[kid.cur];
        cells[sel] = key;
        var dir = (kid.vdirs[kid.cur] == null) ? -1 : kid.vdirs[kid.cur];
        if (dir > 0) { if (sel < 4) kid.vsels[kid.cur] = sel + 1; }
        else { if (sel > 0) kid.vsels[kid.cur] = sel - 1; }
        updateVGrid(); return;
      }
      return;
    }
    var curVal = kid.inputs[kid.cur];
    if (key === 'back') { kid.inputs[kid.cur] = curVal.slice(0, -1); updateKidBlank(); return; }
    if (key === 'clear') { kid.inputs[kid.cur] = ''; updateKidBlank(); return; }
    if (key === 'ok') { kidConfirm(); return; }
    if (kid.inputs[kid.cur].length >= 30) return;
    kid.inputs[kid.cur] = curVal + key; updateKidBlank();
  }
  function kidConfirm() {
    var st = stepByCi(S.ci), p = kid.problems[kid.cur];
    if (isDrawClock(st)) {
      if (!kid.clockTouched) { showToast('시계를 눌러 시각을 먼저 맞춰 보세요'); return; }
      kid.clockAnswers[kid.cur] = { h: kid.clock.h, m: kid.clock.m };
      if (kid.cur >= 9) { finishAttempt(); return; }
      kid.cur++; kid.clockTouched = false; kid.clock = { h: 12, m: 0 }; renderKidSolve(); return;
    }
    if (usesVGrid(st, p)) {
      var joined = vGridJoined(kid.cur);
      if (!joined) {
        var vg = document.getElementById('vGrid');
        if (vg) { vg.classList.remove('shake'); void vg.offsetWidth; vg.classList.add('shake'); }
        return;
      }
      kid.inputs[kid.cur] = joined;
      if (kid.cur >= 9) { finishAttempt(); return; }
      kid.cur++;
      if (kid.vsels[kid.cur] == null) kid.vsels[kid.cur] = (String((p.ans && p.ans.html) || '').indexOf('.') >= 0) ? 0 : 4;
      if (kid.vdirs[kid.cur] == null) kid.vdirs[kid.cur] = (String((p.ans && p.ans.html) || '').indexOf('.') >= 0) ? 1 : -1;
      renderKidSolve(); return;
    }
    var v = (kid.inputs[kid.cur] || '').trim();
    if (!v) { var b = document.getElementById('kBlank'); if (b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); } return; }
    if (kid.cur >= 9) { finishAttempt(); return; }
    kid.cur++; renderKidSolve();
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
  function clockPlaySvg(h, m) {
    var cx = 150, cy = 150, R = 132;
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
    var ha = ((h % 12) + m / 60) * Math.PI / 6, ma = m * Math.PI / 30;
    s += '<line id="hourHand" x1="150" y1="150" x2="' + (cx + 62 * Math.sin(ha)).toFixed(1) + '" y2="' + (cy - 62 * Math.cos(ha)).toFixed(1) + '" stroke="#2B4067" stroke-width="11" stroke-linecap="round"/>';
    s += '<line id="minHand" x1="150" y1="150" x2="' + (cx + 100 * Math.sin(ma)).toFixed(1) + '" y2="' + (cy - 100 * Math.cos(ma)).toFixed(1) + '" stroke="#D9564F" stroke-width="6" stroke-linecap="round"/>';
    s += '<circle cx="150" cy="150" r="9" fill="#2B4067"/>';
    s += '<circle id="hourKnob" cx="' + (cx + 62 * Math.sin(ha)).toFixed(1) + '" cy="' + (cy - 62 * Math.cos(ha)).toFixed(1) + '" r="12" fill="#2B4067" opacity="0.001"/>';
    s += '<circle id="minKnob" cx="' + (cx + 100 * Math.sin(ma)).toFixed(1) + '" cy="' + (cy - 100 * Math.cos(ma)).toFixed(1) + '" r="12" fill="#D9564F" opacity="0.001"/>';
    s += '</svg>';
    return s;
  }
  function redrawClock() {
    var st = stepByCi(S.ci), h = kid.clock.h, m = kid.clock.m;
    var ha = ((h % 12) + m / 60) * Math.PI / 6, ma = m * Math.PI / 30;
    var cx = 150, cy = 150;
    var hh = document.getElementById('hourHand'), mh = document.getElementById('minHand');
    var hk = document.getElementById('hourKnob'), mk = document.getElementById('minKnob');
    if (hh) { hh.setAttribute('x2', (cx + 62 * Math.sin(ha)).toFixed(1)); hh.setAttribute('y2', (cy - 62 * Math.cos(ha)).toFixed(1)); }
    if (mh) { mh.setAttribute('x2', (cx + 100 * Math.sin(ma)).toFixed(1)); mh.setAttribute('y2', (cy - 100 * Math.cos(ma)).toFixed(1)); }
    if (hk) { hk.setAttribute('cx', (cx + 62 * Math.sin(ha)).toFixed(1)); hk.setAttribute('cy', (cy - 62 * Math.cos(ha)).toFixed(1)); }
    if (mk) { mk.setAttribute('cx', (cx + 100 * Math.sin(ma)).toFixed(1)); mk.setAttribute('cy', (cy - 100 * Math.cos(ma)).toFixed(1)); }
    var t = document.getElementById('clockTime');
    if (t) t.textContent = h + '시 ' + (m ? m + '분' : '정각');
  }
  function initClockPlay() {
    var svg = document.getElementById('clockSvg'); if (!svg) return;
    var st = stepByCi(S.ci);
    var stepMin = st.p.gran === 'half' ? 30 : st.p.gran === '5' ? 5 : 1;
    var drag = null;
    function pt(e) {
      var b = svg.getBoundingClientRect();
      var x = (e.clientX - b.left) / b.width * 300, y = (e.clientY - b.top) / b.height * 300;
      return { x: x, y: y, r: Math.hypot(x - 150, y - 150), ang: Math.atan2(x - 150, 150 - y) };
    }
    function pick(p) {
      if (p.r < 40) return 'hour';
      return p.r > 84 ? 'min' : (Math.abs(p.r - 62) < 20 ? 'hour' : 'min');
    }
    function apply(p) {
      var deg = (p.ang * 180 / Math.PI + 360) % 360;
      if (drag === 'min') {
        var mm = Math.round(deg / 6 / stepMin) * stepMin % 60;
        kid.clock.m = mm;
      } else {
        var hh = Math.round(deg / 30) % 12; if (hh === 0) hh = 12;
        kid.clock.h = hh;
      }
      kid.clockTouched = true; redrawClock();
    }
    svg.addEventListener('pointerdown', function (e) {
      var p = pt(e); drag = pick(p); apply(p);
      try { svg.setPointerCapture(e.pointerId); } catch (er) { }
      e.preventDefault();
    });
    svg.addEventListener('pointermove', function (e) { if (!drag) return; apply(pt(e)); e.preventDefault(); });
    svg.addEventListener('pointerup', function () { drag = null; });
    svg.addEventListener('pointercancel', function () { drag = null; });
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
      '</main>' +
      '<aside class="kpanel kpad"><div class="kextra"><span class="ph">칸을 먼저 누르세요</span></div>' +
      '<div class="kclears"><button type="button" data-gkey="back">⌫ 하나 지우기</button><button type="button" data-gkey="clear" class="clearall">전체 지우기</button></div>' +
      '<div class="kkeys" id="gKeys"></div><div class="khint">선택한 칸: <b id="gSel">없음</b></div></aside>' +
      '</div>';
    var keys = '';
    [1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(function (n) { keys += '<button type="button" data-gkey="' + n + '">' + n + '</button>'; });
    keys += '<button type="button" data-gkey="0" style="grid-column:1 / span 2">0</button><button type="button" class="ok" data-gkey="ok">채점</button>';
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
  function collectAnswer(i) {
    var st = stepByCi(S.ci);
    if (isGrid(st)) return kid.grid;
    return answerTextFor(i);
  }
  function finishAttempt() {
    var st = stepByCi(S.ci);
    if (isGrid(st)) {
      var filled = 0; kid.grid.forEach(function (r) { r.forEach(function (v) { if (v !== '') filled++; }); });
      if (filled < 100 && !window.confirm('아직 ' + (100 - filled) + '칸이 비어 있어요. 그래도 채점할까요?')) return;
    }
    stopKidTimer();
    var ms = Math.round(performance.now() - kid.timerStart);
    var probs = kid.problems;
    var marks = [], wrongCells = [];
    if (isGrid(st)) {
      var rows = probs[0].ans.rows, okAll = true;
      for (var r = 0; r < rows.length; r++) for (var c = 0; c < rows[r].length; c++) {
        if (kid.grid[r][c] === '' || Number(kid.grid[r][c]) !== rows[r][c]) { okAll = false; wrongCells.push([r, c, kid.grid[r][c], rows[r][c]]); }
      }
      marks = [okAll];
    } else {
      marks = probs.map(function (p, i) {
        if (usesVGrid(st, p)) return checkVGridAns(p, collectAnswer(i));
        return MD.checkAnswer(p.ans, collectAnswer(i));
      });
    }
    var correct = isGrid(st) ? (100 - wrongCells.length) : marks.filter(Boolean).length;
    var total = attemptTotal();
    var wrong = [], items = [];
    if (!isGrid(st)) {
      probs.forEach(function (p, i) {
        var my = displayAnswerFor(i);
        if (!marks[i]) wrong.push({ i: i, my: my, ans: p.ans.html, html: reviewQHTML(p, my), fixed: false });
        items.push({ i: i, my: my, ans: p.ans.html, html: reviewQHTML(p, my), ok: !!marks[i], fixed: false });
      });
    }
    var res = { attempt: S.daily.attempt, ok: correct === total, correct: correct, total: total, ms: ms, wrong: wrong, items: items, wrongCells: wrongCells, newRecord: false, prevBest: null, fixed: false };
    var best = S.records[stageKey()];
    res.prevBest = best ? best.ms : null;
    if (res.ok) {
      S.daily.done = true;
      if (res.prevBest === null || ms < res.prevBest) { res.newRecord = true; S.records[stageKey()] = { ms: ms, date: S.daily.date }; }
    } else if (S.daily.results.length + 1 >= 3) {
      S.daily.done = true;
    }
    S.daily.results.push(res);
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
      return '<div class="rrow ' + (ok ? 'ok' : 'bad') + (isFixed ? ' fixed' : '') + '">' +
        '<span class="rn">' + (it.i + 1) + '</span>' +
        '<span class="rq">' + it.html + '</span>' +
        '<span class="rma">내 답 <b>' + esc(it.my || '—') + '</b></span>' +
        '<span class="rans">정답 <span class="rv">' + (isFixed ? '✔ 인정' : it.ans) + '</span></span>' +
        (ok ? '' : '<button class="fixbtn" data-fix="' + wi + '">정답으로 정정</button>') +
        '</div>';
    }).join('');
    var title = unfixed
      ? '오답 점검 — 아이와 함께 확인해요 <em>' + unfixed + '문제 틀림</em> <b>· 내가 쓴 답 전체 보기</b>'
      : '10문제 모두 맞혔어요 <b>· 내가 쓴 답과 정답 전체 보기</b>';
    return '<div class="res-wrong"><h5>' + title + '</h5><div class="rlist">' + rows + '</div></div>';
  }

  function renderKidResult() {
    var st = stepByCi(S.ci), best = S.records[stageKey()];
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
        '<div class="encourage" style="font-size:18px;color:var(--green-d);margin-top:8px">✅ 오늘 연산 공부 끝! ' + dateKo() + ' ' + (res.newRecord ? '🏆' : '🎉') + '</div>' +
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
      '<div class="sidecard"><h4>이 단계 최고 기록</h4><div class="bigbest"><div><div class="lb">🏆 ' + st.grade + '학년 · ' + esc(st.title) + '</div><div class="lv">' + (best ? fmtBest(best.ms) : '—') + '</div></div><div class="ls">' + (best ? '만점을 받았을 때만 기록이 바뀌어요' : '모두 맞히면 첫 기록이 생겨요') + '</div></div><div class="badges" style="margin-top:10px">' + badges + '</div><div class="note">같은 단계(학년·학기·단원·세부 유형) 안에서만 최고 기록을 견줘요. 오답을 정정해 만점이 되어도 똑같이 인정해요.</div></div>';

    var cls = res.ok ? 'perfect' : (res.wrong && res.wrong.length ? 'check' : 'miss');
    $('#screenKid').innerHTML = kidHeaderHTML(res.ms) + '<div class="kres ' + cls + '"><div class="maincard">' + main + '</div><div class="side">' + side + '</div></div>';
    bindKidHeader();
    var bn = $('#btnNextAttempt'); if (bn) bn.addEventListener('click', function () { if (S.daily.attempt >= 3) return; S.daily.attempt++; save(); kid.phase = 'ready'; kid.res = null; stopKidTimer(); render(); });
    $$('[data-fix]').forEach(function (b) { b.addEventListener('click', function () { fixWrong(+b.getAttribute('data-fix')); }); });
  }
  function resumeCount(res) { return (res.wrong || []).filter(function (w) { return !w.fixed; }).length; }
  function gridReviewHTML(res) {
    var st = stepByCi(S.ci), p = kid.problems[0];
    if (!p) return '';
    var rows = p.ans.rows, bad = {};
    (res.wrongCells || []).forEach(function (w) { bad[w[0] + ':' + w[1]] = 1; });
    var html = '<table><tbody>';
    for (var r = 0; r < rows.length; r++) {
      html += '<tr>';
      for (var c = 0; c < rows[r].length; c++) {
        html += '<td><button class="' + (bad[r + ':' + c] ? 'bad' : 'good') + '">' + (kid.grid && kid.grid[r] ? (kid.grid[r][c] || '—') : '—') + '</button></td>';
      }
      html += '</tr>';
    }
    return html + '</tbody></table>';
  }

  // ---------- 키보드 ----------
  document.addEventListener('keydown', function (e) {
    if (S.mode !== 'kid' || !$('#screenKid') || kid.phase !== 'solve') return;
    if (isGrid(stepByCi(S.ci))) return;
    if (/^[0-9]$/.test(e.key)) { kidPress(e.key); e.preventDefault(); }
    else if (e.key === 'Backspace') { kidPress('back'); e.preventDefault(); }
    else if (e.key === 'Delete' || e.key === 'Escape') { kidPress('clear'); e.preventDefault(); }
    else if (e.key === 'Enter') { kidPress('ok'); e.preventDefault(); }
    else if ('.' === e.key || '/' === e.key || ',' === e.key || ':' === e.key) { var p = kid.problems[kid.cur]; var ex = MD.extraKeys(p.ans); if (ex.indexOf(e.key) >= 0) { kidPress(e.key); e.preventDefault(); } }
  });
  // iOS/iPadOS Safari 두 번 탭 확대·핀치 줌 방지
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); }, { passive: false });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); }, { passive: false });

  window.MDApp = {
    go: function (ci) { stopKidTimer(); S.mode = 'parent'; S.ci = ci; S.code = MD.makeCode(ci); S.view = 'worksheet'; save(); render(); },
    kid: function (ci) { stopKidTimer(); S.mode = 'kid'; S.ci = ci; S.code = MD.makeCode(ci); save(); kid.phase = 'ready'; kid.res = null; kid.problems = []; S.daily = null; render(); },
    start: function () { if (kid.phase === 'ready') startAttempt(); },
    list: function () { return FLAT.map(function (f) { return f.ci + '|' + f.grade + '-' + f.sem + '-' + f.ch + '-' + f.no + '|' + f.title + '|' + f.gen; }); },
    prep: function (ci) { S.ci = ci; S.code = MD.makeCode(ci); save(); updatePrintSheet(); },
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
      return { phase: kid.phase, cur: kid.cur, answers: kid.problems.map(function (p) { return p.ans.html; }), plain: kid.problems.map(function (p) { return plainOf(p.ans); }), kinds: kid.problems.map(function (p) { return p.ans.k; }), clock: kid.clock, grid: kid.grid, vcells: kid.vcells, res: kid.res ? { ok: kid.res.ok, correct: kid.res.correct, total: kid.res.total, newRecord: kid.res.newRecord, fixed: kid.res.fixed, reviewCount: kid.res.items ? kid.res.items.length : 0, my: kid.res.items ? kid.res.items.map(function (x) { return x.my; }) : [] } : null, daily: S.daily ? { attempt: S.daily.attempt, done: S.daily.done } : null }; },
    setClock: function (h, m) { kid.clock = { h: h, m: m }; kid.clockTouched = true; redrawClock(); },
    find: function (q) { return FLAT.filter(function (f) { return f.title.indexOf(q) >= 0; }).map(function (f) { return f.ci; }); }
  };
  render();
})();
