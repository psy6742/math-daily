/* 일일 연산 챌린지 — 앱 로직 (보호자 모드 · 아이 모드) */
(function () {
  'use strict';
  var MD = window.MathDaily;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  // ---------- 교육과정 평탄화 ----------
  var FLAT = [];
  CURRICULUM.forEach(function (g) {
    g.chapters.forEach(function (ch) {
      ch.steps.forEach(function (st) {
        FLAT.push({ ci: FLAT.length, idx: st.idx, no: st.no, title: st.title, desc: st.desc, grade: g.grade, sem: g.sem, ch: ch.no, chTitle: ch.title });
      });
    });
  });
  var CI_BY_IDX = {};
  FLAT.forEach(function (f) { CI_BY_IDX[f.idx] = f.ci; });
  function stepByCi(ci) { return FLAT[ci] || FLAT[0]; }

  // ---------- 저장 ----------
  var STORE_KEY = 'mathDaily.v1';
  function defaultState() {
    return { mode: null, ci: 0, code: '', view: 'worksheet', records: {}, daily: null, pin: '', recent: [] };
  }
  function loadState() {
    var s = defaultState();
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) { var d = JSON.parse(raw); if (d && typeof d === 'object') { for (var k in s) if (k in d) s[k] = d[k]; } }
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
  function fmtTime(ms) {
    ms = Math.max(0, Math.round(ms));
    var m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000), t = Math.floor((ms % 1000) / 100);
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + t;
  }
  function fmtShort(ms) { ms = Math.max(0, Math.round(ms)); var m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000); return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0'); }
  function fmtBest(ms) { var sec = Math.max(1, Math.round(ms / 1000)); return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); }
  function dateKo(d) { d = d || new Date(); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + ['일', '월', '화', '수', '목', '금', '토'][d.getDay()] + '요일'; }

  // ---------- 문제지 ----------
  var wsCache = {};
  function getProbs(ci, code) {
    var key = ci + '|' + code;
    if (!wsCache[key]) { var st = stepByCi(ci); wsCache[key] = MD.genWorksheet(st.idx, code); }
    return wsCache[key];
  }
  function buildSheetHTML(probs, st, code) {
    var items = probs.map(function (p, i) {
      return '<div class="ws-item"><div class="ws-num">' + (i + 1) + '</div><div class="ws-body">' + p.html + '</div></div>';
    }).join('');
    return '<div class="ws-head">' +
      '<div class="ws-line1"><span class="ws-grade">' + st.grade + '학년 ' + st.sem + '학기</span><span class="ws-sep">·</span><span class="ws-chapter">' + esc(st.chTitle) + '</span>' +
      '<span class="ws-code">No. <b>#' + code + '</b></span></div>' +
      '<div class="ws-line2"><span class="ws-step">' + st.no + ') ' + esc(st.title) + '</span></div>' +
      '</div>' +
      '<div class="ws-name"><span class="nf">이름</span><span class="fl"></span><span class="nf">날짜</span><span class="fl sm"></span></div>' +
      '<div class="ws-grid">' + items + '</div>';
  }
  function updatePrintSheet() {
    var st = stepByCi(S.ci);
    $('#printSheet').innerHTML = buildSheetHTML(getProbs(S.ci, S.code), st, S.code);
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

  // ---------- 보호자 확인(게이트) ----------
  function openGate(onOk) {
    if (S.pin) {
      openModal('<h3>보호자 확인 <button class="close" id="gateCancel">✕</button></h3>' +
        '<p style="font-size:12.5px;color:var(--ink2);margin-bottom:8px">보호자 모드로 가려면 4자리 PIN을 입력하세요.</p>' +
        '<input id="gateInput" type="password" inputmode="numeric" maxlength="4" placeholder="••••" autocomplete="off">' +
        '<div class="err" id="gateErr"></div>' +
        '<div class="set-row" style="justify-content:center"><button class="sbtn" id="gateCancel2">취소</button><button class="sbtn primary" id="gateOk">확인</button></div>', true);
      function submit() { var v = ($('#gateInput').value || '').trim(); if (v === S.pin) { closeModal(); onOk(); } else { $('#gateErr').textContent = 'PIN이 맞지 않아요'; $('#gateInput').value = ''; $('#gateInput').focus(); } }
      $('#gateOk').addEventListener('click', submit);
      $('#gateInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
      $('#gateCancel').addEventListener('click', closeModal); $('#gateCancel2').addEventListener('click', closeModal);
      setTimeout(function () { $('#gateInput').focus(); }, 30);
    } else {
      var a = 12 + Math.floor(Math.random() * 18), b = 3 + Math.floor(Math.random() * 7);
      openModal('<h3>보호자 확인 <button class="close" id="gateCancel">✕</button></h3>' +
        '<p style="font-size:12.5px;color:var(--ink2);text-align:center">아이가 지나치기 어려운 간단한 확인이에요.<br>정답을 쓰면 보호자 모드로 넘어가요.</p>' +
        '<div class="q">' + a + ' × ' + b + ' = ?</div>' +
        '<input id="gateInput" inputmode="numeric" placeholder="정답" autocomplete="off">' +
        '<div class="err" id="gateErr"></div>' +
        '<div class="set-row" style="justify-content:center"><button class="sbtn" id="gateCancel2">취소</button><button class="sbtn primary" id="gateOk">확인</button></div>', true);
      function submit2() { var v = ($('#gateInput').value || '').trim(); if (parseInt(v, 10) === a * b) { closeModal(); onOk(); } else { $('#gateErr').textContent = '다시 계산해 보세요'; $('#gateInput').value = ''; $('#gateInput').focus(); } }
      $('#gateOk').addEventListener('click', submit2);
      $('#gateInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') submit2(); });
      $('#gateCancel').addEventListener('click', closeModal); $('#gateCancel2').addEventListener('click', closeModal);
      setTimeout(function () { $('#gateInput').focus(); }, 30);
    }
  }

  // =========================================================
  //  보호자 모드
  // =========================================================
  var ansErr = '';
  function parentHead() {
    return '<header class="ph-head"><div class="brand"><div class="logo">+</div><div><strong>일일 연산 챌린지</strong><span>초등 1~6학년 · 10문제</span></div></div>' +
      '<div class="head-right"><button class="modebtn" id="btnKidMode">🎒 아이 모드</button><button class="iconbtn" id="btnSettings" aria-label="설정">⚙️</button></div></header>';
  }
  function worksheetViewHTML(st, probs) {
    var sheet = buildSheetHTML(probs, st, S.code);
    return '<div class="ph-body">' +
      '<section class="selbar">' +
      '<div class="sb-top"><span class="sg"><b>' + st.grade + '학년 ' + st.sem + '학기</b> · ' + esc(st.chTitle) + '</span>' +
      '<button class="chgbtn" id="btnPick">바꾸기 <span>▾</span></button></div>' +
      '<div class="st"><em>' + st.no + ')</em>' + esc(st.title) + '</div>' +
      '</section>' +
      '<section class="card paper-card">' +
      '<div class="pc-head"><span class="setno">#' + S.code + '</span><span class="meta">10문제 · A4 한 장</span><button class="smallbtn" id="btnNewCode">🔄 다른 문제지</button></div>' +
      '<div class="paper-shell"><div class="sheet preview-sheet" id="sheetPreview">' + sheet + '</div></div>' +
      '<div class="actions"><button class="btn-primary" id="btnPrint">🖨️ 문제지만 출력하기</button><button class="btn-secondary" id="btnAnswer">✅ 폰에서 정답 확인</button></div>' +
      '<div class="printnote"><span>정답지·풀이는 인쇄되지 않아요</span><span>예전 문제지는 번호 <b>#' + S.code + '</b>로 찾을 수 있어요</span></div>' +
      '</section></div>';
  }

  // ---------- 단계 선택 시트 ----------
  var pk = null;
  function openPickerSheet() {
    var st = stepByCi(S.ci);
    pk = { grade: st.grade, sem: st.sem, ch: st.ch };
    renderPickerSheet();
  }
  function pickerChapterList() {
    var grp = CURRICULUM.filter(function (g) { return g.grade === pk.grade && g.sem === pk.sem; })[0];
    if (!grp) return [];
    return grp.chapters;
  }
  function renderPickerSheet() {
    var st = stepByCi(S.ci);
    var grades = [1, 2, 3, 4, 5, 6].map(function (g) { return '<button class="chip' + (g === pk.grade ? ' on' : '') + '" data-pg="' + g + '">' + g + '학년</button>'; }).join('');
    var sems = [1, 2].map(function (s) { return '<button class="' + (s === pk.sem ? 'on' : '') + '" data-ps="' + s + '">' + s + '학기</button>'; }).join('');
    var chs = pickerChapterList();
    if (chs.length && !chs.some(function (c) { return c.no === pk.ch; })) pk.ch = chs[0].no;
    var chHTML = chs.map(function (c) { return '<button class="chip soft' + (c.no === pk.ch ? ' on' : '') + '" data-pc="' + c.no + '">' + esc(c.title) + '</button>'; }).join('');
    var ch = chs.filter(function (c) { return c.no === pk.ch; })[0] || chs[0];
    var rows = (ch ? ch.steps : []).map(function (s) {
      var ci = CI_BY_IDX[s.idx];
      var on = ci === S.ci;
      return '<button class="strow' + (on ? ' on' : '') + '" data-pci="' + ci + '"><span class="n">' + s.no + '</span><span class="tt">' + esc(s.title) + '</span><span class="ck">' + (on ? '✓ 지금 단계' : '›') + '</span></button>';
    }).join('');
    openModal(
      '<div class="sm-grab"></div>' +
      '<div class="sm-head"><h3>단계 바꾸기</h3><button class="sm-close" id="pkClose">✕</button></div>' +
      '<div class="sm-body">' +
      '<div class="sm-sec"><div class="lbl">학년</div><div class="chips g6">' + grades + '</div></div>' +
      '<div class="sm-sec"><div class="lbl">학기</div><div class="seg2">' + sems + '</div></div>' +
      '<div class="sm-sec"><div class="lbl">단원</div><div class="chips wrap">' + chHTML + '</div></div>' +
      '<div class="sm-sec"><div class="lbl">세부 유형 <em>' + (ch ? ch.steps.length : 0) + '개 · 고르면 바로 바뀌어요</em></div><div class="steps-list">' + rows + '</div></div>' +
      '</div>' +
      '<div class="sm-foot"><span class="note">바꾸면 새 문제지 번호로 10문제가 만들어져요.</span><button class="btn" id="pkCancel">닫기</button></div>'
    );
    var mEl = $('#modalRoot .modal'); if (mEl) mEl.classList.add('sheet-modal');
    var back = $('#modalRoot .modal-back'); if (back) back.classList.add('sheetback');
    $('#pkClose').addEventListener('click', closeModal);
    $('#pkCancel').addEventListener('click', closeModal);
    $$('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { pk.grade = +b.getAttribute('data-pg'); renderPickerSheet(); }); });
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
      '<div class="pc-head"><span class="setno">#' + S.code + '</span><span class="meta">' + st.grade + '학년 ' + st.sem + '학기 · ' + esc(st.chTitle) + ' · ' + st.no + ') ' + esc(st.title) + '</span></div>' +
      '<div class="ans-info">1~10번 정답과 풀이예요. 이 화면은 종이로 인쇄되지 않아요.</div>' +
      '<div class="ans-list">' + rows + '</div></div></div>';
  }
  function renderParent() {
    var st = stepByCi(S.ci);
    var probs = getProbs(S.ci, S.code);
    $('#app').innerHTML = '<div id="screenParent">' + parentHead() + (S.view === 'answer' ? answerViewHTML() : worksheetViewHTML(st, probs)) + '</div>';
    bindParent();
  }
  function selectCi(ci) {
    S.ci = ci; S.code = MD.makeCode(ci); S.view = 'worksheet'; ansErr = '';
    save(); render();
  }
  function firstCi(grade, sem, chNo) {
    var grp = CURRICULUM.filter(function (g) { return g.grade === grade && g.sem === sem; })[0];
    if (!grp) return null;
    var ch = chNo ? grp.chapters.filter(function (c) { return c.no === chNo; })[0] : grp.chapters[0];
    if (!ch) ch = grp.chapters[0];
    return CI_BY_IDX[ch.steps[0].idx];
  }
  function loadCode(raw) {
    var p = MD.parseCode(raw);
    if (!p) { ansErr = '문제지 번호가 올바르지 않아요. 7자리 숫자·영문 (예: #7K4F9Q2)'; render(); return false; }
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

  // ---------- 설정 모달 ----------
  function openSettings() {
    var pinStatus = S.pin ? '4자리 PIN이 설정되어 있어요. 아이 모드에서 보호자 모드로 갈 때 PIN을 물어봐요.' : '지금은 PIN 대신 간단한 곱셈 확인으로 보호자 모드를 지켜요. 원하면 4자리 PIN을 정할 수 있어요.';
    openModal(
      '<h3>보호자 설정 <button class="close" id="setClose">✕</button></h3>' +
      '<div class="set-block"><h4>🔒 보호자 확인 (아이 모드 → 보호자 모드)</h4><p>' + pinStatus + '</p>' +
      '<div class="set-row"><input id="pinInput" type="password" inputmode="numeric" maxlength="4" placeholder="4자리 숫자" autocomplete="off"><button class="sbtn primary" id="pinSave">' + (S.pin ? 'PIN 변경' : 'PIN 설정') + '</button>' + (S.pin ? '<button class="sbtn red" id="pinClear">PIN 해제</button>' : '') + '</div></div>' +
      '<div class="set-block"><h4>💾 기록 백업 (내보내기 · 불러오기)</h4><p>최고 기록과 오늘의 도전 상황만 들어 있어요. 이름·전화번호 같은 개인정보는 아무것도 저장하지 않아요.</p>' +
      '<div class="set-row"><button class="sbtn green" id="btnExport">⬇️ 내보내기</button><button class="sbtn" id="btnImport">⬆️ 불러오기</button><input type="file" id="importFile" accept=".json,application/json,text/plain" hidden></div></div>' +
      '<div class="set-block"><h4>🎒 오늘의 도전</h4><p>아이의 오늘 도전 기록(차수·결과)을 처음부터 다시 시작하게 해요. 단계별 최고 기록은 그대로 남아요.</p>' +
      '<div class="set-row"><button class="sbtn" id="btnResetDaily">오늘의 도전 초기화</button><button class="sbtn primary" id="btnGoKid">🎒 아이 모드로 전환</button></div></div>' +
      '<div style="font-size:10.5px;color:var(--ink3);line-height:1.5;padding:0 2px">일일 연산 챌린지 · 기기 localStorage에만 저장 · 서버로 보내는 정보 없음</div>'
    );
    $('#setClose').addEventListener('click', closeModal);
    $('#pinSave').addEventListener('click', function () {
      var v = ($('#pinInput').value || '').trim();
      if (!/^\d{4}$/.test(v)) { showToast('4자리 숫자를 입력해 주세요'); return; }
      S.pin = v; save(); openSettings(); showToast('PIN을 저장했어요');
    });
    var pc = $('#pinClear'); if (pc) pc.addEventListener('click', function () { S.pin = ''; save(); openSettings(); showToast('PIN을 해제했어요'); });
    $('#btnExport').addEventListener('click', exportData);
    $('#btnImport').addEventListener('click', function () { $('#importFile').click(); });
    $('#importFile').addEventListener('change', function (e) { var f = e.target.files && e.target.files[0]; if (!f) return; var rd = new FileReader(); rd.onload = function () { importData(String(rd.result || '')); }; rd.readAsText(f); });
    $('#btnResetDaily').addEventListener('click', function () { S.daily = null; save(); closeModal(); showToast('오늘의 도전을 초기화했어요'); if (S.mode === 'kid') { kid.phase = 'solve'; startAttempt(); } });
    $('#btnGoKid').addEventListener('click', function () { closeModal(); enterKidMode(); });
  }
  function exportData() {
    var payload = { app: 'math-daily', version: 1, exportedAt: new Date().toISOString(), data: S };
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
    if (!ns.code || !MD.parseCode(ns.code)) ns.code = MD.makeCode(ns.ci);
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
  var kid = { phase: 'solve', cur: 0, inputs: [], problems: [], timerStart: 0, timerId: null, pen: false };
  function enterKidMode() {
    S.mode = 'kid'; kid.phase = 'solve'; kid.problems = []; save();
    render();
  }
  function ensureDaily() {
    var t = todayStr();
    if (!S.daily || S.daily.date !== t || S.daily.ci !== S.ci) {
      S.daily = { date: t, ci: S.ci, attempt: 1, results: [], done: false };
      save();
    }
  }
  function stopKidTimer() { if (kid.timerId) { clearInterval(kid.timerId); kid.timerId = null; } }
  function tickTimer() { var el = document.getElementById('kTimerVal'); if (el) el.textContent = fmtTime(performance.now() - kid.timerStart); }

  function render() {
    closeModal();
    if (S.mode === 'kid') {
      document.body.classList.add('kidmode');
      if (window.innerWidth < 900) { renderKidSmall(); return; }
      $('#app').innerHTML = '<div id="screenKid"></div>';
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
    $('#btnSmallParent').addEventListener('click', function () { openGate(function () { S.mode = 'parent'; save(); render(); }); });
  }

  function enterKidView() {
    ensureDaily();
    if (S.daily.results.length >= S.daily.attempt) {
      kid.phase = 'result';
      renderKidResult();
    } else {
      startAttempt();
    }
  }
  function startAttempt() {
    var st = stepByCi(S.ci);
    var seed = S.daily.date + '|' + S.ci + '|' + S.daily.attempt;
    kid.problems = MD.genWorksheet(st.idx, seed);
    kid.inputs = new Array(10).fill('');
    kid.cur = 0; kid.phase = 'solve'; kid.pen = false;
    kid.timerStart = performance.now();
    stopKidTimer(); kid.timerId = setInterval(tickTimer, 100);
    renderKidSolve();
  }

  function kidHeaderHTML(resMs) {
    var st = stepByCi(S.ci), best = S.records[st.idx];
    var res = S.daily.results, att = S.daily.attempt;
    var stage = '';
    [1, 2, 3].forEach(function (n, i) {
      if (i > 0) stage += '<span class="arrow">→</span>';
      var r = res[n - 1];
      var cls = '';
      if (r && r.ok) cls = ' ok';
      else if (n === att && kid.phase === 'solve' && !S.daily.done) cls = ' cur';
      var inner = (r ? (r.ok ? '✓ ' : '· ') : '') + n + '차';
      if (n === 3) inner += ' <small style="font-weight:700;opacity:.8">마지막</small>';
      if (r) inner += ' <small style="font-weight:700;opacity:.85">' + r.correct + '/10</small>';
      stage += '<span class="st' + cls + '">' + inner + '</span>';
    });
    return '<header class="khead">' +
      '<div class="kbrand"><div class="logo">+</div><div><strong>일일 연산 챌린지</strong><span>' + st.grade + '학년 ' + st.sem + '학기 · ' + esc(st.chTitle) + ' · ' + st.no + ') ' + esc(st.title) + '</span></div></div>' +
      '<div class="kstage">' + stage + '</div>' +
      '<div class="ktimer">' +
      '<div class="timerbox"><span class="tl">⏱ 스탑와치</span><span class="tv" id="kTimerVal">' + (kid.phase === 'solve' ? fmtTime(performance.now() - kid.timerStart) : fmtTime(resMs || 0)) + '</span></div>' +
      '<div class="bestbox"><span class="bl">🏆 이 단계 최고 기록</span><span class="bv" id="kBestVal">' + (best ? fmtBest(best.ms) : '아직 없음') + '</span><span class="bs">' + st.grade + '학년 ' + st.no + ')' + ' ' + esc(st.title) + '</span></div>' +
      '<button class="kparent" id="btnKidParent">🔒 보호자</button>' +
      '</div></header>';
  }

  function kidProblemHTML(p, val) {
    return p.html.replace(/<span class="blank([^">]*)"([^>]*)><\/span>/, function (m, extra, attrs) {
      return '<span class="blank kblank' + extra + (val ? '' : ' empty') + '" id="kBlank"' + attrs + '>' + esc(val || '') + '</span>';
    });
  }

  function renderKidSolve() {
    var st = stepByCi(S.ci), p = kid.problems[kid.cur], val = kid.inputs[kid.cur];
    var extra = MD.extraKeys(p.ans);
    var extraHTML = extra.length ? extra.map(function (k) { return '<button type="button" data-x="' + esc(k) + '">' + (k === ' ' ? '␣' : esc(k)) + '</button>'; }).join('') : '<span class="ph">숫자만 입력하면 돼요</span>';
    var list = '';
    for (var i = 0; i < 10; i++) {
      var cls = i < kid.cur ? 'done' : (i === kid.cur ? 'cur' : '');
      var txt = i < kid.cur ? '완료' : (i === kid.cur ? '푸는 중' : '');
      list += '<div class="kli ' + cls + '"><span class="n">' + (i + 1) + '</span><span class="t">' + (i + 1) + '번 ' + txt + '</span></div>';
    }
    var keys = '';
    [1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(function (n) { keys += '<button type="button" data-key="' + n + '">' + n + '</button>'; });
    keys += '<button type="button" class="del" data-key="back">⌫ 지움</button><button type="button" data-key="0">0</button><button type="button" class="ok" data-key="ok">확인 ↵</button>';

    $('#screenKid').innerHTML = kidHeaderHTML() +
      '<div class="kbody">' +
      '<aside class="kpanel kprog"><h4>문제 진행 <em>' + kid.cur + ' / 10 풀었어</em></h4><div class="klist">' + list + '</div>' +
      '<div class="krule"><b>하루 최대 3차!</b> 10문제를 다 맞히면 그날 연산 끝! 🎉<br>틀리면 새 10문제로 다시 도전해요.<br>3차는 마지막 도전이에요.</div></aside>' +
      '<main class="kpanel kmain">' +
      '<div class="kprob-top"><span class="no">' + (kid.cur + 1) + '번</span><span>' + st.grade + '학년 · ' + esc(st.title) + '</span><span class="sp"></span><span>' + S.daily.attempt + '차 도전</span></div>' +
      '<div class="kprobwrap" id="kProbWrap"><div class="kprob" id="kProb">' + kidProblemHTML(p, val) + '</div><canvas id="penCanvas" class="kpen' + (kid.pen ? ' on' : '') + '"></canvas></div>' +
      '<div class="kprogressbar"><i style="width:' + (kid.cur / 10 * 100) + '%"></i></div>' +
      '<div class="kactions"><button class="kbtn' + (kid.pen ? ' on' : '') + '" id="btnPen">✏️ 펜 메모' + (kid.pen ? ' 켜짐' : '') + '</button><button class="kbtn" id="btnPenClear"' + (kid.pen ? '' : ' hidden') + '>🧽 지우기</button><span class="sp"></span><button class="kbtn" id="btnRestart">↻ 이번 도전 처음부터</button></div>' +
      '</main>' +
      '<aside class="kpanel kpad"><div class="kextra" id="kExtra">' + extraHTML + '</div><div class="kkeys">' + keys + '</div><div class="khint" id="kHint">' + esc(MD.placeholderFor(p.ans)) + '</div></aside>' +
      '</div>';
    bindKidSolve();
    tickTimer();
  }
  function updateKidBlank() {
    var b = document.getElementById('kBlank'); if (!b) return;
    var v = kid.inputs[kid.cur] || '';
    b.textContent = v; b.classList.toggle('empty', !v);
  }
  function kidPress(key) {
    if (kid.phase !== 'solve') return;
    var cur = kid.inputs[kid.cur];
    if (key === 'back') { kid.inputs[kid.cur] = cur.slice(0, -1); updateKidBlank(); return; }
    if (key === 'ok') { kidConfirm(); return; }
    if (kid.inputs[kid.cur].length >= 28) return;
    kid.inputs[kid.cur] = cur + key; updateKidBlank();
  }
  function kidConfirm() {
    var v = (kid.inputs[kid.cur] || '').trim();
    if (!v) { var b = document.getElementById('kBlank'); if (b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); } return; }
    if (kid.cur >= 9) { finishAttempt(); return; }
    kid.cur++; renderKidSolve();
  }
  function bindKidSolve() {
    var kb = $('#btnKidParent'); if (kb) kb.addEventListener('click', function () { openGate(function () { S.mode = 'parent'; save(); render(); }); });
    $$('#screenKid .kkeys button').forEach(function (b) { b.addEventListener('click', function () { kidPress(b.getAttribute('data-key')); }); });
    $$('#kExtra button').forEach(function (b) { b.addEventListener('click', function () { kidPress(b.getAttribute('data-x')); }); });
    var bp = $('#btnPen'); if (bp) bp.addEventListener('click', function () { kid.pen = !kid.pen; renderKidSolve(); });
    var bc = $('#btnPenClear'); if (bc) bc.addEventListener('click', clearPen);
    var br = $('#btnRestart'); if (br) br.addEventListener('click', function () { kid.inputs = new Array(10).fill(''); kid.cur = 0; kid.pen = false; renderKidSolve(); showToast('이번 도전을 처음부터 다시 해요 (시간은 계속 가요)'); });
    initPen();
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

  function encourage(n) {
    if (n >= 8) return '아깝다! ' + n + '문제나 맞았어.<br>이번 10문제는 분명 <span class="big">다 맞힐 수 있어!</span> 💪';
    if (n >= 5) return '좋아, ' + n + '문제나 맞혔어!<br>틀린 문제를 떠올리며 <span class="big">한 번 더 도전해 보자!</span> 🌟';
    return '도전한 것만으로 멋져!<br>천천히 다시 해 보면 <span class="big">분명 늘어!</span> 🌈';
  }

  function finishAttempt() {
    stopKidTimer();
    var ms = Math.round(performance.now() - kid.timerStart);
    var probs = kid.problems, inputs = kid.inputs;
    var marks = probs.map(function (p, i) { return MD.checkAnswer(p.ans, inputs[i]); });
    var correct = marks.filter(Boolean).length;
    var wrong = [];
    probs.forEach(function (p, i) { if (!marks[i]) wrong.push({ i: i, my: inputs[i] || '', ansHtml: p.ans.html, html: p.html }); });
    var res = { attempt: S.daily.attempt, ok: correct === 10, correct: correct, ms: ms, wrong: wrong.map(function (w) { return { i: w.i, my: w.my, ans: w.ansHtml, html: w.html }; }), newRecord: false, prevBest: null };
    var st = stepByCi(S.ci);
    var best = S.records[st.idx];
    var prevBest = best ? best.ms : null;
    res.prevBest = prevBest;
    if (res.ok) {
      S.daily.done = true;
      if (prevBest === null || ms < prevBest) {
        res.newRecord = true;
        S.records[st.idx] = { ms: ms, date: S.daily.date };
      }
    } else {
      if (S.daily.results.length + 1 >= 3) S.daily.done = true;
    }
    S.daily.results.push(res);
    save();
    kid.phase = 'result';
    renderKidResult();
  }

  function renderKidResult() {
    var st = stepByCi(S.ci), best = S.records[st.idx];
    var res = S.daily.results[S.daily.results.length - 1];
    var att = res.attempt;
    var done = S.daily.done;
    var main, side = '';

    // ----- 왼쪽 메인 -----
    if (res.ok) {
      var headline, chips;
      if (res.newRecord) {
        headline = '와! 10문제 다 맞고 <em>최고 기록까지</em> 깼어!';
        var diff = res.prevBest !== null ? Math.max(0, Math.round((res.prevBest - res.ms) / 100) / 10) : null;
        chips = '<span class="recchip hot">🎉🏆 신기록! ' + (res.prevBest !== null ? '이전 최고 ' + fmtShort(res.prevBest) + ' → ' + fmtShort(res.ms) + ' (' + diff + '초 빨라요!)' : '이 단계 첫 최고 기록!') + '</span>';
      } else {
        headline = '10문제 <em>모두 맞혔어!</em> 오늘 연산 끝!';
        chips = '<span class="recchip">10문제 만점!</span><span class="recchip plain">최고 기록은 ' + fmtShort(res.prevBest) + ' · 이번 기록 ' + fmtShort(res.ms) + '</span>';
      }
      main = '<div class="res-top"><div class="scorebig"><b>' + res.correct + '</b><small>/ 10</small></div><div><div class="res-title">' + att + '차 도전 결과' + (res.newRecord ? ' · <span style="color:var(--orange-d)">🎉🏆 신기록!</span>' : ' · 🎉 10문제 만점') + '</div><div class="res-headline">' + headline + '</div></div></div>' +
        '<div class="res-time"><span class="timepill">⏱️ ' + fmtTime(res.ms) + '</span>' + chips + '</div>' +
        '<div class="encourage" style="font-size:20px;color:var(--green-d)">✅ 오늘 연산 공부 끝! ' + dateKo() + '</div>' +
        '<div class="res-emoji">' + (res.newRecord ? '🏆' : '🎉') + '</div>' +
        '<div class="res-actions"><span class="donechip">🎉 오늘의 도전 완료</span><span style="font-size:12px;color:var(--ink3);font-weight:700">내일 다시 새로운 도전이 기다려요</span></div>';
    } else {
      var last = att >= 3;
      var wrongHtml = '';
      if (res.wrong && res.wrong.length) {
        wrongHtml = '<div class="res-wrong"><h5>틀린 문제를 확인해 봐요 (' + res.wrong.length + '개)</h5>' + res.wrong.map(function (w) {
          return '<div class="wrow"><span class="wn">' + (w.i + 1) + '</span><span class="wq">' + w.html + '</span><span class="wa">내 답 <b>' + esc(w.my || '—') + '</b></span><span class="wc">정답 ' + w.ans + '</span></div>';
        }).join('') + '</div>';
      }
      main = '<div class="res-top"><div class="scorebig"><b>' + res.correct + '</b><small>/ 10</small></div><div><div class="res-title">' + att + '차 도전 결과</div><div class="res-headline">아쉽지만 잘했어요!</div></div></div>' +
        '<div class="res-time"><span class="timepill">⏱️ ' + fmtTime(res.ms) + '</span><span class="recchip plain">이번 기록 ' + fmtShort(res.ms) + '</span><span style="font-size:11px;color:var(--ink3);font-weight:700">최고 기록은 10문제를 모두 맞혔을 때만 새로 세워져요</span></div>' +
        '<div class="encourage">' + encourage(res.correct) + '</div>' + wrongHtml +
        '<div class="res-actions">' + (!last
          ? '<button class="nextbtn" id="btnNextAttempt">🔥 ' + (att + 1) + '차 새 10문제 도전하기</button>'
          : '<div class="donechip blue">✅ 오늘의 도전 3번을 모두 마쳤어요! 내일 또 만나요 👋</div>') + '</div>';
    }

    // ----- 오른쪽 사이드 -----
    var tl = '';
    [1, 2, 3].forEach(function (n) {
      var r = S.daily.results[n - 1];
      if (r) tl += '<div class="tlrow ' + (r.ok ? 'ok' : 'fail') + '"><span class="tn">' + n + '차</span><span>' + (r.ok ? '🎉 만점!' : r.correct + ' / 10') + '</span><span class="ts">' + (r.ok ? '✓ 완료' : '· 아쉬움') + ' · ' + fmtTime(r.ms) + '</span></div>';
      else if (n === att + 1 && !done) tl += '<div class="tlrow next"><span class="tn">' + n + '차</span><span>새 10문제</span><span class="ts">다음 도전</span></div>';
      else tl += '<div class="tlrow"><span class="tn">' + n + '차</span><span style="color:var(--ink3)">' + (n === 3 ? '마지막 도전' : '준비') + '</span><span class="ts"></span></div>';
    });
    var badges = '';
    if (res.ok) {
      if (res.newRecord) badges += '<span class="badge gold">🏆 신기록</span>';
      badges += '<span class="badge green">⭐ 10문제 만점</span>';
      badges += '<span class="badge">⏱ ' + fmtTime(res.ms) + '</span>';
    } else {
      badges += '<span class="badge">⏱ ' + fmtTime(res.ms) + '</span><span class="badge">정답 ' + res.correct + '/10</span>';
    }
    side = '<div class="sidecard"><h4>오늘의 도전</h4><div class="tl">' + tl + '</div></div>' +
      '<div class="sidecard"><h4>이 단계 최고 기록</h4><div class="bigbest"><div><div class="lb">🏆 ' + st.grade + '학년 · ' + esc(st.title) + '</div><div class="lv">' + (best ? fmtBest(best.ms) : '—') + '</div></div><div class="ls">' + (best ? '10문제 모두 맞혔을 때만 기록이 바뀌어요' : '10문제를 모두 맞히면 첫 기록이 생겨요') + '</div></div><div class="badges" style="margin-top:10px">' + badges + '</div><div class="note">같은 단계(학년·학기·단원·세부 유형) 안에서만 최고 기록을 견줘요.</div></div>';

    $('#screenKid').innerHTML = kidHeaderHTML(res.ms) + '<div class="kres ' + (res.ok ? 'perfect' : 'miss') + '"><div class="maincard">' + main + '</div><div class="side">' + side + '</div></div>';
    var bkb = $('#btnKidParent'); if (bkb) bkb.addEventListener('click', function () { openGate(function () { S.mode = 'parent'; save(); render(); }); });
    var bn = $('#btnNextAttempt'); if (bn) bn.addEventListener('click', function () { if (S.daily.attempt >= 3) return; S.daily.attempt++; save(); startAttempt(); });
  }

  // ---------- 전역 키보드(아이 모드 외부 키보드 보조) ----------
  document.addEventListener('keydown', function (e) {
    if (S.mode !== 'kid' || !$('#screenKid') || kid.phase !== 'solve' || !$('#kBlank')) return;
    if (/^[0-9]$/.test(e.key)) { kidPress(e.key); e.preventDefault(); }
    else if (e.key === 'Backspace') { kidPress('back'); e.preventDefault(); }
    else if (e.key === 'Enter') { kidPress('ok'); e.preventDefault(); }
    else if (e.key === '.' || e.key === '/' || e.key === ',' || e.key === ':') { var p = kid.problems[kid.cur]; var ex = MD.extraKeys(p.ans); if (ex.indexOf(e.key) >= 0) { kidPress(e.key); e.preventDefault(); } }
  });

  // ---------- 시작 ----------
  render();
})();
