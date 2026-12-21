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
  // v3.9: 차시(단계)별 1차(첫 시도) 만점 통과 횟수
  function passKeyCi(ci) { var f = FLAT[ci]; return f ? (f.grade + ':' + f.sem + ':' + f.ch + ':' + f.no) : ''; }
  function passCountCi(ci) { var k = passKeyCi(ci); var n = (S.passCounts && typeof S.passCounts === 'object') ? Number(S.passCounts[k]) : 0; return (isFinite(n) && n > 0) ? n : 0; }
  function fmtGoal(sec) {
    sec = Math.max(0, Math.round(Number(sec) || 0));
    var m = Math.floor(sec / 60), s2 = sec % 60;
    if (m && s2) return m + '분 ' + s2 + '초';
    if (m) return m + '분';
    return s2 + '초';
  }

  // ---------- 저장 ----------
  var STORE_KEY = 'mathDaily.v3';
  // v3.13: 아이별 기록 — children[{id,name,tone}] + kidData[id] = { history, records, passCounts, goalSec, goalHits, daily, updatedAt, goalAt }
  //        기존 단일 기록(history·records·passCounts·goalSec·daily)은 첫 번째 아이(아이 1)로 무손실 이관한다.
  function defaultState() {
    return { mode: null, modeAuto: true, ci: 0, code: '', codeDate: '', view: 'worksheet', pin: '', recent: [], clearedAt: 0, children: [], activeKidId: '', kidData: {} };
  }
  function emptyKidData() { return { history: {}, records: {}, passCounts: {}, goalSec: 0, goalHits: 0, daily: null, updatedAt: 0, goalAt: 0 }; }
  function objOr(v) { return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }
  function normKidData(d) {
    var src = (d && typeof d === 'object' && !Array.isArray(d)) ? d : {};
    var out = emptyKidData();
    out.history = objOr(src.history);
    out.records = objOr(src.records);
    out.passCounts = objOr(src.passCounts);
    var gs = Number(src.goalSec); out.goalSec = (isFinite(gs) && gs > 0) ? gs : 0;
    var gh = Number(src.goalHits); out.goalHits = (isFinite(gh) && gh > 0) ? Math.floor(gh) : 0;
    out.daily = (src.daily && typeof src.daily === 'object') ? src.daily : null;
    out.updatedAt = Number(src.updatedAt) || 0;
    out.goalAt = Number(src.goalAt) || 0;
    return out;
  }
  // children 이 없던(v3.12 이하) 저장이면 legacy(=기존 저장 객체)의 단일 기록을 아이 1(k1)로 그대로 옮긴다.
  function normalizeKids(s, legacy) {
    var l = (legacy && typeof legacy === 'object') ? legacy : null;
    if (!s.kidData || typeof s.kidData !== 'object' || Array.isArray(s.kidData)) s.kidData = {};
    var arr = Array.isArray(s.children) ? s.children : [];
    var seen = {}, list = [];
    arr.forEach(function (k) {
      if (!k || typeof k !== 'object') return;
      var id = String(k.id || '').trim(); if (!id || seen[id]) return; seen[id] = 1;
      var nm = String(k.name == null ? '' : k.name).trim();
      if (!nm) nm = '아이 ' + (list.length + 1);
      var tone = (list.length === 0) ? 'navy' : (list.length === 1 ? 'orange' : (k.tone === 'orange' ? 'orange' : 'navy'));
      list.push({ id: id, name: nm.slice(0, 12), tone: tone });
    });
    var nd = {};
    list.forEach(function (k, i) {
      var src = s.kidData[k.id];
      if (!src && i === 0 && l) src = l;
      nd[k.id] = normKidData(src);
    });
    if (!list.length) {
      list = [{ id: 'k1', name: '아이 1', tone: 'navy' }];
      nd = { k1: normKidData(s.kidData.k1 || l || null) };
    }
    s.children = list; s.kidData = nd;
    if (!s.activeKidId || !list.some(function (k) { return k.id === s.activeKidId; })) s.activeKidId = list[0].id;
    return s;
  }
  // S.history · S.records · S.passCounts · S.goalSec · S.goalHits · S.daily 는 지금 고른 아이(activeKidId)의 기록을 가리킨다.
  var KID_DATA_KEYS = ['history', 'records', 'passCounts', 'goalSec', 'goalHits', 'daily'];
  function defineKidAccessors(s) {
    KID_DATA_KEYS.forEach(function (key) {
      Object.defineProperty(s, key, {
        get: function () { var d = s.kidData[s.activeKidId]; if (!d) { d = emptyKidData(); s.kidData[s.activeKidId] = d; } return d[key]; },
        set: function (v) { var d = s.kidData[s.activeKidId]; if (!d) { d = emptyKidData(); s.kidData[s.activeKidId] = d; } d[key] = v; },
        enumerable: false, configurable: true
      });
    });
    return s;
  }
  // v3.6: 아이패드 첫 진입 — 화면 폭(window.innerWidth)은 PWA 첫 프레임·세로 상태에서 잠깐 작게(820 등) 보고될 수 있다.
  // 기기 자체의 큰 화면(가로/세로 상관없이 가장 긴 변 ≥ 900)으로 기기를 판별해 모드를 정한다.
  function deviceIsWide() {
    var w = window.innerWidth || 0, h = window.innerHeight || 0;
    var sw = (window.screen && window.screen.width) || 0, sh = (window.screen && window.screen.height) || 0;
    return Math.max(w, h, sw, sh) >= 900;
  }
  function loadState() {
    var s = defaultState();
    var legacy = null;
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && typeof d === 'object') {
          for (var k in s) if (k in d) s[k] = d[k];
          if (!Array.isArray(d.children) || !d.children.length) legacy = d; // v3.12 이하 단일 기록
        }
      }
      if (!raw) { // v2 기록은 최고 기록만 참고하지 않고 새로 시작
        localStorage.removeItem('mathDaily.v1');
      }
    } catch (e) { }
    normalizeKids(s, legacy);
    defineKidAccessors(s);
    if (typeof s.ci !== 'number' || s.ci < 0 || s.ci >= FLAT.length) s.ci = 0;
    // v3.10: 마지막 문제지 날짜(codeDate)를 기기에 함께 저장 — 날짜가 바뀌면 어제 문제지 번호를 그대로 쓰지 않고 오늘 새 번호를 뽑는다.
    var td0 = todayStr();
    var cp0 = s.code ? MD.parseCode(s.code) : null;
    if (!s.code || !cp0 || cp0.ci !== s.ci) { s.code = MD.makeCode(s.ci); s.codeDate = td0; }
    else if (s.codeDate !== td0) { s.code = MD.makeCode(s.ci); s.codeDate = td0; }
    if (typeof s.codeDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s.codeDate)) s.codeDate = td0;
    if (!Array.isArray(s.recent)) s.recent = [];
    // modeAuto(자동으로 정한 모드)는 아이패드 큰 화면이면 아이 모드, 폰이면 보호자 모드로 — 첫 프레임 폭에 흔들리지 않는다.
    // 보호자/아이가 직접 모드를 고른 뒤에는 modeAuto=false로 두어 그 선택을 지킨다.
    if (s.modeAuto === undefined) s.modeAuto = true;
    if (s.mode !== 'parent' && s.mode !== 'kid') s.modeAuto = true;
    if (s.modeAuto) s.mode = deviceIsWide() ? 'kid' : 'parent';
    return s;
  }
  var S = loadState();
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { } }
  save();

  // ---------- 아이별 기록 도우미 (v3.13) ----------
  function kidById(id) { for (var i = 0; i < S.children.length; i++) if (S.children[i].id === id) return S.children[i]; return null; }
  function activeKid() { return kidById(S.activeKidId) || S.children[0]; }
  function kidNumOf(id) { for (var i = 0; i < S.children.length; i++) if (S.children[i].id === id) return i + 1; return 1; }
  function kidDataOf(id) { if (!S.kidData[id] || typeof S.kidData[id] !== 'object') S.kidData[id] = emptyKidData(); return S.kidData[id]; }
  function kidPassCountOf(id, ci) { var key = passKeyCi(ci); var d = S.kidData[id]; var n = (d && d.passCounts) ? Number(d.passCounts[key]) : 0; return (isFinite(n) && n > 0) ? n : 0; }
  function kidBestOf(id, ci) { var d = S.kidData[id]; var b = (d && d.records) ? d.records[passKeyCi(ci)] : null; var ms = b ? Number(b.ms) : 0; return (isFinite(ms) && ms > 0) ? ms : null; }
  function kidMonthDays(id, y, mo) {
    var h = (S.kidData[id] && S.kidData[id].history) ? S.kidData[id].history : {};
    var pre = y + '-' + String(mo + 1).padStart(2, '0') + '-'; var n = 0;
    Object.keys(h).forEach(function (k) { if (k.indexOf(pre) === 0 && historyAttemptOf(h[k])) n++; });
    return n;
  }
  function kidSemPassSum(id, grade, sem) {
    var d = S.kidData[id]; if (!d) return 0;
    var pre = grade + ':' + sem + ':'; var sum = 0;
    Object.keys(d.passCounts || {}).forEach(function (k) { if (k.indexOf(pre) === 0) sum += Math.max(0, Number(d.passCounts[k]) || 0); });
    return sum;
  }
  function fmtBestKo(ms) { var sec = Math.max(1, Math.round(ms / 1000)); var m = Math.floor(sec / 60), s = sec % 60; return m ? (m + '분 ' + String(s).padStart(2, '0') + '초') : (s + '초'); }
  function goalLabelOf(sec) { var mm = { 0: '목표 없음', 30: '30초', 60: '1분', 90: '1분 30초', 120: '2분', 180: '3분', 300: '5분' }; return mm.hasOwnProperty(sec) ? mm[sec] : fmtGoal(sec); }
  function kidProgressOf(id) {
    var st = stepByCi(S.ci); var d = kidDataOf(id); var total = 0, done = 0;
    FLAT.forEach(function (f) {
      if (f.grade === st.grade && f.sem === st.sem) { total++; if (Number(d.passCounts[passKeyCi(f.ci)]) > 0) done++; }
    });
    return { done: done, total: total, pct: total ? Math.round(done / total * 100) : 0, label: st.grade + '학년 ' + (st.sem === 3 ? '보충학습' : st.sem + '학기') };
  }
  function kidSummaryText(id) {
    var now = new Date(); var best = kidBestOf(id, S.ci);
    return '이번 달 ' + kidMonthDays(id, now.getFullYear(), now.getMonth()) + '일 · 통과 ' + kidPassCountOf(id, S.ci) + '회 · 최고 ' + (best ? fmtBestKo(best) : '—');
  }
  function nextKidTone() { return (S.children.length % 2 === 0) ? 'navy' : 'orange'; }
  function nextKidName() {
    var used = {}; S.children.forEach(function (k) { used[k.name] = 1; });
    for (var n = 1; n < 200; n++) { var nm = '아이 ' + n; if (!used[nm]) return nm; }
    return '아이 ' + (S.children.length + 1);
  }
  function newKidId() {
    var id;
    do { id = 'k' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36); } while (kidById(id) || S.kidData[id]);
    return id;
  }
  function addKid() {
    var k = { id: newKidId(), name: nextKidName(), tone: nextKidTone() };
    S.children.push(k); S.kidData[k.id] = emptyKidData();
    S.activeKidId = k.id;
    save(); syncTouch();
    return k;
  }
  function renameKid(id, name) {
    var k = kidById(id); if (!k) return false;
    var nm = String(name == null ? '' : name).trim().replace(/\s+/g, ' ').slice(0, 12);
    if (!nm || nm === k.name) return false;
    k.name = nm; kidDataOf(id).updatedAt = Date.now();
    save(); syncTouch();
    return true;
  }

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
  // v3.11: 인쇄·미리보기(문제지 시트) 전용 변형 — 패드 아이 모드 문제(p.html)는 그대로 둔다.
  //  · 단위의 합·차(unitsum): 답자리 빈칸 뒤에 붙은 단위(m·cm·시간·분·초·L·mL·kg·g)를 뺀다.
  //  · 5-2-1(수의 범위와 어림하기): 답자리 네모칸(□)을 뺀다(빈칸 테두리만 지우고 자리는 남긴다).
  function sheetStripUnits(html) {
    var h = String(html);
    var UNITS = '(?:mL|km|cm|kg|mm|m|L|g|시간|분|초)';
    // 가로셈 답의 단위 칸(<span class="ul">m</span> 등) 제거
    h = h.replace(/<span class="ul">[^<]*<\/span>/g, '');
    // 세로셈·가로셈 답의 빈칸 뒤에 바로 붙은 단위(m·cm·시간·분·초·L·mL·kg·g) 제거
    h = h.replace(new RegExp('(<span class="blank [^"]*"><\\/span>)\\s*' + UNITS, 'g'), '$1');
    return h;
  }
  function sheetClassOf(st) {
    var cls = 'sheet ' + sizeClass(st) + (isGrid(st) ? ' gridsheet' : '') + (st.gen === 'divShare' ? ' longstep' : '');
    if (isDrawClock(st)) cls += ' clkdraw'; // v3.11 ② 시계 그리기 인쇄: 빈 시계 최대 크기
    if (st.gen === 'ladder') cls += ' bdleft'; // v3.11 ⑦ 5-1-2-4·6 인쇄: 거꾸로 나눗셈 왼쪽 여백
    if (st.grade === 5 && st.sem === 2 && st.ch === 1) cls += ' noqbox'; // v3.11 ⑧ 5-2-1 인쇄: 답자리 □ 제거
    if (st.gen === 'ratioRate') cls += ' ratio4one'; // v3.11 ⑨ 6-1-4-2 인쇄: 표 머리글 한 줄
    return cls;
  }
  function buildSheetHTML(probs, st, code) {
    if (isGrid(st)) {
      // v3.11 ①: 인쇄용 10×10칸에서 No.·월 일(분 초) 줄을 지우고 이름·날짜·시간 칸을 키운다
      return sheetHeadHTML(st, code) + nameRowHTML() +
        '<div class="gridbody">' + probs[0].html + '</div>';
    }
    var lines = 0; // 세로셈·나눗셈 아래 가로 점선(풀이 줄)은 인쇄하지 않는다
    var isRoundNoBox = (st.grade === 5 && st.sem === 2 && st.ch === 1);
    var items = probs.map(function (p, i) {
      var wl = '';
      var ph = String(p.html);
      if (st.gen === 'unitsum') ph = sheetStripUnits(ph);
      else if (isRoundNoBox) ph = ph.replace(/class="blank qblank"/g, 'class="blank ansblank"');
      return '<div class="ws-item"><div class="ws-num">' + (i + 1) + '</div><div class="ws-body">' + ph + wl + '</div></div>';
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
    ps.className = sheetClassOf(st);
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
  var calModalOpen = false, recFromCal = false;
  function closeModal() { $('#modalRoot').innerHTML = ''; calModalOpen = false; recFromCal = false; }
  // v3.6.1: 모달 밖을 누르거나 돌아가기·닫기를 누를 때 — 달력 모달에서 연 날짜 기록이면 달력으로 되돌아간다
  function requestModalClose() {
    var root = $('#modalRoot');
    if (!root || !root.firstChild) return;
    if ($('#recSave', root)) {
      recEdit = null;
      if (recFromCal) { recFromCal = false; openCalendarModal(); } else closeModal();
      return;
    }
    if ($('#pkClose', root)) {
      if (pk && pk.onPick) { renderDateRecordModal(); } else closeModal();
      return;
    }
    if ($('#rkName', root)) { // v3.13: 이름 바꾸기 모달 — 닫으면 원래 화면/모달로 복귀
      var rkc = $('#rkCancel', root); if (rkc) { rkc.click(); return; }
    }
    closeModal();
  }
  function openModal(inner, centered) {
    $('#modalRoot').innerHTML = '<div class="modal-back"' + (centered ? ' style="align-items:center"' : '') + '><div class="modal' + (centered ? ' gate' : '') + '">' + inner + '</div></div>';
    var back = $('#modalRoot .modal-back');
    back.addEventListener('mousedown', function (e) { if (e.target === back) requestModalClose(); });
  }

  // 보호자 모드 전환은 아이 모드의 '보호자' 버튼으로 바로 이동해요 (인증·PIN 없음)

  // =========================================================
  //  보호자 모드
  // =========================================================
  var ansErr = '';
  function parentHead() {
    return '<header class="ph-head"><div class="brand"><img class="logo" src="assets/icon-180.png" alt=""><div><strong>일일 연산 챌린지</strong><span>초등 1~6학년 · 10문제</span></div></div>' +
      '<div class="head-right"><button class="modebtn calbtn" id="btnCalendar">📅 달력</button><button class="modebtn" id="btnKidMode">🎒 아이 모드</button><button class="iconbtn" id="btnSettings" aria-label="설정">⚙️</button></div></header>';
  }
  function worksheetViewHTML(st, probs) {
    var sheet = buildSheetHTML(probs, st, S.code);
    var cnt = isGrid(st) ? '10×10칸 1세트 · A4 가로 한 장' : '10문제 · A4 한 장';
    return '<div class="ph-body">' +
      '<section class="selbar">' +
      '<div class="sb-top"><span class="sg"><b>' + st.grade + '학년 ' + (st.sem === 3 ? '보충학습' : st.sem + '학기') + '</b> · ' + esc(st.chLabel) + '</span>' +
      (passCountCi(S.ci) > 0 ? '<span class="sb-pass">🏆 ' + esc(activeKid().name) + ' · 통과 ' + passCountCi(S.ci) + '회</span>' : '') +
      '<button class="chgbtn" id="btnPick">바꾸기 <span>▾</span></button></div>' +
      '<div class="st"><em>' + st.no + ')</em>' + esc(st.title) + '</div>' +
      '<div class="si">' + esc(st.ins) + '</div>' +
      '</section>' +
      '<section class="card paper-card">' +
      '<div class="pc-head"><span class="setno">#' + S.code + '</span><span class="meta">' + cnt + '</span><button class="smallbtn" id="btnNewCode">🔄 다른 문제지</button></div>' +
      '<div class="actions"><button class="btn-primary" id="btnPrint">🖨️ 문제지만 출력하기</button><button class="btn-secondary" id="btnAnswer">✅ 폰에서 정답 확인</button></div>' +
      '<div class="paper-shell"><div class="' + sheetClassOf(st) + ' preview-sheet" id="sheetPreview">' + sheet + '</div></div>' +
      '<div class="printnote"><span>답 자리는 인쇄용으로 깨끗하게 비워 둬요 · 정답지·풀이는 인쇄되지 않아요</span><span>예전 문제지는 번호 <b>#' + S.code + '</b>로 찾을 수 있어요</span></div>' +
      '</section>' +
      '</div>';
  }

  // ---------- 단계 선택 시트 ----------
  var pk = null;
  function openPickerSheet(opts) {
    opts = (opts && typeof opts === 'object' && !opts.type) ? opts : {};
    var st = stepByCi(opts.ci != null ? opts.ci : S.ci);
    pk = { grade: st.grade, sem: st.sem, ch: st.ch, onPick: opts.onPick || null };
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
      var pc = passCountCi(idx);
      return '<button class="strow' + (on ? ' on' : '') + '" data-pci="' + idx + '"><span class="n">' + s.no + '</span><span class="tt">' + esc(s.title) + '</span>' + (pc > 0 ? '<span class="pcnt">🏆 통과 ' + pc + '회</span>' : '') + '<span class="ck">' + (on ? '✓ 지금 단계' : '›') + '</span></button>';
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
    $('#pkClose').addEventListener('click', function () { if (pk && pk.onPick) { renderDateRecordModal(); } else closeModal(); });
    $('#pkCancel').addEventListener('click', function () { if (pk && pk.onPick) { renderDateRecordModal(); } else closeModal(); });
    $$('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { pk.grade = +b.getAttribute('data-pg'); pk.sem = semestersOf(pk.grade)[0]; renderPickerSheet(); }); });
    $$('[data-ps]').forEach(function (b) { b.addEventListener('click', function () { pk.sem = +b.getAttribute('data-ps'); renderPickerSheet(); }); });
    $$('[data-pc]').forEach(function (b) { b.addEventListener('click', function () { pk.ch = +b.getAttribute('data-pc'); renderPickerSheet(); }); });
    $$('[data-pci]').forEach(function (b) { b.addEventListener('click', function () {
      var idx = +b.getAttribute('data-pci');
      if (pk.onPick) { var cb = pk.onPick; pk.onPick = null; cb(idx); return; }
      selectCi(idx);
    }); });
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
      S.ci = ci; S.code = MD.makeCode(ci); S.codeDate = todayStr(); S.view = 'worksheet'; ansErr = ''; S.daily = null;
      kid.phase = 'ready'; kid.res = null; kid.problems = []; kid.paused = false; kid.done = []; kid.editing = false; kid.returnTo = null;
      kid.penDrafts = {}; kid.penCur = null; kid.calOpen = false;
      resetCalView(); save(); closeModal(); render(); return;
    }
    S.ci = ci; S.code = MD.makeCode(ci); S.codeDate = todayStr(); S.view = 'worksheet'; ansErr = ''; save(); closeModal(); render();
  }
  function loadCode(raw) {
    var p = MD.parseCode(raw);
    if (!p || p.ci >= FLAT.length) { ansErr = '문제지 번호가 올바르지 않아요. 7자리 숫자·영문 (예: #7K4F9Q2)'; render(); return false; }
    ansErr = '';
    S.ci = p.ci; S.code = p.code;
    S.codeDate = todayStr(); // v3.10: 직접 불러온 문제지 번호는 그 순간에는 자동 날짜 갱신으로 덮어쓰지 않고 유지한다
    S.recent = [{ code: p.code, ci: p.ci }].concat((S.recent || []).filter(function (r) { return r.code !== p.code; })).slice(0, 8);
    save(); render(); return true;
  }
  function bindParent() {
    var bPick = $('#btnPick'); if (bPick) bPick.addEventListener('click', openPickerSheet);
    var bNew = $('#btnNewCode'); if (bNew) bNew.addEventListener('click', function () { S.code = MD.makeCode(S.ci); S.codeDate = todayStr(); ansErr = ''; save(); render(); showToast('새 문제지를 만들었어요'); });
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
    var bCal = $('#btnCalendar'); if (bCal) bCal.addEventListener('click', openCalendarModal);
  }

  // ---------- 설정 ----------
  function openSettings() {
    openModal(
      '<div class="sm-grab"></div>' +
      '<div class="sm-head"><h3>보호자 설정</h3><button type="button" class="sm-close" id="setClose" aria-label="닫기">✕</button></div>' +
      '<div class="sm-body set-body" id="setBody">' +
      '<div class="set-block"><h4>💾 기록 백업 (내보내기 · 불러오기)</h4><p>연산 달력과 최고 기록이 들어 있어요. 이름·전화번호 같은 개인정보는 아무것도 저장하지 않아요.</p>' +
      '<div class="set-row"><button class="sbtn green" id="btnExport">⬇️ 내보내기</button><button class="sbtn" id="btnImport">⬆️ 불러오기</button><input type="file" id="importFile" accept=".json,application/json,text/plain" hidden></div></div>' +
      '<div class="set-block" id="syncBlock"><h4>☁️ 폰 · 아이패드 자동 동기화</h4>' +
      '<p>아이별 연산 달력, 단계별 최고 기록, 차시별 1차 통과 횟수, 목표 시간을 두 기기에서 아이 id 기준으로 합쳐요. 변경 후 2초 뒤 자동으로 올리고, 앱을 열거나 다시 볼 때 내려받아 병합해요.</p>' +
      '<div class="set-row" style="flex-direction:column;align-items:stretch;flex-wrap:nowrap;gap:6px">' +
      '<input type="url" class="sync-url" id="syncUrl" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off" spellcheck="false" inputmode="url">' +
      '<div class="set-row" style="flex-wrap:nowrap"><input type="password" class="sync-code" id="syncCode" placeholder="백업 코드" autocomplete="new-password" spellcheck="false"><button class="sbtn green" type="button" id="btnSyncCheck">연결 확인</button></div>' +
      '<div class="set-row"><button class="sbtn primary" type="button" id="btnSyncNow">지금 동기화</button><button class="sbtn" type="button" id="btnSyncPull">불러오기</button></div>' +
      '</div>' +
      '<div class="sync-state" id="syncState"></div>' +
      '<div class="sync-hint">구글 드라이브 <b>피클_앱_백업/일일연산</b> 폴더에 저장돼요. 주소·코드는 이 기기에만 저장돼요.</div>' +
      '</div>' +
      '<div class="set-block"><h4>🎒 오늘의 도전</h4><p>아이의 오늘 도전 기록(차수·결과)을 처음부터 다시 시작하게 해요. 단계별 최고 기록은 그대로 남아요.</p>' +
      '<div class="set-row"><button class="sbtn" id="btnResetDaily">오늘의 도전 초기화</button><button class="sbtn primary" id="btnGoKid">🎒 아이 모드로 전환</button></div></div>' +
      '<div class="set-block"><h4>🗑️ 전체 기록 초기화</h4><p>연산 달력·단계별 최고 기록·오늘의 도전을 테스트 기록까지 통째로 비워요. 되돌릴 수 없어요.</p>' +
      '<div class="set-row"><button class="sbtn red" id="btnResetAll">전체 기록 초기화</button></div></div>' +
      '<div style="font-size:10.5px;color:var(--ink3);line-height:1.5;padding:0 2px;flex:none">일일 연산 챌린지 v3.13 · 기기 localStorage에 저장 · 동기화를 연결한 경우에만 구글 드라이브로 전송 · 아이 모드의 ⚙️ 설정 버튼은 바로 전환돼요</div>' +
      '</div>'
    );
    var mEl = $('#modalRoot .modal'); if (mEl) mEl.classList.add('sheet-modal');
    var back = $('#modalRoot .modal-back'); if (back) back.classList.add('sheetback');
    if (window.innerWidth >= 900) { if (mEl) mEl.classList.add('center'); if (back) back.classList.add('center'); }
    $('#setClose').addEventListener('click', requestModalClose);
    $('#btnExport').addEventListener('click', exportData);
    $('#btnImport').addEventListener('click', function () { $('#importFile').click(); });
    $('#importFile').addEventListener('change', function (e) { var f = e.target.files && e.target.files[0]; if (!f) return; var rd = new FileReader(); rd.onload = function () { importData(String(rd.result || '')); }; rd.readAsText(f); });
    $('#btnResetDaily').addEventListener('click', function () {
      if (!S.history || typeof S.history !== 'object') S.history = {};
      S.history[todayStr()] = { deleted: true, updatedAt: Date.now() };
      S.daily = null; save(); syncTouch(); closeModal(); showToast('오늘의 도전을 초기화했어요'); if (S.mode === 'kid') { stopKidTimer(); kid.phase = 'ready'; render(); }
    });
    $('#btnGoKid').addEventListener('click', function () { closeModal(); enterKidMode(); });
    $('#btnResetAll').addEventListener('click', function () {
      if (!window.confirm('연산 달력·단계별 최고 기록·오늘의 도전 기록을 모두 지울까요? 되돌릴 수 없어요.')) return;
      clearAllRecords();
    });
    bindSyncSettings();
  }
  // v3.8: 전체 기록 초기화 — history·records·daily 등을 통째로 비우고, 동기화 중이면 clearedAt을 올려 초기화 상태가 백업에도 반영되게 한다
  // v3.13: 아이 목록(이름)은 두고 모든 아이의 기록만 비운다.
  function clearAllRecords() {
    S.children.forEach(function (k) { var d = kidDataOf(k.id); d.history = {}; d.records = {}; d.passCounts = {}; d.daily = null; d.goalHits = 0; });
    S.daily = null; S.recent = []; S.clearedAt = Date.now();
    save();
    stopKidTimer(); kid.phase = 'ready'; kid.res = null; kid.problems = []; kid.entries = []; kid.done = [];
    kid.editing = false; kid.returnTo = null; kid.paused = false; kid.pausedElapsed = 0; kid.pen = false; kid.penErase = false;
    kid.penDrafts = {}; kid.penCur = null;
    closeModal(); showToast('전체 기록을 초기화했어요');
    if (S.mode === 'kid') render(); else renderParent();
    if (syncReady()) { if (syncTimer) { clearTimeout(syncTimer); syncTimer = 0; } syncFull(true); }
  }
  function exportData() {
    var payload = { app: 'math-daily', version: 313, exportedAt: new Date().toISOString(), data: S };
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
    if (!d || typeof d !== 'object' || !('children' in d || 'kidData' in d || 'records' in d || 'ci' in d || 'daily' in d)) { showToast('일일 연산 기록 파일이 아니에요'); return; }
    if (!window.confirm('지금 기기의 기록을 가져온 기록으로 덮어쓸까요?')) return;
    var ns = defaultState();
    for (var k in ns) if (k in d) ns[k] = d[k];
    var legacy = (!Array.isArray(d.children) || !d.children.length) ? d : null;
    normalizeKids(ns, legacy);
    defineKidAccessors(ns);
    if (typeof ns.ci !== 'number' || ns.ci < 0 || ns.ci >= FLAT.length) ns.ci = 0;
    if (!ns.code || !MD.parseCode(ns.code) || MD.parseCode(ns.code).ci !== ns.ci) { ns.code = MD.makeCode(ns.ci); ns.codeDate = todayStr(); }
    else if (ns.codeDate !== todayStr()) { ns.code = MD.makeCode(ns.ci); ns.codeDate = todayStr(); }
    if (typeof ns.codeDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(ns.codeDate)) ns.codeDate = todayStr();
    if (typeof ns.pin !== 'string') ns.pin = '';
    if (!Array.isArray(ns.recent)) ns.recent = [];
    if (typeof ns.clearedAt !== 'number' || !isFinite(ns.clearedAt)) ns.clearedAt = 0;
    if (ns.mode !== 'parent' && ns.mode !== 'kid') ns.mode = S.mode;
    // 다른 기기 백업 파일을 불러와도 이 기기의 화면 모드(폰=보호자·아이패드=아이)는 그대로 둔다
    ns.mode = S.mode; ns.modeAuto = S.modeAuto;
    ns.view = 'worksheet';
    S = ns; wsCache = {}; save(); closeModal(); showToast('기록을 불러왔어요'); syncTouch(); render();
  }

  // =========================================================
  //  아이 모드
  // =========================================================
  // =========================================================
  //  아이 모드
  // =========================================================
  var kid = {
    phase: 'ready', cur: 0, problems: [], entries: [], timerStart: 0, timerId: null, pen: false, penErase: false,
    penDrafts: {}, penCur: null,
    grid: null, gridSel: -1, clock: null, clockTouched: false, clockAnswers: [], clockDrafts: [], res: null,
    done: [], editing: false, returnTo: null, paused: false, pausedElapsed: 0, calOpen: false
  };
  var calView = null;
  function resetCalView() { var n = new Date(); calView = new Date(n.getFullYear(), n.getMonth(), 1); }
  function kidDoneCount() { var n = 0; for (var i = 0; i < 10; i++) if (kid.done && kid.done[i]) n++; return n; }
  function firstUnsolved() { for (var i = 0; i < 10; i++) if (!(kid.done && kid.done[i])) return i; return -1; }
  function elapsedNow() { return kid.paused ? Math.max(0, kid.pausedElapsed) : Math.max(0, performance.now() - kid.timerStart); }
  function resetKidAttemptForSwitch() {
    stopKidTimer();
    kid.phase = 'ready'; kid.res = null; kid.problems = []; kid.entries = []; kid.done = [];
    kid.editing = false; kid.returnTo = null; kid.paused = false; kid.pausedElapsed = 0;
    kid.pen = false; kid.penErase = false; kid.penDrafts = {}; kid.penCur = null;
    kid.cur = 0; kid.grid = null; kid.clock = null; kid.clockAnswers = []; kid.clockDrafts = [];
    kid.calOpen = false;
  }
  // v3.13: 아이 전환 — 풀이 중이면 확인 뒤 지금까지의 날짜 기록만 남기고 새 아이 화면으로.
  function switchKid(id) {
    if (!id || id === S.activeKidId) return false;
    if (!kidById(id)) return false;
    if (S.mode === 'kid' && kid.phase === 'solve') {
      if (!window.confirm('풀이 중이에요. 아이를 바꾸면 지금 도전은 끝나요. 바꿀까요?')) return false;
      recordDailyHistory();
    }
    if (S.mode === 'kid') resetKidAttemptForSwitch();
    S.activeKidId = id; resetCalView(); save();
    return true;
  }
  function enterKidMode() { S.mode = 'kid'; S.modeAuto = false; kid.calOpen = false; kid.phase = 'ready'; kid.problems = []; kid.res = null; kid.paused = false; kid.penDrafts = {}; kid.penCur = null; stopKidTimer(); resetCalView(); save(); render(); }
  function enterParentMode() { stopKidTimer(); kid.paused = false; S.mode = 'parent'; S.modeAuto = false; save(); render(); }
  // 날짜별 기록 한 칸 → 끝낸 차수(1~3), 없으면 0. 삭제 표시(deleted)는 없는 기록으로 본다.
  function historyAttemptOf(rec) {
    if (!rec || typeof rec !== 'object' || rec.deleted === true) return 0;
    if (rec.done === false) return 0;
    var a = Math.floor(Number(rec.attempt));
    return (a >= 1 && a <= 3) ? a : 0;
  }
  function recordDailyHistory() {
    if (!S.daily || !S.daily.done || !S.daily.date) return;
    if (!S.history || typeof S.history !== 'object') S.history = {};
    var a = Math.floor(Number(S.daily.attempt)); if (!(a >= 1 && a <= 3)) a = 1;
    var prev = S.history[S.daily.date];
    var pa = historyAttemptOf(prev);
    var now = Date.now();
    var ci = (typeof S.daily.ci === 'number') ? S.daily.ci : S.ci;
    if (!pa || a < pa) {
      S.history[S.daily.date] = { attempt: a, done: true, ci: ci, source: 'app', at: now, updatedAt: now };
      save(); syncTouch();
    } else if (pa === a && prev && !prev.deleted && (prev.ci == null || prev.ci === '')) {
      prev.ci = ci; prev.done = true; prev.updatedAt = now; save(); syncTouch();
    }
  }
  // v3.9: 1차(첫 시도)에 만점(또는 오답 정정으로 만점)이면 그 차시의 1차 통과 횟수를 1 늘린다. 2·3차는 세지 않는다.
  function addFirstPass(res, key) {
    if (!res || !res.ok || Number(res.attempt) !== 1 || res.passCounted) return false;
    res.passCounted = true;
    if (!S.passCounts || typeof S.passCounts !== 'object') S.passCounts = {};
    var k = key || stageKey();
    S.passCounts[k] = Math.max(0, Number(S.passCounts[k]) || 0) + 1;
    return true;
  }
  function ensureDaily() {
    var t = todayStr();
    if (!S.daily || S.daily.date !== t || S.daily.ci !== S.ci) { S.daily = { date: t, ci: S.ci, attempt: 1, results: [], done: false, goalSec: Number(S.goalSec) || 0 }; save(); }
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
  // v3.6: 아이패드 첫 진입 — PWA 첫 프레임·세로 상태에서 화면 폭이 잠깐 좁게(820 등) 잡혀도
  // 기기가 아이패드(넓은 화면)이고 화면 폭이 900 이상이 되면 곧바로 아이 모드 화면으로 바꾼다.
  function kidIsWide() { return window.innerWidth >= 900; }
  function showKidFullView() {
    if (!$('#screenKid')) $('#app').innerHTML = '<div id="screenKid"></div>';
    if (kid.phase === 'solve' && kid.problems && kid.problems.length) {
      var st = stepByCi(S.ci);
      if (isGrid(st)) renderKidGrid(); else if (isDrawClock(st)) renderKidDrawClock(); else renderKidSolve();
      if (!kid.timerId && !kid.paused) kid.timerId = setInterval(tickTimer, 100);
      return;
    }
    if (kid.calOpen) { renderKidCalendar(); return; }
    if (kid.phase === 'result' && kid.res) { renderKidResult(); return; }
    var keepCal = calView;
    enterKidView();
    calView = keepCal;
  }
  function ensureKidLayout() {
    if (S.mode !== 'kid') return;
    var wide = kidIsWide();
    var kidEl = $('#screenKid');
    var small = !!(kidEl && $('.ksmall', kidEl));
    if (wide) {
      if (!kidEl || small) showKidFullView();
    } else if (kidEl && !small) {
      renderKidSmall();
    } else if (!kidEl) {
      render();
    }
  }
  function enterKidView() {
    ensureDaily();
    stopKidTimer();
    if (kid.calOpen) { renderKidCalendar(); return; }
    resetCalView();
    if (S.daily.results.length >= S.daily.attempt) { kid.phase = 'result'; renderKidResult(); }
    else { kid.phase = 'ready'; kid.res = null; renderKidReady(); }
  }
  function startAttempt() {
    var st = stepByCi(S.ci);
    ensureDaily();
    S.daily.goalSec = Number(S.goalSec) || 0;
    save();
    resetCalView();
    var seed = S.daily.date + '|' + S.ci + '|' + S.daily.attempt;
    kid.problems = MD.genWorksheet(st.gen, seed, st.p);
    kid.entries = kid.problems.map(initEntry);
    kid.cur = 0; kid.phase = 'solve'; kid.pen = false; kid.penErase = false; kid.res = null; kid.clockTouched = false;
    kid.done = []; for (var di = 0; di < 10; di++) kid.done.push(false);
    kid.editing = false; kid.returnTo = null; kid.paused = false; kid.pausedElapsed = 0;
    kid.clockAnswers = []; kid.clockDrafts = [];
    kid.penDrafts = {}; kid.penCur = null;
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
  function isVertArithP(p) { return /class="vert(?: |")/.test(String((p && p.html) || '')); }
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
    if (ans.ui && ans.ui.kind === 'fracflex') return 'fracflex';
    if (ans.ui && ans.ui.kind === 'mulfrac') return 'mulfrac'; // v3.8: 나눗셈을 곱셈으로 (□ × □/□)
    if (ans.ui && ans.ui.kind === 'frac') return 'frac';
    if (ans.ui && ans.ui.kind === 'mixed') return 'mixed';
    if (ans.k === 'unit') return 'unit';
    if (ans.k === 'sym') return 'sym';
    if (isLongDivP(p)) return 'vdiv';
    if (ans.k === 'num') {
      if (ans.f && ans.f.d > 1 && /class="(?:fr|mx)"/.test(String(ans.html || ''))) return /class="mx"/.test(String(ans.html || '')) ? 'mixed' : 'frac';
      if (isVertArithP(p)) return 'vgrid';
    }
    return 'text';
  }
  function isPctP(p) { return !!(p && p.ans && p.ans.ui && p.ans.ui.kind === 'pct'); } // v3.8: % 버튼 필수 입력
  function isMixedEntry(e) { return e.ui === 'mixed' || (e.ui === 'fracflex' && e.mode === 'mixed'); }
  // v3.6: 분수 입력 순서 — 대분수: 자연수 → 분모 → 분자 / 진분수·가분수: 분모 → 분자
  function fracFieldOrder(e) { return isMixedEntry(e) ? ['w', 'd', 'n'] : ['d', 'n']; }
  // v3.7: 나눗셈 세로셈 — 피제수 첫 숫자 위 칸에서 첫 커서
  // v3.9: 몫이 소수(예: 4.05, 17.25, 12.375)면 소수점까지 포함한 전체 글자 수만큼 칸을 확보(최소 5칸)하고
  //       첫 커서를 그 몫의 첫 칸에 둔다 — 자연수 부분 뒤 '.'을 눌러도 소수점 이하가 다 들어간다.
  // v3.10: 몫 칸을 피제수 숫자 자리 위에 1:1로 정렬한다. 나누는 수에 소수점이 있으면 피제수·나누는 수의
  //        소수점을 오른쪽으로 옮겨 계산하므로(예: 4.6 ) 32.2 → 46 ) 322 = 7), 옮긴 피제수의 1의 자리가
  //        몫의 1의 자리 자리(u = pa + db - 1)가 된다. 몫의 소수점은 자리 u의 오른쪽 경계(옮긴 소수점 바로 위)에
  //        붙고, 소수 자리는 그 오른쪽 — 필요하면 피제수 오른쪽 바깥으로 — 이어진다.
  function fracDecStr(f) { if (!f) return ''; if (f.d === 1) return String(f.n); return String(f.n / f.d); }
  function vdivAnsStr(p) {
    var ans = (p && p.ans) || {};
    if (ans.k === 'rem') return fracDecStr(ans.q);
    if (ans.k === 'num') {
      var h = String(ans.html == null ? '' : ans.html).replace(/<[^>]+>/g, '').trim();
      if (/^\d+(\.\d+)?$/.test(h)) return h;
      return fracDecStr(ans.f);
    }
    return '';
  }
  function ldEmWidth(s) { var w = 0; s = String(s || ''); for (var i = 0; i < s.length; i++) w += (s[i] === '.' ? 0.34 : 1.04); return w; }
  function vdivMeta(p) {
    var h = String((p && p.html) || '');
    var dm = h.match(/data-dv="([0-9.]+)"/), sm = h.match(/data-ds="([0-9.]+)"/);
    if (!dm || !sm) { // 예전 형식 fallback
      var nvm = h.match(/data-nv="(\d+)"/); var nvf = nvm ? +nvm[1] : 1;
      var z = new Array(nvf + 1).join('0');
      return { dv: z, ds: '1', digits: z, nV: nvf, pa: nvf, db: 0, u: nvf - 1 };
    }
    var dv = dm[1], ds = sm[1];
    var digits = dv.replace(/\./g, '');
    var di = dv.indexOf('.');
    var pa = di < 0 ? digits.length : di; // 피제수 정수 자릿수(= 소수점 앞 글자 수)
    var dsi = ds.indexOf('.');
    var db = dsi < 0 ? 0 : (ds.length - dsi - 1); // 나누는 수 소수 자릿수
    return { dv: dv, ds: ds, digits: digits, nV: digits.length, pa: pa, db: db, u: pa + db - 1 };
  }
  function vdivTargetInfo(p) {
    var meta = vdivMeta(p), t = vdivAnsStr(p);
    var dot = t.indexOf('.'), tDig = t.replace(/\./g, '').length;
    var tK = dot < 0 ? tDig : dot;
    if (!tDig) return { t: t, tDig: 0, tK: 0, first: Math.max(0, meta.u), last: Math.max(0, meta.u) };
    var first = Math.max(0, meta.u - Math.max(0, tK - 1));
    var last = Math.max(first, meta.u + Math.max(0, tDig - tK));
    return { t: t, tDig: tDig, tK: tK, first: first, last: last };
  }
  function vdivSlotCount(p) {
    var meta = vdivMeta(p), ti = vdivTargetInfo(p);
    var need = Math.max(meta.nV, ti.last + 1, meta.u + 1, 5);
    return need + 4; // 여유 칸 4개 — 틀린 입력·소수 자리 연장 대비(빈 연장 칸은 숨김)
  }
  function vdivQLen(p) { return vdivSlotCount(p); }
  function vdivStartSel(p) { return vdivTargetInfo(p).first; }
  function vstrOf(cells, dots) {
    var s = '';
    for (var i = 0; i < cells.length; i++) { if (cells[i]) s += cells[i]; if (dots && dots[i]) s += '.'; }
    return s;
  }
  function initEntry(p) {
    var kind = uiOf(p), ans = (p && p.ans) || {}, ui = ans.ui || {};
    if (kind === 'boxes') {
      var n = (ui.n != null) ? ui.n : (ans.parts ? ans.parts.length : countBlanks(p.html));
      return { ui: 'boxes', vals: new Array(n).fill(''), sel: (ui.start != null ? ui.start : 0), max: ui.max || null, need: ui.need || null, join: ui.join || null, units: ui.units || null };
    }
    if (kind === 'frac') return { ui: 'frac', w: '', n: '', d: '', sel: 'd' };
    if (kind === 'mixed') return { ui: 'mixed', w: '', n: '', d: '', sel: 'w' };
    if (kind === 'fracflex') return { ui: 'fracflex', mode: 'one', val: '', w: '', n: '', d: '', sel: 'd' };
    if (kind === 'mulfrac') return { ui: 'mulfrac', stage: 'w', w: '', x: '', n: '', d: '', sel: 'w' }; // v3.9: □ → × → 일반 숫자칸 → (분수 버튼) □/□
    if (kind === 'fracs') {
      var cnt = (ui.n != null) ? ui.n : (ans.parts ? ans.parts.length : 2);
      var items = []; for (var i = 0; i < cnt; i++) items.push({ n: '', d: '' });
      return { ui: 'fracs', items: items, sel: 0, part: 'n' };
    }
    if (kind === 'vdiv') {
      var qLen = vdivSlotCount(p), qInit = [], qDotsInit = []; for (var qi = 0; qi < qLen; qi++) { qInit.push(''); qDotsInit.push(false); }
      return { ui: 'vdiv', q: qInit, qDots: qDotsInit, r: ['', '', ''], rDots: [false, false, false], part: 'q', sel: vdivStartSel(p), rem: !!(ui.rem != null ? ui.rem : (ans.k === 'rem')) };
    }
    if (kind === 'vgrid') {
      // v3.7: 소수 세로셈도 다른 세로 덧·뺄셈처럼 맨 뒤(오른쪽 끝) 칸에서 시작해 오른쪽→왼쪽으로
      return { ui: 'vgrid', cells: ['', '', '', '', ''], sel: 4, dir: -1 };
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
    var mxd = isMixedEntry(e);
    var w = mxd ? '<button type="button" class="kfcell kfw' + (e.sel === 'w' ? ' sel' : '') + (e.w ? '' : ' empty') + '" data-fk="w">' + esc(e.w || '') + '</button>' : '';
    return '<span class="kfracbox' + (mxd ? ' mixed' : '') + '" id="kFrac">' + w +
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
    for (var j = 0; j < 5; j++) {
      var v = e.cells[j] || '';
      out += '<button type="button" class="vcell' + (j === e.sel ? ' sel' : '') + (v ? ' filled' : '') + (v === '.' ? ' dotcell' : '') + '" data-vcell="' + j + '">' + esc(v) + '</button>';
    }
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
  // v3.10: 세로 나눗셈 몫 칸을 피제수 숫자 위에 1:1 정렬 — 소수 자리(피제수 오른쪽 바깥) 칸은
  //     쓸 때만 보이고(active), 그만큼 위쪽 가로 막대(SVG)도 오른쪽으로 연장한다.
  function updateVDivLayout(p, e) {
    var ldiv = $('#kProb .ldiv'); if (!ldiv || !e || e.ui !== 'vdiv') return;
    var meta = vdivMeta(p);
    var g = ldiv.querySelector('.qgrid'); if (!g) return;
    var maxActive = -1;
    if (e.part === 'q' && e.sel >= meta.nV) maxActive = Math.max(maxActive, e.sel);
    for (var j = meta.nV; j < e.q.length; j++) { if (e.q[j] || (e.qDots && e.qDots[j])) maxActive = Math.max(maxActive, j); }
    var ext = maxActive >= meta.nV ? (maxActive - meta.nV + 1) : 0;
    $$('.vqcell.vext', g).forEach(function (c) {
      c.classList.toggle('active', +c.getAttribute('data-vi') < meta.nV + ext);
    });
    var svg = ldiv.querySelector('.lbrsvg');
    if (svg) {
      var W0 = 0.40 + ldEmWidth(meta.dv) + 0.06;
      var W = W0 + ext * 1.04, H = 1.15;
      svg.style.width = W.toFixed(3) + 'em'; svg.style.height = H.toFixed(2) + 'em';
      svg.setAttribute('viewBox', '0 0 ' + W.toFixed(3) + ' ' + H.toFixed(2));
      var path = svg.querySelector('path');
      if (path) path.setAttribute('d', 'M' + (W - 0.02).toFixed(3) + ' 0.06 H0.05 C0.33 0.32 0.42 0.76 0.10 1.09');
    }
  }
  function vdivCellWrapHTML(e, part, j, isExt) {
    var cells = part === 'q' ? e.q : e.r;
    var dots = part === 'q' ? e.qDots : e.rDots;
    var cls = 'vqcell' + (part === 'r' ? ' rqcell' : '') + (isExt ? ' vext' : '') + (dots && dots[j] ? ' hasdot' : '');
    return '<span class="' + cls + '" data-vi="' + j + '">' +
      '<button type="button" class="vcell' + (e.part === part && j === e.sel ? ' sel' : '') + (cells[j] ? ' filled' : '') + '" data-vp="' + part + '" data-vi="' + j + '">' + esc(cells[j] || '') + '</button>' +
      '<i class="vdotmark" aria-hidden="true">.</i></span>';
  }
  function vdivGridHTML(e, part, p) {
    if (part === 'q') {
      var meta = vdivMeta(p);
      var out = '<span class="vgrid vdivgrid qgrid">';
      var j = 0, dv = meta.dv;
      for (var i = 0; i < dv.length; i++) {
        if (dv[i] === '.') out += '<span class="vqdotcol" aria-hidden="true"></span>'; // 피제수 소수점 자리 폭(.34em) — 몫 칸 없음
        else { out += vdivCellWrapHTML(e, 'q', j, j >= meta.nV); j++; }
      }
      for (; j < e.q.length; j++) out += vdivCellWrapHTML(e, 'q', j, true);
      return out + '</span>';
    }
    var ro = '<span class="vgrid vdivgrid rgrid">';
    for (var k = 0; k < e.r.length; k++) ro += vdivCellWrapHTML(e, 'r', k, false);
    return ro + '</span>';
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
    if (e.ui === 'fracflex') {
      if (e.mode === 'frac' || e.mode === 'mixed') return replaceNthBlank(html, 0, fracWidgetHTML(e));
      var fv = e.val || '';
      return replaceNthBlank(html, 0, '<span class="blank kblank' + (fv ? '' : ' empty') + '" id="kBlank">' + esc(fv) + '</span>');
    }
    if (e.ui === 'fracs') {
      var k = 0;
      return html.replace(/<span class="fracslot"><\/span>/g, function () { return fracsSlotHTML(e, k++); });
    }
    if (e.ui === 'mulfrac') {
      if (e.stage === 'w') return replaceNthBlank(html, 0, '<span class="blank kblank' + (e.w ? '' : ' empty') + '" id="kBlank">' + esc(e.w) + '</span>');
      if (e.stage === 'x') {
        return replaceNthBlank(html, 0, '<span class="kmulx" id="kMulX"><button type="button" class="kfcell kfw" data-mf="w">' + esc(e.w) + '</button><span class="op">×</span><span class="blank kblank' + (e.x ? '' : ' empty') + '" id="kBlank2">' + esc(e.x || '') + '</span></span>');
      }
      var wb = '<button type="button" class="kfcell kfw' + (e.sel === 'w' ? ' sel' : '') + (e.w ? '' : ' empty') + '" data-mf="w">' + esc(e.w) + '</button>';
      var nb = '<button type="button" class="kfcell' + (e.sel === 'n' ? ' sel' : '') + (e.n ? '' : ' empty') + '" data-mf="n">' + esc(e.n) + '</button>';
      var db = '<button type="button" class="kfcell' + (e.sel === 'd' ? ' sel' : '') + (e.d ? '' : ' empty') + '" data-mf="d">' + esc(e.d) + '</button>';
      return replaceNthBlank(html, 0, '<span class="kmulfrac" id="kMulFrac">' + wb + '<span class="op">×</span><span class="kfracf">' + nb + '<i class="kfbar"></i>' + db + '</span></span>');
    }
    if (e.ui === 'vgrid') return replaceNthBlank(html, 0, vgridHTML(e));
    if (e.ui === 'vdiv') {
      // v3.7: 나머지(⋯)와 나머지 입력 칸을 몫 칸 줄(.lq) 오른쪽 옆에 나란히 둔다
      // v3.10: 몫 칸 줄은 피제수 숫자 자리 위에서 시작하도록 나누는 수 + 괄호 폭(.42em)만큼 왼쪽을 띄운다
      var vmeta = vdivMeta(p);
      var remHTML = e.rem ? '<span class="vremwrap"><span class="vdots">⋯</span>' + vdivGridHTML(e, 'r', p) + '</span>' : '';
      var padEm = ldEmWidth(vmeta.ds) + 0.42;
      var qRow = '<span class="lqpad" style="width:' + padEm.toFixed(3) + 'em" aria-hidden="true"></span>' + vdivGridHTML(e, 'q', p) + remHTML;
      var out = html.replace('<span class="vdivslot"></span>', qRow);
      if (e.rem) out = out.replace('<span class="ldiv"', '<span class="ldiv hasrem"');
      return out;
    }
    var val = e.val || '';
    return replaceNthBlank(html, 0, '<span class="blank kblank' + (val ? '' : ' empty') + '" id="kBlank">' + esc(val) + '</span>');
  }
  // ---------- 입력값 → 답 문자열 / 표시 / 채점 ----------
  function numDigitsMatch(str, target) {
    if (!str || !target) return false;
    if (str.indexOf('.') >= 0) { // 소수점 버튼으로 직접 '.'을 넣은 경우
      if ((str.match(/\./g) || []).length !== 1 || !/^[0-9.]+$/.test(str)) return false;
      var fd = MD.parseNum(str);
      return !!(fd && fd.n === target.n && fd.d === target.d);
    }
    if (!/^[0-9]+$/.test(str)) return false;
    for (var cut = 0; cut <= str.length; cut++) {
      var cand = cut === str.length ? str : (cut === 0 ? '0.' + str : str.slice(0, cut) + '.' + str.slice(cut));
      var f = MD.parseNum(cand);
      if (f && f.n === target.n && f.d === target.d) return true;
    }
    return false;
  }
  function numDigitsFormat(str, target) {
    if (!str) return '';
    if (str.indexOf('.') >= 0) { var fdp = MD.parseNum(str); if (fdp && target && fdp.n === target.n && fdp.d === target.d) return str; }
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
      if (e.w && !e.n && !e.d) return e.w;
      if (e.w) return e.w + ' ' + (e.n || '') + '/' + (e.d || '');
      return (e.n || '') + '/' + (e.d || '');
    }
    if (e.ui === 'fracflex') {
      if (e.mode === 'one') return e.val || '';
      if (e.mode === 'frac') return (e.n || '') + '/' + (e.d || '');
      if (e.w && !e.n && !e.d) return e.w;
      if (e.w) return e.w + ' ' + (e.n || '') + '/' + (e.d || '');
      return (e.n || '') + '/' + (e.d || '');
    }
    if (e.ui === 'fracs') return e.items.map(function (it) { return (it.n || '') + '/' + (it.d || ''); }).join(', ');
    if (e.ui === 'mulfrac') {
      if (e.stage === 'w') return e.w || '';
      if (e.stage === 'x') return e.w + ' × ' + (e.x || '');
      return e.w + ' × ' + (e.n || '') + '/' + (e.d || '');
    }
    if (e.ui === 'vdiv') {
      var q = vstrOf(e.q, e.qDots), r = vstrOf(e.r, e.rDots);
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
      if (e.w && !e.n && !e.d) return e.w;
      return (e.w ? e.w + ' ' : '') + (e.n || '') + '/' + (e.d || '');
    }
    if (e.ui === 'fracflex') {
      if (e.mode === 'one') return e.val || '';
      if (!e.w && !e.n && !e.d) return '';
      return (e.w ? e.w + ' ' : '') + (e.n || '') + '/' + (e.d || '');
    }
    if (e.ui === 'fracs') return e.items.map(function (it) { return (it.n || '-') + '/' + (it.d || '-'); }).join(', ');
    if (e.ui === 'mulfrac') {
      if (e.stage === 'w') return e.w || '';
      if (e.stage === 'x') return e.w + ' × ' + (e.x || '');
      return e.w + ' × ' + ((e.n || e.d) ? ((e.n || '?') + '/' + (e.d || '?')) : '');
    }
    if (e.ui === 'vdiv') {
      var q = vstrOf(e.q, e.qDots), r = vstrOf(e.r, e.rDots);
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
    if (e.ui === 'fracflex') {
      if (e.mode === 'one') return [e.val || '—'];
      if (e.mode === 'frac') return [(e.n || e.d) ? ((e.n || '?') + '/' + (e.d || '?')) : '—'];
      if (e.mode === 'mixed' && e.w && !e.n && !e.d) return [e.w];
      return [(!e.w && !e.n && !e.d) ? '—' : ((e.w ? e.w + ' ' : '') + (e.n || '?') + '/' + (e.d || '?'))];
    }
    if (e.ui === 'fracs') return e.items.map(function (it) { return (it.n || it.d) ? ((it.n || '?') + '/' + (it.d || '?')) : '—'; });
    if (e.ui === 'mulfrac') return [entryDisplay(p, e) || '—'];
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
    if (e.ui === 'mixed') return (e.n !== '' && e.d !== '') || (e.w !== '' && e.n === '' && e.d === '');
    if (e.ui === 'fracflex') {
      if (e.mode === 'one') return (e.val || '').trim() !== '';
      if (e.mode === 'frac') return e.n !== '' && e.d !== '';
      return (e.n !== '' && e.d !== '') || (e.w !== '' && e.n === '' && e.d === ''); // 대분수: 자연수 자리는 비워도, 자연수만 써도 통과
    }
    if (e.ui === 'fracs') return e.items.every(function (it) { return it.n !== '' && it.d !== ''; });
    if (e.ui === 'mulfrac') { if (e.stage === 'w') return !!e.w; if (e.stage === 'x') return !!e.x; return e.stage === 'frac' && !!e.w && e.n !== '' && e.d !== ''; }
    if (e.ui === 'vdiv') return !!e.q.join('') && (!e.rem || !!e.r.join(''));
    if (e.ui === 'vgrid') return !!e.cells.join('');
    return (e.val || '').trim() !== '';
  }
  function entryCheck(p, e) {
    var ans = (p && p.ans) || {};
    if (e.ui === 'vdiv') {
      var q = vstrOf(e.q, e.qDots), r = vstrOf(e.r, e.rDots);
      if (!q) return false;
      if (e.rem) return !!r && numDigitsMatch(q, ans.q) && numDigitsMatch(r, ans.r);
      return numDigitsMatch(q, ans.f);
    }
    if (e.ui === 'vgrid') {
      var cells = e.cells.join('');
      if (!cells) return false;
      return numDigitsMatch(cells, ans.f);
    }
    if (e.ui === 'mulfrac') {
      if (e.stage !== 'frac' || !e.w || !e.n || !e.d) return false;
      return MD.checkAnswer(ans, e.w + ' × ' + e.n + '/' + e.d);
    }
    return MD.checkAnswer(ans, entryRaw(p, e));
  }
  function clearEntry(e) {
    if (e.ui === 'boxes') { e.vals = e.vals.map(function () { return ''; }); e.sel = 0; }
    else if (e.ui === 'frac' || e.ui === 'mixed') { e.w = ''; e.n = ''; e.d = ''; e.sel = e.ui === 'mixed' ? 'w' : 'd'; }
    else if (e.ui === 'fracflex') { e.val = ''; e.w = ''; e.n = ''; e.d = ''; if (e.mode === 'mixed') e.sel = 'w'; else e.sel = 'd'; }
    else if (e.ui === 'fracs') { e.items.forEach(function (it) { it.n = ''; it.d = ''; }); e.sel = 0; e.part = 'n'; }
    else if (e.ui === 'mulfrac') { e.stage = 'w'; e.w = ''; e.x = ''; e.n = ''; e.d = ''; e.sel = 'w'; }
    else if (e.ui === 'vgrid') { e.cells = ['', '', '', '', '']; e.sel = e.dir > 0 ? 0 : 4; }
    else if (e.ui === 'vdiv') {
      var ql0 = (e.q && e.q.length) ? e.q.length : 5;
      e.q = []; e.qDots = []; for (var qi0 = 0; qi0 < ql0; qi0++) { e.q.push(''); e.qDots.push(false); }
      e.r = ['', '', '']; e.rDots = [false, false, false]; e.part = 'q';
      var pcl = (kid.problems && kid.problems[kid.cur]) || null;
      e.sel = pcl ? vdivStartSel(pcl) : 0;
    }
    else e.val = '';
  }
  function backEntry(e) {
    if (e.ui === 'boxes') {
      var v = e.vals[e.sel] || '';
      if (v) { e.vals[e.sel] = v.slice(0, -1); return; }
      for (var j = e.sel - 1; j >= 0; j--) if (e.vals[j]) { e.vals[j] = e.vals[j].slice(0, -1); e.sel = j; return; }
      return;
    }
    if (e.ui === 'frac' || e.ui === 'mixed' || (e.ui === 'fracflex' && e.mode !== 'one')) {
      var cur = e[e.sel] || '';
      if (cur) { e[e.sel] = cur.slice(0, -1); return; }
      var order = fracFieldOrder(e).slice().reverse();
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
    if (e.ui === 'mulfrac') {
      if (e.stage === 'w') { e.w = (e.w || '').slice(0, -1); return; }
      if (e.stage === 'x') { e.x = (e.x || '').slice(0, -1); return; }
      var mc = e[e.sel] || '';
      if (mc) { e[e.sel] = mc.slice(0, -1); return; }
      if (e.sel === 'n') { var dc = e.d || ''; if (dc) { e.d = dc.slice(0, -1); e.sel = 'd'; return; } }
      if (e.sel === 'w') { if (e.w) e.w = e.w.slice(0, -1); return; }
      // 분모가 비면 자연수 칸으로 돌아간다
      e.stage = 'w'; e.sel = 'w';
      return;
    }
    if (e.ui === 'vgrid') {
      if (e.cells[e.sel]) { e.cells[e.sel] = ''; return; }
      // v3.10: 입력 방향의 반대쪽에서 마지막으로 쓴 칸을 찾는다(오른쪽→왼쪽 입력이면 오른쪽으로).
      //        그래야 '13.6'처럼 다 쓰고 커서가 빈 앞칸에 있을 때도 소수점부터 차례로 지워진다.
      var stp = e.dir > 0 ? -1 : 1;
      for (var q2 = e.sel + stp; q2 >= 0 && q2 < 5; q2 += stp) { if (e.cells[q2]) { e.cells[q2] = ''; e.sel = q2; return; } }
      return;
    }
    if (e.ui === 'vdiv') {
      var arr = e.part === 'q' ? e.q : e.r;
      var dots = e.part === 'q' ? e.qDots : e.rDots;
      if (arr[e.sel]) { arr[e.sel] = ''; if (dots) dots[e.sel] = false; return; }
      for (var s = e.sel - 1; s >= 0; s--) {
        if (dots && dots[s]) { dots[s] = false; e.sel = s; return; } // 하나 지우기: 소수점을 먼저 지운다(숫자는 남김)
        if (arr[s]) { arr[s] = ''; e.sel = s; return; }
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
    } else if (e.ui === 'frac' || e.ui === 'mixed' || (e.ui === 'fracflex' && e.mode !== 'one')) {
      $$('#kFrac [data-fk]').forEach(function (b) {
        var k = b.getAttribute('data-fk'); var v = e[k] || '';
        b.textContent = v; b.classList.toggle('sel', k === e.sel); b.classList.toggle('empty', !v);
      });
    } else if (e.ui === 'fracflex') {
      var bf = document.getElementById('kBlank');
      if (bf) { bf.textContent = e.val || ''; bf.classList.toggle('empty', !e.val); }
    } else if (e.ui === 'fracs') {
      $$('#kProb [data-fi][data-fp]').forEach(function (b) {
        var i = +b.getAttribute('data-fi'), fp = b.getAttribute('data-fp');
        var v = e.items[i][fp] || '';
        b.textContent = v; b.classList.toggle('sel', e.sel === i && e.part === fp); b.classList.toggle('empty', !v);
      });
    } else if (e.ui === 'mulfrac') {
      if (e.stage === 'w') {
        var mfB = document.getElementById('kBlank');
        if (!mfB) { renderKidSolve(); return; } // □ → □ × □/□ 로 막 바뀐 경우: 화면 다시 그리기
        mfB.textContent = e.w || ''; mfB.classList.toggle('empty', !e.w);
      } else if (e.stage === 'x') {
        var mfX = document.getElementById('kBlank2');
        if (!mfX) { renderKidSolve(); return; }
        mfX.textContent = e.x || ''; mfX.classList.toggle('empty', !e.x);
      } else {
        if (!document.getElementById('kMulFrac')) { renderKidSolve(); return; }
        $$('#kMulFrac [data-mf]').forEach(function (b) {
          var k = b.getAttribute('data-mf'); var v = e[k] || '';
          b.textContent = v; b.classList.toggle('sel', k === e.sel); b.classList.toggle('empty', !v);
        });
      }
    } else if (e.ui === 'vgrid') {
      var g = document.getElementById('vGrid');
      if (g) $$('[data-vcell]', g).forEach(function (b, idx) {
        var v = e.cells[idx] || '';
        b.textContent = v; b.classList.toggle('sel', idx === e.sel); b.classList.toggle('filled', !!v);
        b.classList.toggle('dotcell', v === '.'); // v3.10: 소수점을 누른 칸만 가로 폭을 좁힌다(지우면 복원)
      });
      updateVLine();
    } else if (e.ui === 'vdiv') {
      $$('#kProb [data-vp]').forEach(function (b) {
        var vp = b.getAttribute('data-vp'), vi = +b.getAttribute('data-vi');
        var arr = vp === 'q' ? e.q : e.r;
        var dts = vp === 'q' ? e.qDots : e.rDots;
        b.textContent = arr[vi] || ''; b.classList.toggle('sel', e.part === vp && e.sel === vi); b.classList.toggle('filled', !!arr[vi]);
        var wrp = b.parentNode;
        if (wrp && wrp.classList && wrp.classList.contains('vqcell')) wrp.classList.toggle('hasdot', !!(dts && dts[vi]));
      });
      updateVDivLayout(kid.problems[kid.cur], e);
    } else {
      var b0 = document.getElementById('kBlank');
      if (b0) { var val = e.val || ''; b0.textContent = val; b0.classList.toggle('empty', !val); }
    }
  }
  function shakeEl(el) { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

  // v3.6: 숫자판 정리 — 불필요한 '/' · 빈칸(␣) 기호 버튼을 없앴다.
  // v3.7: 소수점(.)은 소수 입력이 필요한 차시(유형) — 세로 소수셈(vgrid·vdiv)·소수 빈칸(boxes)에도 — 에서 상단 줄을 2분할해 둔다.
  function stepNeedsDot(st, p) {
    var probs = (kid.problems && kid.problems.length) ? kid.problems : (p ? [p] : []);
    for (var i = 0; i < probs.length; i++) {
      var pp = probs[i]; if (!pp) continue;
      var ans = pp.ans || {}, u = uiOf(pp);
      if (isPctP(pp)) return true; // v3.8: % 입력 차시는 . 소수점·% 버튼 줄을 둔다
      if (u === 'text') { if (MD.extraKeys(ans).indexOf('.') >= 0) return true; }
      else if (u === 'boxes' || u === 'vgrid' || u === 'vdiv') {
        if (String(ans.html == null ? '' : ans.html).indexOf('.') >= 0) return true;
        if (u !== 'boxes' && /class="vc dot"|<span class="vc">\.<\/span>/.test(String(pp.html || ''))) return true;
      }
    }
    return false;
  }
  function stepNeedsPct(st, p) {
    var probs = (kid.problems && kid.problems.length) ? kid.problems : (p ? [p] : []);
    for (var i = 0; i < probs.length; i++) if (isPctP(probs[i])) return true;
    return false;
  }
  function extraKeysFor(p, st) {
    if (uiOf(p) !== 'text') return [];
    if (isPctP(p)) return [];
    return MD.extraKeys((p && p.ans) || {}).filter(function (k) { return k !== '.' && k !== ' '; });
  }
  // v3.8: 숫자패드 반환 { html, even } — 추가 버튼(분수·대분수·. 소수점·%·×·⋯ 등)이 있는 패드는
  // kpad-grid(모든 행 1fr)로 묶어 모든 버튼의 세로 높이를 똑같이 맞춘다.
  function padHTMLFor(st, p, e) {
    var ans = (p && p.ans) || {};
    if (e.ui === 'sym') {
      var symHtml = '<div class="kpadhint">알맞은 기호를 고르세요</div><div class="kpad-grid" style="--kr:3">' +
        '<div class="kclears"><button type="button" data-key="clear">지우기</button></div>' +
        '<div class="kkeys ksym">' +
        '<button type="button" data-key="<">＜</button><button type="button" data-key=">">＞</button><button type="button" data-key="=">＝</button>' +
        '<button type="button" class="ok symok" data-key="ok">확인 ↵</button></div></div>';
      return { html: symHtml, even: 3 };
    }
    var keysBase = function (withClear) {
      var k = withClear ? '<button type="button" class="clearall" data-key="clear">전체 지우기</button>' : '';
      [1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(function (n) { k += '<button type="button" data-key="' + n + '">' + n + '</button>'; });
      k += '<button type="button" data-key="0">0</button><button type="button" class="delkey" data-key="back">⌫ 하나 지우기</button><button type="button" class="ok" data-key="ok">확인 ↵</button>';
      return k;
    };
    if (e.ui === 'fracflex') {
      // v3.7: 분수 연산 — 처음엔 네모 1칸, 상단 '분수 / 대분수' 버튼으로 칸 형태를 아이가 직접 바꾼다
      var fx = '<div class="kextra kfxtog" id="kFxTog">' +
        '<button type="button" data-fx="frac"' + (e.mode === 'frac' ? ' class="on"' : '') + '>분수 <small>□/□</small></button>' +
        '<button type="button" data-fx="mixed"' + (e.mode === 'mixed' ? ' class="on"' : '') + '>대분수 <small>□ □/□</small></button></div>';
      return { html: '<div class="kpad-grid" style="--kr:6">' + fx + '<div class="kkeys k5">' + keysBase(true) + '</div></div>', even: 1 };
    }
    if (e.ui === 'mulfrac') {
      // v3.8: 나눗셈을 곱셈으로 — × 기호 버튼과 분수 □/□ 버튼을 함께 제공
      var mfEx = '<div class="kextra kmfex" id="kExtra">' +
        '<button type="button" data-x="mf:mul" class="mfkey">×</button>' +
        '<button type="button" data-x="mf:frac" class="mfkey">분수 <small>□/□</small></button></div>';
      return { html: '<div class="kpad-grid" style="--kr:6">' + mfEx + '<div class="kkeys k5">' + keysBase(true) + '</div></div>', even: 1 };
    }
    var pct = (e.ui === 'text' && stepNeedsPct(st, p));
    var dot = (e.ui === 'text' || e.ui === 'boxes' || e.ui === 'vgrid' || e.ui === 'vdiv') && (stepNeedsDot(st, p) || pct);
    var extraHTML = '';
    var extraBtns = false;
    if (e.ui === 'unit') {
      extraHTML = e.units.map(function (u) { return '<button type="button" data-x="u:' + esc(u) + '">' + esc(u) + '</button>'; }).join('');
      extraBtns = true;
    } else if (e.ui === 'text') {
      var extra = extraKeysFor(p, st);
      if (extra.length) {
        extraHTML = extra.map(function (k) {
          if (k === '⋯') return '<button type="button" class="remkey" data-x="⋯">⋯ <small>(나머지)</small></button>';
          return '<button type="button" data-x="' + esc(k) + '">' + esc(k) + '</button>';
        }).join('');
        extraBtns = true;
      }
    }
    var msgs = { boxes: '빈칸을 눌러 차례로 숫자를 쓰세요', frac: '분모·분자 칸에 숫자만', mixed: '자연수·분모·분자 칸에 숫자만', fracs: '각 분수의 위·아래 칸에 숫자만', vgrid: '칸을 눌러 자리를 고르고 숫자 입력', vdiv: '몫 칸(과 ⋯ 나머지 칸)에 숫자 입력' };
    var msg = (e.ui !== 'text' && e.ui !== 'unit') ? (msgs[e.ui] || '') : '';
    var even = extraBtns || dot || pct;
    var extraRow = extraHTML ? '<div class="kextra" id="kExtra">' + extraHTML + '</div>' : '';
    var dotRow = '';
    if (dot) {
      var pctBtn = pct ? '<button type="button" class="pctkey" data-key="%">% <small>퍼센트</small></button>' : '';
      dotRow = '<div class="kclears kdot" id="kDotClear">' + (dot ? '<button type="button" class="dotkey" data-key=".">. <small>소수점</small></button>' : '') + pctBtn + '<button type="button" class="clearall" data-key="clear">전체 지우기</button></div>';
    }
    if (even) {
      var rows = 0, gridHTML = '';
      if (extraRow) { gridHTML += extraRow; rows += 1; }
      if (dotRow) { gridHTML += dotRow; rows += 1; }
      if (dot) { gridHTML += '<div class="kkeys k4">' + keysBase(false) + '</div>'; rows += 4; }
      else { gridHTML += '<div class="kkeys k5">' + keysBase(true) + '</div>'; rows += 5; }
      return { html: (msg ? '<div class="kpadhint">' + msg + '</div>' : '') + '<div class="kpad-grid" style="--kr:' + rows + '">' + gridHTML + '</div>', even: rows };
    }
    var plain = '<div class="kextra" id="kExtra">' + (extraHTML || '<span class="ph">' + (msg || '숫자만 입력하세요') + '</span>') + '</div>';
    plain += '<div class="kkeys k5">' + keysBase(true) + '</div>';
    return { html: plain, even: 0 };
  }

  // ---------- 아이별 선택 UI (v3.13) ----------
  function avHTML(k) { return '<i class="av' + (k.tone === 'orange' ? ' orange' : '') + '">' + kidNumOf(k.id) + '</i>'; }
  function kidChipHTML() {
    var k = activeKid(); if (!k) return '';
    return '<button type="button" class="kidchip' + (k.tone === 'orange' ? ' tone-orange' : '') + '" id="btnKidChip" title="아이 바꾸기">' +
      avHTML(k) + '<span>' + esc(k.name) + '</span><b>바꾸기 ▾</b></button>';
  }
  // 패드 아이 모드 — 시작(대기)·기록/달력용 아이 선택 카드 바
  function kidBarHTML(mode) {
    var k = activeKid(), n = S.children.length;
    var cards = S.children.map(function (kid) {
      var on = kid.id === k.id;
      return '<button type="button" class="kidcard' + (on ? ' on' : '') + '" data-kid-select="' + esc(kid.id) + '" aria-pressed="' + on + '" title="' + (on ? '이름 바꾸기' : '이 아이로 바꾸기') + '">' +
        avHTML(kid) +
        '<span class="kc-txt"><b>' + esc(kid.name) + '</b><small>' + esc(kidSummaryText(kid.id)) + '</small></span>' +
        '<span class="kc-mark">' + (on ? '✓' : '›') + '</span></button>';
    }).join('');
    var add = '<button type="button" class="kidcard add" data-kid-add="1"><i class="av add">＋</i><span class="kc-txt"><b>+ 아이 추가</b><small>새 기록 만들기</small></span></button>';
    var title = mode === 'cal' ? '아이별 기록' : '아이 선택';
    var sub = mode === 'cal' ? '고른 아이의 연산 달력과 통계만 보여요 · 아이마다 따로 저장' : '아이마다 최고 기록 · 목표 시간 · 1차 통과 횟수 · 달력이 따로 저장돼요';
    return '<div class="kidbar" data-tone="' + k.tone + '"><div class="kb-head"><span class="kb-title">' + title + '</span><span class="kb-sub">' + sub + '</span></div>' +
      '<div class="kb-row" style="grid-template-columns:repeat(' + n + ',minmax(0,1fr)) minmax(150px,.62fr)">' + cards + add + '</div></div>';
  }
  function bindKidBar(root) {
    $$('[data-kid-select]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-kid-select');
        if (id === S.activeKidId) {
          openRenameKid(id, function () { closeModal(); if (kid.calOpen) renderKidCalendar(); else renderKidReady(); });
          return;
        }
        var wasCal = !!kid.calOpen;
        if (switchKid(id)) {
          if (S.mode === 'kid') {
            if (wasCal) { kid.calOpen = true; renderKidCalendar(); } else render();
          }
        }
      });
    });
    $$('[data-kid-add]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var nk = addKid();
        showToast(nk.name + '를 추가했어요 · 이름을 바꾸려면 고른 카드를 한 번 더 눌러요');
        if (S.mode === 'kid') { if (kid.calOpen) renderKidCalendar(); else render(); }
      });
    });
  }
  // 폰 달력·기록 팝업 안의 아이 선택 칩
  function kidChipsHTML() {
    var k = activeKid(), now = new Date(), n = S.children.length;
    var chips = S.children.map(function (kid) {
      var on = kid.id === k.id;
      return '<button type="button" class="kchip' + (on ? ' on' : '') + '" data-kid-select="' + esc(kid.id) + '" aria-pressed="' + on + '" title="' + (on ? '이름 바꾸기' : '이 아이로 바꾸기') + '">' +
        avHTML(kid) + '<span><b>' + esc(kid.name) + '</b><small>이번 달 ' + kidMonthDays(kid.id, now.getFullYear(), now.getMonth()) + '일</small></span></button>';
    }).join('');
    var add = '<button type="button" class="kchip add" data-kid-add="1"><i class="av add">＋</i><span><b>추가</b><small>새 아이</small></span></button>';
    return '<div class="kchips" data-tone="' + k.tone + '" style="grid-template-columns:repeat(' + n + ',minmax(0,1fr)) auto">' + chips + add + '</div>';
  }
  function bindKidChips(root, onChange) {
    if (!root) return;
    $$('.kchips [data-kid-select]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-kid-select');
        if (id === S.activeKidId) { openRenameKid(id, onChange); return; }
        if (switchKid(id)) {
          if (S.mode === 'parent') renderParent();
          if (onChange) onChange();
        }
      });
    });
    $$('.kchips [data-kid-add]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var nk = addKid();
        if (S.mode === 'parent') renderParent();
        if (onChange) onChange();
        showToast(nk.name + '를 추가했어요');
      });
    });
  }
  var renameCb = null;
  function openRenameKid(id, onDone) {
    var k = kidById(id); if (!k) return;
    renameCb = onDone || null;
    openModal(
      '<div class="sm-grab"></div>' +
      '<div class="sm-head"><h3>✏️ 아이 이름 바꾸기</h3><button type="button" class="sm-close" id="rkClose" aria-label="닫기">✕</button></div>' +
      '<div class="sm-body"><div class="sm-sec"><div class="lbl"><span>아이 이름</span><em>이름을 바꿔도 기록은 그대로 이어져요</em></div>' +
      '<input type="text" class="rk-input" id="rkName" maxlength="12" value="' + esc(k.name) + '" placeholder="아이 이름" autocomplete="off" spellcheck="false">' +
      '<div class="rk-hint">지금 고른 아이: ' + esc(k.name) + ' · 최대 12글자 · 이름을 바꿔도 아이 id가 같아 기록·동기화가 그대로 이어져요</div></div></div>' +
      '<div class="sm-foot"><span class="note">기록은 아이마다 따로 저장돼요</span><button type="button" class="btn" id="rkCancel">취소</button><button type="button" class="btn primary" id="rkSave">저장</button></div>'
    );
    var mEl = $('#modalRoot .modal'); if (mEl) mEl.classList.add('sheet-modal');
    var back = $('#modalRoot .modal-back'); if (back) back.classList.add('sheetback');
    if (window.innerWidth >= 900) { if (mEl) mEl.classList.add('center'); if (back) back.classList.add('center'); }
    var inp = $('#rkName'); try { inp.focus(); inp.select(); } catch (e) { }
    function finish(save) {
      if (save && inp) {
        var raw = inp.value, nm = String(raw == null ? '' : raw).trim();
        if (!nm) { showToast('이름을 입력해 주세요'); return; }
        if (nm !== k.name && renameKid(id, nm)) showToast('이름을 바꿨어요');
      }
      var cb = renameCb; renameCb = null;
      if (cb) cb(); else closeModal();
    }
    $('#rkClose').addEventListener('click', function () { finish(false); });
    $('#rkCancel').addEventListener('click', function () { finish(false); });
    $('#rkSave').addEventListener('click', function () { finish(true); });
    if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); finish(true); } });
  }
  function onKidChipClick() {
    if (S.children.length < 2) { showToast('아직 아이가 한 명이에요 · ＋ 아이 추가로 새 아이를 만들어요'); return; }
    var idx = 0; for (var i = 0; i < S.children.length; i++) if (S.children[i].id === S.activeKidId) idx = i;
    var next = S.children[(idx + 1) % S.children.length];
    var wasCal = !!kid.calOpen;
    if (switchKid(next.id)) {
      showToast(next.name + '로 바꿨어요');
      if (wasCal) { kid.calOpen = true; renderKidCalendar(); } else render();
    }
  }

  // ---------- 아이 모드 문제 화면 ----------
  function kidHeaderHTML(resMs, variant) {
    var st = stepByCi(S.ci), best = S.records[stageKey()], k = activeKid();
    var res = S.daily.results, att = S.daily.attempt;
    var isCal = variant === 'cal';
    var stage = '';
    if (isCal) {
      stage = '<span class="st cur">📅 기록·달력</span>';
    } else {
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
    }
    var tval = kid.phase === 'solve' ? fmtTime(elapsedNow()) : (kid.phase === 'ready' ? fmtTime(0) : fmtTime(resMs || 0));
    var stInfo = st.grade + '학년 ' + (st.sem === 3 ? '보충' : st.sem + '학기') + ' · ' + esc(st.chLabel) + ' · ' + st.no + ') ' + esc(st.title);
    var right = isCal
      ? '<button type="button" class="kparent" id="btnKidBack">← 풀기</button><button class="kparent" id="btnKidParent">⚙️ 설정</button>'
      : '<div class="timerbox"><span class="tl">⏱ 걸린 시간</span><span class="tv" id="kTimerVal">' + tval + '</span></div>' +
        (kid.phase === 'solve' ? '<button type="button" class="kpause' + (kid.paused ? ' on' : '') + '" id="btnPause">' + (kid.paused ? '▶ 계속' : '⏸ 멈춤') + '</button>' : '') +
        '<div class="bestbox"><span class="bl">🏆 ' + esc(k.name) + ' 최고 기록</span><span class="bv" id="kBestVal">' + (best ? fmtBest(best.ms) : '아직 없음') + '</span><span class="bs">' + st.grade + '학년 ' + st.no + ') ' + esc(st.title) + '</span></div>' +
        '<button class="kparent" id="btnKidParent">⚙️ 설정</button>';
    return '<header class="khead">' +
      '<div class="kbrand"><img class="logo" src="assets/icon-180.png" alt=""><div><strong>일일 연산 챌린지</strong>' +
      '<button type="button" class="kstagesel" id="btnKidPick"><span class="kstxt">' + stInfo + '</span><b class="kschg">단계 바꾸기 ▾</b></button></div></div>' +
      kidChipHTML() +
      '<div class="kstage">' + stage + '</div>' +
      '<div class="ktimer">' + right + '</div></header>';
  }
  function bindKidHeader() {
    var kb = $('#btnKidParent'); if (kb) kb.addEventListener('click', enterParentMode);
    var kp = $('#btnKidPick'); if (kp) kp.addEventListener('click', openPickerSheet);
    var kc = $('#btnKidChip'); if (kc) kc.addEventListener('click', onKidChipClick);
    var kback = $('#btnKidBack'); if (kback) kback.addEventListener('click', function () {
      kid.calOpen = false;
      if (kid.phase === 'result' && (kid.res || (S.daily && S.daily.results.length))) renderKidResult(); else renderKidReady();
    });
    var bp = $('#btnPause'); if (bp) bp.addEventListener('click', function () { setPaused(!kid.paused); });
    var brs = $('#btnPauseResume'); if (brs) brs.addEventListener('click', function () { setPaused(false); });
  }
  function stageKey() { return passKeyCi(S.ci); }
  function goalChipsHTML() {
    var opts = [[0, '목표 없음'], [30, '30초'], [60, '1분'], [90, '1분 30초'], [120, '2분'], [180, '3분'], [300, '5분']];
    var cur = Number(S.goalSec) || 0;
    return opts.map(function (o) { return '<button type="button" class="goalchip' + (o[0] === cur ? ' on' : '') + '" data-goal="' + o[0] + '">' + o[1] + '</button>'; }).join('');
  }
  function renderKidReady() {
    var k = activeKid(), kidId = k.id;
    var st = stepByCi(S.ci), att = S.daily.attempt;
    var gridNote = isGrid(st) ? '100칸 표가 나오고' : '1번 문제가 나오고';
    var gs = Number(S.goalSec) || 0;
    var pcN = passCountCi(S.ci);
    var best = S.records[stageKey()];
    var kd = kidDataOf(kidId);
    var goalHits = Number(kd.goalHits) || 0;
    var prog = kidProgressOf(kidId);
    var semSum = kidSemPassSum(kidId, st.grade, st.sem);
    var gsLabel = goalLabelOf(gs);
    var status = gs > 0 ? (esc(k.name) + '의 목표 ' + gsLabel + ' 안에 만점에 도전해요! 달성해도 통과 횟수는 그대로예요.') : (esc(k.name) + '은 목표 시간 없이 자유롭게 시작해요');
    $('#screenKid').innerHTML = kidHeaderHTML(0) +
      '<div class="kready"><div class="readywrap">' + kidBarHTML('kid') +
      '<div class="readycard">' +
      '<div class="rc-top"><span class="ready-badge">🎒 ' + esc(k.name) + ' · 오늘의 연산 · ' + att + '차 도전' + (att === 3 ? ' (마지막)' : '') + '</span>' +
      '<span class="ready-pass">🏆 이 차시 1차 통과 ' + pcN + '회</span></div>' +
      '<div class="rc-reclabel"><b>📋 ' + esc(k.name) + '의 기록</b><span>아이를 바꾸면 이 아이의 기록만 보여요</span></div>' +
      '<div class="rc-record">' +
      '<div class="rec-cell"><span class="rl">🏆 1차 통과</span><b>' + pcN + '회</b><em>이 차시 · 이번 학기 합 ' + semSum + '회</em></div>' +
      '<div class="rec-cell"><span class="rl">⏱ 최고 기록</span><b>' + (best ? fmtBestKo(best.ms) : '—') + '</b><em>' + (best ? '이 단계 최고 기록 ✨' : '아직 기록이 없어요') + '</em></div>' +
      '<div class="rec-cell"><span class="rl">🎯 목표 시간</span><b>' + gsLabel + '</b><em>목표 안에 만점 ' + goalHits + '회</em></div>' +
      '<div class="rec-cell"><span class="rl">📈 진도</span><b>' + prog.done + ' / ' + prog.total + '차시</b><div class="pbar"><i style="width:' + prog.pct + '%"></i></div><em>' + prog.label + ' · ' + prog.pct + '%</em></div>' +
      '</div>' +
      '<div class="ready-grade">' + st.grade + '학년 ' + (st.sem === 3 ? '보충학습' : st.sem + '학기') + ' · ' + esc(st.chLabel) + '</div>' +
      '<div class="ready-title">' + st.no + ') ' + esc(st.title) + '</div>' +
      '<div class="ready-inst">' + esc(st.ins) + '</div>' +
      '<div class="goalbox"><div class="gl">🎯 목표 시간을 정하고 도전해 볼까요? <span style="font-weight:700;color:var(--ink3)">(정하지 않아도 돼요)</span></div>' +
      '<div class="goalchips" id="goalChips">' + goalChipsHTML() + '</div>' +
      '<div class="goalstatus" id="goalStatus">' + status + '</div></div>' +
      '<div class="ready-note">▶ 시작하기를 누르면 ' + gridNote + ' 그때부터 <b>걸린 시간</b>이 재져요. 아이별 기록은 따로 저장돼요.</div>' +
      '<div class="ready-btns"><button type="button" class="pickbtn" id="btnReadyPick">단계 바꾸기 ▾</button><button type="button" class="startbtn" id="btnStart">▶ 시작하기</button><button type="button" class="pickbtn ghost" id="btnKidCal">📅 기록·달력 보기</button></div>' +
      '</div></div></div>';
    bindKidHeader();
    bindKidBar($('#screenKid'));
    $('#btnStart').addEventListener('click', function () { startAttempt(); });
    var rp = $('#btnReadyPick'); if (rp) rp.addEventListener('click', openPickerSheet);
    var bcal = $('#btnKidCal'); if (bcal) bcal.addEventListener('click', function () { kid.calOpen = true; resetCalView(); renderKidCalendar(); });
    $$('#goalChips [data-goal]').forEach(function (b) {
      b.addEventListener('click', function () {
        S.goalSec = Number(b.getAttribute('data-goal')) || 0;
        kidDataOf(kidId).goalAt = Date.now();
        save(); syncTouch(); renderKidReady();
      });
    });
  }
  // ---------- 패드 아이 모드 — 기록·달력 화면 (02, 스크롤 0) ----------
  function calBigHTML() {
    var c = calMonthParts();
    var total = c.counts[0] + c.counts[1] + c.counts[2];
    return '<div class="cal-head"><h4><b>' + c.y + '년 ' + (c.mo + 1) + '월</b> 연산 달력<span class="mtotal">이번 달 ' + total + '일 연산</span></h4>' +
      '<div class="cal-nav"><button type="button" class="calnav" data-calnav="prev" aria-label="이전 달" title="이전 달">‹</button><button type="button" class="calnav" data-calnav="next" aria-label="다음 달" title="다음 달">›</button></div></div>' +
      '<div class="cal-week">' + calWeekHTML() + '</div>' +
      '<div class="cal-grid">' + c.cells + '</div>' +
      calLegendHTML(c.counts) +
      '<div class="cal-note">날짜를 누르면 그날 기록을 확인·수정할 수 있어요 · 기록이 있는 날은 차수(1차·2차·3차)가 함께 보여요</div>';
  }
  function kidPassListHTML(kidId) {
    var st = stepByCi(S.ci), list = [];
    FLAT.forEach(function (f) {
      if (f.grade === st.grade && f.sem === st.sem) {
        var n = kidPassCountOf(kidId, f.ci);
        if (n > 0 || f.ci === S.ci) list.push({ f: f, n: n });
      }
    });
    list.sort(function (a, b) {
      if (a.f.ci === S.ci) return -1; if (b.f.ci === S.ci) return 1;
      return (b.n > 0 ? 1 : 0) - (a.n > 0 ? 1 : 0) || b.f.ci - a.f.ci;
    });
    list = list.slice(0, 5);
    if (!list.length) return '<div class="prow"><span class="ptt" style="color:var(--ink3)">아직 1차 통과 기록이 없어요</span></div>';
    return list.map(function (it) {
      var f = it.f, cur = f.ci === S.ci;
      return '<div class="prow' + (cur ? ' on' : '') + '"><span class="pno">' + f.no + '</span><span class="ptt">' + esc(f.title) + '</span>' +
        (it.n > 0 ? '<span class="ppill">🏆 ' + it.n + '회</span>' : '') + (cur ? '<span class="pcur">지금</span>' : '') + '</div>';
    }).join('');
  }
  function renderKidCalendar() {
    var k = activeKid(), kidId = k.id;
    var st = stepByCi(S.ci);
    var pcN = passCountCi(S.ci), best = S.records[stageKey()];
    var kd = kidDataOf(kidId), goalHits = Number(kd.goalHits) || 0, gs = Number(S.goalSec) || 0;
    var prog = kidProgressOf(kidId), semSum = kidSemPassSum(kidId, st.grade, st.sem);
    var rows = kidPassListHTML(kidId);
    $('#screenKid').innerHTML = kidHeaderHTML(0, 'cal') +
      '<div class="calscreen">' + kidBarHTML('cal') +
        '<div class="calcols">' +
          '<div class="calbig">' + calBigHTML() + '</div>' +
          '<div class="calright">' +
            '<div class="statcard"><div class="sc-head"><h4>📋 ' + esc(k.name) + '의 기록</h4><span class="sc-tag">아이별 저장</span></div>' +
              '<div class="stattiles">' +
                '<div class="sttile"><span class="stl">🏆 1차 통과</span><b>' + pcN + '회</b><em>이 차시 · 이번 학기 합 ' + semSum + '회</em></div>' +
                '<div class="sttile"><span class="stl">⏱ 최고 기록</span><b>' + (best ? fmtBestKo(best.ms) : '—') + '</b><em>' + (best ? '이 단계 최고 기록 ✨' : '아직 기록이 없어요') + '</em></div>' +
                '<div class="sttile"><span class="stl">🎯 목표 시간</span><b>' + goalLabelOf(gs) + '</b><em>목표 안에 만점 ' + goalHits + '회</em></div>' +
                '<div class="sttile"><span class="stl">📈 진도</span><b>' + prog.done + ' / ' + prog.total + '차시</b><div class="pbar"><i style="width:' + prog.pct + '%"></i></div><em>' + prog.label + ' · ' + prog.pct + '%</em></div>' +
              '</div></div>' +
            '<div class="statcard"><div class="sc-head"><h4>🏆 차시별 1차 통과</h4><span class="sc-note">첫 시도에 10문제 만점</span></div><div class="plist">' + rows + '</div></div>' +
            '<div class="syncnote"><span class="ic">☁️</span><span>' + esc(k.name) + '의 기록은 폰 달력과 구글 동기화로 이어져요 · 패드·폰에서 같은 아이를 고르면 기록이 하나로 합쳐져요</span></div>' +
          '</div>' +
        '</div></div>';
    bindKidHeader();
    bindKidBar($('#screenKid'));
    bindCalendar($('#screenKid'), renderKidCalendar);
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
    // v3.8: 펜 모드 — 부분 지우개(지우기)와 전체 지우기 두 버튼으로 분리
    return '<div class="kactions"><button class="kbtn' + (kid.pen ? ' on' : '') + '" id="btnPen">✏️ 펜 메모' + (kid.pen ? ' 켜짐' : '') + '</button>' +
      '<button class="kbtn' + (kid.penErase ? ' on' : '') + '" id="btnPenErase"' + (kid.pen ? '' : ' hidden') + '>🧽 지우기' + (kid.penErase ? ' 켜짐' : '') + '</button>' +
      '<button class="kbtn" id="btnPenClear"' + (kid.pen ? '' : ' hidden') + '>🧹 전체 지우기</button>' +
      '<span class="sp"></span><button class="kbtn" id="btnRestart">↻ 이번 도전 처음부터</button></div>';
  }
  // v3.8: 펜이 필요한 문제(손으로 풀어야 하는 2학년~ 사칙연산·세로셈·분수/소수 계산·혼합계산·공약수/공배수·비와 비율 등)는
  // 문제를 위쪽에 두어 아래에 펜 풀이 공간을 넓게 남긴다. 펜이 전혀 필요 없는 유형(가르기·모으기, 시계, < > =, 10×10칸, 구구단, 1학년 한 자릿수 암산)은 가운데 유지.
  function needsPenTop(st, p, e) {
    if (!p) return false;
    if (e && e.ui === 'sym') return false;
    var gen = st.gen;
    if (gen === 'split' || gen === 'splitAll' || gen === 'compare' || gen === 'gugudan' || gen === 'guguBox' || gen === 'clock' || gen === 'grid100') return false;
    if (p.ans && p.ans.k === 'sym') return false;
    if (st.grade === 1) { // 1학년 한 자릿수 암산(받아올림 있는 몇+몇, 세로셈 포함)은 가운데 유지
      if (gen === 'three' || gen === 'ten' || gen === 'boxVal') return false;
      if (gen === 'addsub') {
        var sp = st.p || {};
        var aMax = (sp.a && sp.a[1]) || 9, bMax = (sp.b && sp.b[1]) || 9;
        if (aMax <= 9 && bMax <= 9) return false;
      }
    }
    return true;
  }
  // v3.8: 문제 영역 가로 넘침 방지 — 내용 폭을 재서 문제 영역보다 넓으면 글자/칸 크기를 자동으로 줄인다
  // v3.9: 두 가지를 고쳤다 — ① 글자 폭이 아니라 실제 내용(자식 요소들의 합집합) 폭을 잰다(전체 폭 flex 래퍼 .qline 때문에
  //       늘 2px 넘침으로 오인해 12번 축소되던 문제 해결 → 3-2-2-13·5-1-2 글씨가 제 크기로 보인다)
  //       ② 가로 뿐 아니라 세로 넘침도 함께 줄여 어떤 차시·시드에서도 문제가 영역을 벗어나지 않는다.
  function fitProbWidth() {
    var wrap = document.getElementById('kProbWrap'), prob = document.getElementById('kProb');
    if (!wrap || !prob) return;
    prob.style.fontSize = '';
    var cs = getComputedStyle(wrap);
    var wr = wrap.getBoundingClientRect();
    var padL = parseFloat(cs.paddingLeft) || 0, padR = parseFloat(cs.paddingRight) || 0, padT = parseFloat(cs.paddingTop) || 0, padB = parseFloat(cs.paddingBottom) || 0;
    var availW = wr.width - padL - padR;
    var availH = wr.height - padT - padB;
    if (availW <= 20 || availH <= 20) return;
    var limW = availW - 1, limH = availH - 1; // 1px 여유 — 소수점 픽셀 반올림으로도 넘치지 않게
    var aL = wr.left + padL + 0.5, aR = wr.right - padR - 0.5, aT = wr.top + padT + 0.5, aB = wr.bottom - padB - 0.5;
    var cur = parseFloat(getComputedStyle(prob).fontSize) || 44;
    var pW = prob.clientWidth || availW;
    var REP = /^(BUTTON|SVG|INPUT|CANVAS|IMG|TABLE|TD|TH|PATH|CIRCLE|LINE|TEXT|RECT|POLYGON|TSPAN)$/i;
    for (var iter = 0; iter < 24; iter++) {
      var all = prob.querySelectorAll('*');
      var minL = 1e9, maxR = -1e9, minT = 1e9, maxB = -1e9, n = 0;
      for (var k = 0; k < all.length; k++) {
        var el = all[k], r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        var disp = getComputedStyle(el).display;
        var hasEl = el.children.length > 0;
        // 문제 전체 폭으로 늘어나는 블록/flex 래퍼(.qline 등)는 박스가 아니라 안의 내용으로 잰다
        if (hasEl && !REP.test(el.tagName) && (disp === 'flex' || disp === 'grid' || disp === 'block') && Math.abs(r.width - pW) <= 1.5) continue;
        n++;
        if (r.left < minL) minL = r.left; if (r.right > maxR) maxR = r.right;
        if (r.top < minT) minT = r.top; if (r.bottom > maxB) maxB = r.bottom;
      }
      if (!n) break;
      var w = maxR - minL, h = maxB - minT;
      if (minL >= aL && maxR <= aR && minT >= aT && maxB <= aB) break; // 실제 가용 영역(양쪽 여유 포함) 안에 들어오면 끝
      var scale = Math.min(limW / w, limH / h) * 0.99;
      if (!(scale < 1)) scale = 0.98;
      var next = Math.max(12, Math.floor(cur * scale * 10) / 10);
      if (next >= cur) next = Math.floor((cur - 0.5) * 10) / 10;
      if (next < 12) { prob.style.fontSize = '12px'; break; }
      cur = next; prob.style.fontSize = cur + 'px';
    }
  }
  function renderKidSolve() {
    snapshotPen();
    var st = stepByCi(S.ci), p = kid.problems[kid.cur], e = kid.entries[kid.cur];
    if (isGrid(st)) return renderKidGrid();
    if (isDrawClock(st)) return renderKidDrawClock();
    var kind = e.ui;
    var plainLen = String(p.html).replace(/<[^>]+>/g, '').length;
    var isArrow = /class="arrowfig"/.test(String(p.html));
    var isUnitSum = /class="uvert"|class="hunitsum"|class="lunitsum"/.test(String(p.html));
    var is512 = (st.grade === 5 && st.sem === 1 && st.ch === 2); // v3.9: 5-1-2 한글 문제 글씨 확대 — 긴 문장도 44px 기준으로 줄바꿈해 보여 준다
    var lenCls = is512 ? '' : (isArrow ? '' : (isUnitSum && plainLen > 24 ? ' kprob-md' : (plainLen > 46 ? ' kprob-sm' : (plainLen > 24 ? ' kprob-md' : ''))));
    var topPad = needsPenTop(st, p, e);
    var stepCls = is512 ? ' fs512' : '';
    var center = '<div class="kprob kprob-' + kind + lenCls + stepCls + '" id="kProb">' + problemHTMLForEntry(p, e) + '</div>';
    var pad = padHTMLFor(st, p, e);
    $('#screenKid').innerHTML = kidHeaderHTML() +
      '<div class="kbody">' +
      '<aside class="kpanel kprog"><h4>문제 진행 <em>' + kidDoneCount() + ' / 10 풀었어</em></h4><div class="klist">' + kidProgressListHTML() + '</div>' +
      '<div class="krule"><b>하루 최대 3차!</b> 10문제를 다 맞히면 그날 연산 끝! 🎉<br>틀리면 오답을 함께 점검하고 새 10문제로 다시 도전해요.<br>3차는 마지막 도전이에요.</div></aside>' +
      '<main class="kpanel kmain">' +
      '<div class="kprob-top"><span class="no">' + (kid.cur + 1) + '번</span><span>' + st.grade + '학년 · ' + esc(st.title) + '</span><span class="sp"></span><span class="kpass">🏆 통과 ' + passCountCi(S.ci) + '회</span><span>' + (kid.editing ? '답 다시 보기' : S.daily.attempt + '차 도전') + '</span></div>' +
      '<div class="kins">' + esc(st.ins) + '</div>' +
      '<div class="kprobwrap' + (topPad ? ' topalign' : '') + '" id="kProbWrap">' + center + '<canvas id="penCanvas" class="kpen' + (kid.pen ? ' on' : '') + (kid.pen && kid.penErase ? ' erase' : '') + '"></canvas></div>' +
      '<div class="kprogressbar"><i style="width:' + (kidDoneCount() / 10 * 100) + '%"></i></div>' +
      kidActionsHTML() +
      pauseCoverHTML() +
      '</main>' +
      '<aside class="kpanel kpad">' + pad.html + '</aside>' +
      '</div>';
    bindKidSolve();
    fitProbWidth();
    if (window.requestAnimationFrame) requestAnimationFrame(fitProbWidth);
    tickTimer();
  }
  function renderKidDrawClock() {
    snapshotPen();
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
      '<div class="kprob-top"><span class="no">' + (kid.cur + 1) + '번</span><span>' + st.grade + '학년 · ' + esc(st.title) + '</span><span class="sp"></span><span class="kpass">🏆 통과 ' + passCountCi(S.ci) + '회</span><span>' + (kid.editing ? '답 다시 보기' : S.daily.attempt + '차 도전') + '</span></div>' +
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
  function fxToggle(mode) {
    var e = kid.entries[kid.cur]; if (!e || e.ui !== 'fracflex') return;
    e.mode = (e.mode === mode) ? 'one' : mode;
    if (e.mode === 'frac') { e.sel = !e.d ? 'd' : (!e.n ? 'n' : 'd'); }
    else if (e.mode === 'mixed') {
      if (!e.w) e.sel = 'w';
      else if (!e.d) e.sel = 'd';
      else if (!e.n) e.sel = 'n';
      else e.sel = 'w';
    }
    renderKidSolve();
  }
  function bindKidSolve() {
    bindKidHeader();
    $$('#screenKid .kkeys button, #screenKid .kclears button').forEach(function (b) { b.addEventListener('click', function () { kidPress(b.getAttribute('data-key')); }); });
    $$('#kFxTog [data-fx]').forEach(function (b) { b.addEventListener('click', function () { fxToggle(b.getAttribute('data-fx')); }); });
    $$('#kExtra button').forEach(function (b) { b.addEventListener('click', function () { kidPress(b.getAttribute('data-x')); }); });
    $$('#screenKid .kli[data-go]').forEach(function (b) { b.addEventListener('click', function () { goProblem(+b.getAttribute('data-go')); }); });
    $$('#kProb [data-bi]').forEach(function (b) {
      b.addEventListener('click', function () { var e = kid.entries[kid.cur]; if (e && e.ui === 'boxes') { e.sel = +b.getAttribute('data-bi'); refreshBlank(); } });
    });
    $$('#kFrac [data-fk]').forEach(function (b) {
      b.addEventListener('click', function () {
        var e = kid.entries[kid.cur];
        if (e && (e.ui === 'frac' || e.ui === 'mixed' || (e.ui === 'fracflex' && e.mode !== 'one'))) { e.sel = b.getAttribute('data-fk'); refreshBlank(); }
      });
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
    $$('#kMulFrac [data-mf]').forEach(function (b) {
      b.addEventListener('click', function () {
        var e = kid.entries[kid.cur]; if (!e || e.ui !== 'mulfrac') return;
        e.sel = b.getAttribute('data-mf'); refreshBlank();
      });
    });
    var bp = $('#btnPen'); if (bp) bp.addEventListener('click', function () {
      // v3.8: 다시 그리지 않고 캔버스·버튼 상태만 바꾼다 (그린 메모가 남아 있게)
      kid.pen = !kid.pen; if (!kid.pen) kid.penErase = false;
      var c = document.getElementById('penCanvas');
      if (c) { c.classList.toggle('on', kid.pen); c.classList.toggle('erase', kid.pen && kid.penErase); }
      bp.classList.toggle('on', kid.pen); bp.textContent = '✏️ 펜 메모' + (kid.pen ? ' 켜짐' : '');
      var be = $('#btnPenErase'), bc = $('#btnPenClear');
      if (be) { be.hidden = !kid.pen; be.classList.toggle('on', kid.penErase); be.textContent = '🧽 지우기' + (kid.penErase ? ' 켜짐' : ''); }
      if (bc) bc.hidden = !kid.pen;
    });
    var be = $('#btnPenErase'); if (be) be.addEventListener('click', function () {
      kid.penErase = !kid.penErase;
      be.classList.toggle('on', kid.penErase); be.textContent = '🧽 지우기' + (kid.penErase ? ' 켜짐' : '');
      var c = document.getElementById('penCanvas'); if (c) c.classList.toggle('erase', kid.pen && kid.penErase);
    });
    var bc = $('#btnPenClear'); if (bc) bc.addEventListener('click', clearPen);
    var br = $('#btnRestart'); if (br) br.addEventListener('click', function () {
      kid.entries = kid.problems.map(initEntry);
      kid.penDrafts = {}; kid.penCur = null;
      kid.cur = 0; kid.pen = false; kid.penErase = false; kid.done = []; for (var di = 0; di < 10; di++) kid.done.push(false);
      kid.editing = false; kid.returnTo = null; kid.paused = false; kid.pausedElapsed = 0;
      if (isDrawClock(stepByCi(S.ci))) { kid.clock = { ha: 0, m: 0, mode: 'hour' }; kid.clockTouched = false; kid.clockAnswers = []; kid.clockDrafts = []; }
      renderKidSolve(); showToast('이번 도전을 처음부터 다시 해요 (시간은 계속 가요)');
    });
    initPen();
    var ce = kid.entries[kid.cur];
    if (ce && ce.ui === 'vgrid') updateVLine();
    if (ce && ce.ui === 'vdiv') updateVDivLayout(kid.problems[kid.cur], ce);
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
    if (key && key.indexOf('mf:') === 0) { // v3.9: × → 일반 숫자칸, 분수 → 분수 칸(아이가 직접 선택)
      if (e.ui !== 'mulfrac') return;
      if (e.stage === 'w') {
        if (!e.w) { showToast('숫자를 먼저 쓰고 × 나 분수를 눌러 주세요'); return; }
        if (key === 'mf:mul') { e.stage = 'x'; e.x = ''; e.sel = 'x'; renderKidSolve(); return; }
        e.stage = 'frac'; e.sel = 'd'; renderKidSolve(); return;
      }
      if (e.stage === 'x') {
        if (key === 'mf:frac') { e.n = e.x || ''; e.x = ''; e.stage = 'frac'; e.sel = 'd'; renderKidSolve(); }
        return;
      }
      if (key === 'mf:frac') { e.sel = !e.d ? 'd' : (!e.n ? 'n' : 'd'); refreshBlank(); }
      return;
    }
    if (key === '%') { // v3.8: % (퍼센트) 버튼 — 숫자 뒤에 한 번만
      if (e.ui === 'text' && isPctP(p) && e.val && e.val.indexOf('%') < 0) { e.val += '%'; refreshBlank(); }
      return;
    }
    if (e.ui === 'sym') {
      if (key === '<' || key === '>' || key === '=') { e.val = key; refreshBlank(); }
      return;
    }
    if (key === '.') { // v3.7: 소수점 버튼 — 소수 세로셈(vgrid·vdiv)·소수 빈칸(boxes)에도 직접 '.' 입력
      if (e.ui === 'boxes') {
        var bv = e.vals[e.sel] || '', mxb = (e.max && e.max[e.sel] != null) ? e.max[e.sel] : 3;
        if (bv.indexOf('.') >= 0 || bv.length >= mxb) return;
        e.vals[e.sel] = bv + '.'; refreshBlank(); return;
      }
      if (e.ui === 'vgrid') {
        e.cells[e.sel] = '.';
        if (e.dir > 0) { if (e.sel < 4) e.sel++; } else { if (e.sel > 0) e.sel--; }
        refreshBlank(); return;
      }
      if (e.ui === 'vdiv') {
        // v3.10: 소수점은 새 칸을 차지하지 않고, 방금 쓴 숫자 칸의 오른쪽 아래 모서리(칸 경계)에 붙는다.
        var arrD = e.part === 'q' ? e.q : e.r;
        var dotsD = e.part === 'q' ? e.qDots : e.rDots;
        if (!dotsD || e.sel < 0 || e.sel >= arrD.length) return;
        if (arrD[e.sel]) { // 커서가 숫자 위에 있으면 그 숫자 뒤에 붙이고 다음 칸으로
          if (dotsD[e.sel]) return;
          dotsD[e.sel] = true;
          if (e.sel < arrD.length - 1) e.sel++;
          refreshBlank(); return;
        }
        var prevD = e.sel - 1; // 커서가 방금 쓴 숫자의 다음 빈 칸이면 그 숫자 뒤에 붙인다
        if (prevD >= 0 && arrD[prevD] && !dotsD[prevD]) {
          dotsD[prevD] = true;
          refreshBlank(); return;
        }
        return;
      }
      if (e.ui === 'text' && e.val.length < 40 && (e.val || '').indexOf('%') < 0) { e.val = (e.val || '') + '.'; refreshBlank(); } // 두 빈칸 소수 답(4.4, 4.44)은 '.'이 두 번 필요
      return;
    }
    if (!/^[0-9]$/.test(key)) {
      if (e.ui === 'text' && key) {
        if (e.val.length >= 40) return;
        e.val = (e.val || '') + key; refreshBlank();
      }
      return;
    }
    if (e.ui === 'text' && (e.val || '').indexOf('%') >= 0) return; // v3.8: % 뒤에는 숫자를 더 쓰지 않는다
    if (e.ui === 'mulfrac') { // v3.9: 첫째 수 → × → 둘째 숫자칸(최대 3자리) → 분수 버튼 시 분자·분모
      if (e.stage === 'w') {
        if ((e.w || '').length >= 3) return;
        e.w = (e.w || '') + key; refreshBlank(); return;
      }
      if (e.stage === 'x') {
        if (e.sel === 'w') return;
        if ((e.x || '').length >= 3) return;
        e.x = (e.x || '') + key; refreshBlank(); return;
      }
      if (e.sel === 'w') return;
      var mfv = e[e.sel] || '';
      if (mfv.length >= 2) return;
      e[e.sel] = mfv + key; refreshBlank(); return;
    }
    if (e.ui === 'fracflex' && e.mode === 'one') {
      if ((e.val || '').length >= 4) return;
      e.val = (e.val || '') + key; refreshBlank(); return;
    }
    if (e.ui === 'fracflex') { // 분수/대분수 모드 — frac·mixed와 같은 칸 입력
      if (e.sel === 'w' && e.mode !== 'mixed') return;
      var fvx = e[e.sel] || '';
      if (fvx.length >= 3) return;
      e[e.sel] = fvx + key;
      if (e[e.sel].length >= 3) {
        var fordx = fracFieldOrder(e), fixx = fordx.indexOf(e.sel);
        if (fixx >= 0 && fixx < fordx.length - 1) e.sel = fordx[fixx + 1];
      }
      refreshBlank(); return;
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
      e[e.sel] = fv + key;
      if (e[e.sel].length >= 3) { // 세 자리가 차면 다음 칸(대분수: 자연수→분모→분자)으로 저절로 이동
        var ford = fracFieldOrder(e); var fix = ford.indexOf(e.sel);
        if (fix >= 0 && fix < ford.length - 1) e.sel = ford[fix + 1];
      }
      refreshBlank(); return;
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
      if (e.sel < 0 || e.sel >= arr.length) return;
      arr[e.sel] = key;
      if (e.sel < arr.length - 1) e.sel++;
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
    if (e.ui === 'mulfrac' && e.stage === 'w' && e.w) { e.stage = 'frac'; e.sel = 'd'; renderKidSolve(); return; } // 자연수만 쓰고 확인 → 분수 칸으로
    if (e.ui === 'mulfrac' && e.stage === 'x' && e.x) { showToast('분수는 분수 버튼을 눌러 입력해요'); return; }
    if (!entryFilled(p, e)) {
      var target = null;
      if (e.ui === 'boxes') {
        for (var i = 0; i < e.vals.length; i++) {
          var req = e.need ? e.need.indexOf(i) >= 0 : true;
          if (req && !e.vals[i]) { target = $('#kProb [data-bi="' + i + '"]'); break; }
        }
      } else if (e.ui === 'fracflex' && e.mode === 'one') {
        target = document.getElementById('kBlank');
      } else if (e.ui === 'mulfrac') {
        if (e.stage === 'x') target = document.getElementById('kBlank2') || document.getElementById('kMulX');
        else if (!e.n) { e.sel = 'n'; refreshBlank(); target = document.querySelector('#kMulFrac [data-mf="n"]'); }
        else if (!e.d) { e.sel = 'd'; refreshBlank(); target = document.querySelector('#kMulFrac [data-mf="d"]'); }
        else target = document.getElementById('kMulFrac');
      } else if (e.ui === 'frac' || e.ui === 'mixed' || e.ui === 'fracflex') {
        // 확인을 눌렀는데 비었으면 입력 순서(분모 → 분자)대로 첫 빈 칸으로 옮겨 준다 (자연수 칸은 비워도 돼요)
        var reqOrder = ['d', 'n'];
        for (var fo = 0; fo < reqOrder.length; fo++) {
          var fk = reqOrder[fo];
          if (!e[fk]) { e.sel = fk; refreshBlank(); target = document.querySelector('#kFrac [data-fk="' + fk + '"]'); break; }
        }
        if (!target) target = $('#kFrac');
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
  // v3.9: 펜 메모 유지 — 문제를 다시 그릴 때(분수↔대분수 전환 등) 캔버스를 문제 번호별 임시 캔버스에 복사해 두었다가 되살린다
  function snapshotPen() {
    var c = document.getElementById('penCanvas');
    var idx = kid.penCur;
    if (!c || idx == null) return;
    if (!kid.penDrafts) kid.penDrafts = {};
    var d = kid.penDrafts[idx];
    if (!d || d.width !== c.width || d.height !== c.height) {
      d = document.createElement('canvas'); d.width = c.width; d.height = c.height; kid.penDrafts[idx] = d;
    }
    var dctx = d.getContext('2d');
    dctx.setTransform(1, 0, 0, 1, 0, 0); dctx.clearRect(0, 0, d.width, d.height); dctx.drawImage(c, 0, 0);
  }
  function initPen() {
    var c = document.getElementById('penCanvas'); if (!c) return;
    var wrap = $('#kProbWrap'); if (!wrap) return;
    var r = wrap.getBoundingClientRect();
    var dpr = window.devicePixelRatio || 1;
    c.width = Math.max(1, Math.round(r.width * dpr)); c.height = Math.max(1, Math.round(r.height * dpr));
    c.style.width = r.width + 'px'; c.style.height = r.height + 'px';
    var ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
    var draft = (kid.penDrafts && kid.penDrafts[kid.cur]) || null;
    if (draft && draft.width && draft.height) {
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(draft, 0, 0, draft.width, draft.height, 0, 0, c.width, c.height);
      ctx.restore();
    }
    kid.penCur = kid.cur;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var drawing = false, lx = 0, ly = 0, erasing = false;
    function pos(e) { var b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
    function stroke(x0, y0, x1, y1, er) {
      ctx.save();
      if (er) { // v3.8: 부분 지우개 — 지나간 자리 선만 지움 (destination-out)
        ctx.globalCompositeOperation = 'destination-out'; ctx.lineWidth = 26; ctx.strokeStyle = 'rgba(0,0,0,1)';
      } else {
        ctx.globalCompositeOperation = 'source-over'; ctx.lineWidth = 2.6; ctx.strokeStyle = '#2B4067';
      }
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.restore();
    }
    c.addEventListener('pointerdown', function (e) { if (!kid.pen) return; drawing = true; erasing = !!kid.penErase; var p = pos(e); lx = p[0]; ly = p[1]; stroke(p[0], p[1], p[0] + 0.01, p[1] + 0.01, erasing); try { c.setPointerCapture(e.pointerId); } catch (er) { } e.preventDefault(); });
    c.addEventListener('pointermove', function (e) { if (!drawing) return; var p = pos(e); stroke(lx, ly, p[0], p[1], erasing); lx = p[0]; ly = p[1]; e.preventDefault(); });
    c.addEventListener('pointerup', function () { drawing = false; });
    c.addEventListener('pointercancel', function () { drawing = false; });
  }
  function clearPen() {
    var c = document.getElementById('penCanvas'); if (!c) return;
    var ctx = c.getContext('2d'); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height); ctx.restore();
    if (kid.penDrafts && kid.penCur != null) delete kid.penDrafts[kid.penCur];
  }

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
      '<div class="kprob-top"><span class="no">10×10</span><span>' + st.grade + '학년 · ' + esc(st.title) + '</span><span class="sp"></span><span class="kpass">🏆 통과 ' + passCountCi(S.ci) + '회</span><span>' + S.daily.attempt + '차 도전</span></div>' +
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
    var res = { attempt: S.daily.attempt, ok: correct === total, correct: correct, total: total, ms: ms, wrong: wrong, items: items, wrongCells: wrongCells, newRecord: false, prevBest: null, fixed: false, goalSec: Number(S.daily.goalSec) || 0 };
    if (isGrid(st)) {
      res.gridInfo = gridInfo;
      res.gridVals = kid.grid.map(function (row) { return row.slice(); });
    }
    var best = S.records[stageKey()];
    res.prevBest = best ? best.ms : null;
    if (res.ok) {
      S.daily.done = true;
      if (res.prevBest === null || ms < res.prevBest) { res.newRecord = true; S.records[stageKey()] = { ms: ms, date: S.daily.date }; }
      addFirstPass(res, stageKey());
      var gsec1 = Number(res.goalSec) || 0;
      if (gsec1 > 0 && ms <= gsec1 * 1000) {
        var kd1 = kidDataOf(S.activeKidId); kd1.goalHits = (Number(kd1.goalHits) || 0) + 1;
        res.goalCounted = true;
      }
    } else if (S.daily.results.length + 1 >= 3) {
      S.daily.done = true;
    }
    S.daily.results.push(res);
    recordDailyHistory();
    save(); syncTouch();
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
      addFirstPass(res, stageKey()); // 1차에 오답 정정으로 만점이 된 경우도 1차 통과로 인정
      var gsec2 = Number(res.goalSec) || 0;
      if (!res.goalCounted && gsec2 > 0 && res.ms <= gsec2 * 1000) {
        var kd2 = kidDataOf(S.activeKidId); kd2.goalHits = (Number(kd2.goalHits) || 0) + 1;
        res.goalCounted = true;
      }
    }
    recordDailyHistory();
    save(); syncTouch();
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
  // ---------- 월간 연산 달력 (아이 모드 결과 + 폰 보호자 화면 공용) ----------
  var WEEK_KO = ['일', '월', '화', '수', '목', '금', '토'];
  function calMonthParts() {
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
      var att = historyAttemptOf(hist[k]);
      if (att) counts[att - 1]++;
      var cls = 'calday' + (att ? ' a' + att : '') + (k === today ? ' today' : '') + (k > today ? ' future' : '');
      cells += '<button type="button" class="' + cls + '" data-date="' + k + '" aria-label="' + (mo + 1) + '월 ' + d + '일' + (att ? ' ' + att + '차 완료' : '') + '"><b>' + d + '</b>' + (att ? '<i>' + att + '차</i>' : '') + '</button>';
    }
    var tail = (7 - ((first + dim) % 7)) % 7;
    for (var a = 0; a < tail; a++) cells += '<span class="calday empty" aria-hidden="true"></span>';
    return { y: y, mo: mo, counts: counts, cells: cells };
  }
  function calWeekHTML() { return WEEK_KO.map(function (w) { return '<span>' + w + '</span>'; }).join(''); }
  function calLegendHTML(counts) {
    return '<div class="cal-legend"><span><i class="dot a1"></i>1차 끝 ' + counts[0] + '일</span><em> · </em><span><i class="dot a2"></i>2차 ' + counts[1] + '일</span><em> · </em><span><i class="dot a3"></i>3차 ' + counts[2] + '일</span></div>';
  }
  function calendarCardHTML() {
    var c = calMonthParts();
    var k = activeKid();
    return '<div class="sidecard calcard" id="mathCal">' +
      '<div class="cal-head"><h4><b id="calTitle">' + c.y + '년 ' + (c.mo + 1) + '월</b> 연산 달력</h4>' +
      '<div class="cal-nav"><button type="button" class="calnav" id="calPrev" data-calnav="prev" aria-label="이전 달" title="이전 달">‹</button><button type="button" class="calnav" id="calNext" data-calnav="next" aria-label="다음 달" title="다음 달">›</button></div></div>' +
      '<div class="cal-week">' + calWeekHTML() + '</div>' +
      '<div class="cal-grid">' + c.cells + '</div>' +
      calLegendHTML(c.counts) +
      '<div class="cal-pass">🏆 ' + esc(k.name) + ' · 이 차시 1차 통과 <b>' + passCountCi(S.ci) + '회</b></div>' +
      '</div>';
  }
  // v3.6.1: 폰 보호자 모드 — 문제지 아래 달력을 없애고 상단 📅 달력 버튼으로 여는 모달로 이동
  function pcalBodyHTML() {
    var c = calMonthParts();
    var k = activeKid();
    return '<div class="cal-head"><h4><b>' + c.y + '년 ' + (c.mo + 1) + '월</b> 연산 달력</h4>' +
      '<div class="cal-nav"><button type="button" class="calnav" data-calnav="prev" aria-label="이전 달" title="이전 달">‹</button><button type="button" class="calnav" data-calnav="next" aria-label="다음 달" title="다음 달">›</button></div></div>' +
      '<div class="cal-week">' + calWeekHTML() + '</div>' +
      '<div class="cal-grid">' + c.cells + '</div>' +
      calLegendHTML(c.counts) +
      '<div class="cal-pass">🏆 ' + esc(k.name) + ' · 이 차시 1차 통과 <b>' + passCountCi(S.ci) + '회</b></div>' +
      '<div class="pcal-note">날짜를 누르면 기록 확인 · 출력 완료 기록 추가·수정·삭제</div>';
  }
  function openCalendarModal() {
    calModalOpen = true;
    openModal(
      '<div class="sm-grab"></div>' +
      '<div class="sm-head"><h3>📅 연산 달력</h3><button type="button" class="sm-close" id="calClose" aria-label="닫기">✕</button></div>' +
      '<div class="sm-body">' +
      '<div class="sm-sec"><div class="lbl"><span>아이별 기록</span><em>달력에 기록할 때만 골라요</em></div>' + kidChipsHTML() + '</div>' +
      '<div class="card pcalcard pcalmodal" id="pCalWrap">' + pcalBodyHTML() + '</div>' +
      '<div class="syncbox"><b>☁️ 패드와 같은 아이를 고르면 구글 동기화로 연동돼요</b><span>패드 아이 모드에서 고른 아이와 같은 아이를 고르면, 폰에서 남긴 달력 기록이 패드의 최고 기록·통과 횟수와 하나로 합쳐져요.</span></div>' +
      '</div>'
    );
    var mEl = $('#modalRoot .modal'); if (mEl) mEl.classList.add('sheet-modal');
    var back = $('#modalRoot .modal-back'); if (back) back.classList.add('sheetback');
    if (window.innerWidth >= 900) { if (mEl) mEl.classList.add('center'); if (back) back.classList.add('center'); }
    $('#calClose').addEventListener('click', requestModalClose);
    bindParentCalendar();
    bindKidChips($('#modalRoot'), openCalendarModal);
  }
  function bindCalendar(root, onChange) {
    root = root || document;
    $$('[data-calnav]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        if (!calView) resetCalView();
        var dir = b.getAttribute('data-calnav') === 'prev' ? -1 : 1;
        calView = new Date(calView.getFullYear(), calView.getMonth() + dir, 1);
        onChange();
      });
    });
    $$('button.calday[data-date]', root).forEach(function (b) {
      b.addEventListener('click', function () { openDateRecord(b.getAttribute('data-date')); });
    });
  }
  function bindParentCalendar() {
    var el = $('#pCalWrap');
    if (el) bindCalendar(el, updateCalendarViews);
  }
  function updateCalendarViews() {
    if (S.mode === 'kid') {
      if ($('#screenKid') && !$('#screenKid .ksmall')) {
        if (kid.calOpen) { renderKidCalendar(); return; }
        if (kid.phase === 'result') renderKidResult();
      }
      return;
    }
    var wrap = $('#pCalWrap');
    if (wrap) { wrap.innerHTML = pcalBodyHTML(); bindParentCalendar(); }
  }

  // ---------- 날짜별 기록 확인 · 출력 완료 기록 추가/수정/삭제 (폰·아이패드 공용) ----------
  var recEdit = null;
  function dateLabelKo(dateStr) {
    var p = String(dateStr || '').split('-');
    if (p.length < 3) return dateStr;
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    if (isNaN(d.getTime())) return dateStr;
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WEEK_KO[d.getDay()] + '요일';
  }
  function recTimeText(rec) {
    var t = Number((rec && (rec.at || rec.updatedAt)) || 0);
    if (!t) return '';
    var d = new Date(t);
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad2n(d.getHours()) + ':' + pad2n(d.getMinutes());
  }
  function openDateRecord(dateStr) {
    var rec = (S.history && typeof S.history === 'object') ? S.history[dateStr] : null;
    var att = historyAttemptOf(rec);
    var ci = (att && rec && typeof rec.ci === 'number' && rec.ci >= 0 && rec.ci < FLAT.length) ? rec.ci : S.ci;
    recEdit = { date: dateStr, ci: ci, attempt: att || 1, has: !!att, rec: att ? rec : null };
    recFromCal = calModalOpen; // 달력 모달에서 연 기록이면 저장·닫기 뒤 달력 모달로 돌아간다
    renderDateRecordModal();
  }
  // 기록 팝업에서 아이를 바꾸면 그 아이의 그 날 기록 상태를 다시 읽는다.
  function resetRecEditForKid() {
    if (!recEdit) return;
    var dateStr = recEdit.date;
    var rec = (S.history && typeof S.history === 'object') ? S.history[dateStr] : null;
    var att = historyAttemptOf(rec);
    if (att && rec && typeof rec.ci === 'number' && rec.ci >= 0 && rec.ci < FLAT.length) recEdit = { date: dateStr, ci: rec.ci, attempt: att, has: true, rec: rec };
    else recEdit = { date: dateStr, ci: S.ci, attempt: 1, has: false, rec: null };
  }
  function renderDateRecordModal() {
    if (!recEdit) return;
    var r = recEdit, st = stepByCi(r.ci), k = activeKid();
    var attBtns = [1, 2, 3].map(function (n) {
      return '<button type="button" class="rec-attbtn a' + n + (r.attempt === n ? ' on' : '') + '" data-recatt="' + n + '">' + n + '차' + (n === 3 ? ' <small>마지막</small>' : '') + '</button>';
    }).join('');
    var srcLine = '';
    if (r.has) {
      var isPrint = !r.rec || !r.rec.source || r.rec.source === 'print';
      srcLine = '<div class="sm-sec"><div class="lbl">지금 기록</div><div class="rec-src">' + (isPrint ? '🖨️ 출력 완료로 기록됨' : '🎒 아이 모드에서 푼 기록') + (recTimeText(r.rec) ? ' · ' + recTimeText(r.rec) : '') + '</div></div>';
    }
    var inner = '<div class="sm-grab"></div>' +
      '<div class="sm-head"><h3>📅 ' + dateLabelKo(r.date) + ' · ' + (r.has ? r.attempt + '차 완료' : '기록하기') + '</h3><button type="button" class="sm-close" id="recClose">✕</button></div>' +
      '<div class="sm-body">' +
      '<div class="sm-sec"><div class="lbl"><span>누구 기록인가요?</span><em>달력 기록에만 골라요</em></div>' + kidChipsHTML() + '</div>' +
      '<div class="sm-sec"><div class="lbl">단계</div><div class="rec-stage"><b>' + st.grade + '학년 ' + (st.sem === 3 ? '보충학습' : st.sem + '학기') + ' · ' + esc(st.chLabel) + '</b><span>' + st.no + ') ' + esc(st.title) + '</span><em class="rec-pass">🏆 ' + esc(k.name) + ' · 이 차시 1차 통과 ' + passCountCi(r.ci) + '회</em></div><button type="button" class="sbtn" id="recPickStage">단계 바꾸기 ▾</button></div>' +
      '<div class="sm-sec"><div class="lbl">몇 차에서 끝났어요?</div><div class="rec-att-opts">' + attBtns + '</div></div>' +
      srcLine +
      '<div class="syncbox compact"><span class="ic">☁️</span><div><b>패드와 같은 아이를 고르면 구글 동기화로 연동돼요</b>' +
      '<span>지금 고른 아이: ' + esc(k.name) + ' — 패드 아이 모드에서 고른 아이와 같으면 이 기록이 그대로 이어져요.</span></div></div>' +
      '</div>' +
      '<div class="sm-foot"><span class="note">날짜 · 아이 · 단계 · 차수만 기록해요</span>' +
      (r.has ? '<button type="button" class="btn red" id="recDelete">삭제</button>' : '') +
      '<button type="button" class="btn primary" id="recSave">' + (r.has ? '수정 저장' : '기록 저장') + '</button></div>';
    openModal(inner);
    var mEl = $('#modalRoot .modal'); if (mEl) mEl.classList.add('sheet-modal');
    var back = $('#modalRoot .modal-back'); if (back) back.classList.add('sheetback');
    if (window.innerWidth >= 900) { if (mEl) mEl.classList.add('center'); if (back) back.classList.add('center'); }
    $('#recClose').addEventListener('click', requestModalClose);
    bindKidChips($('#modalRoot'), function () { resetRecEditForKid(); renderDateRecordModal(); });
    $('#recPickStage').addEventListener('click', function () {
      openPickerSheet({ ci: recEdit.ci, onPick: function (ci) { recEdit.ci = ci; renderDateRecordModal(); } });
    });
    $$('#modalRoot [data-recatt]').forEach(function (b) {
      b.addEventListener('click', function () { recEdit.attempt = +b.getAttribute('data-recatt'); renderDateRecordModal(); });
    });
    $('#recSave').addEventListener('click', saveDateRecord);
    var bd = $('#recDelete'); if (bd) bd.addEventListener('click', deleteDateRecord);
  }
  function saveDateRecord() {
    if (!recEdit) return;
    var r = recEdit;
    if (!S.history || typeof S.history !== 'object') S.history = {};
    var prev = S.history[r.date];
    var now = Date.now();
    var prevValid = historyAttemptOf(prev) > 0;
    S.history[r.date] = {
      attempt: r.attempt, done: true, ci: r.ci,
      source: (prevValid && prev && prev.source) ? prev.source : (prevValid ? 'app' : 'print'),
      at: (prevValid && prev && prev.at) ? prev.at : now,
      updatedAt: now
    };
    save(); syncTouch();
    var msg = dateLabelKo(r.date) + ' ' + r.attempt + '차 완료로 기록했어요';
    var fromCal = recFromCal;
    recEdit = null; closeModal(); showToast(msg);
    updateCalendarViews();
    if (fromCal) openCalendarModal();
  }
  function deleteDateRecord() {
    if (!recEdit) return;
    var r = recEdit;
    if (!window.confirm(dateLabelKo(r.date) + ' 기록을 삭제할까요?')) return;
    if (!S.history || typeof S.history !== 'object') S.history = {};
    S.history[r.date] = { deleted: true, updatedAt: Date.now() };
    save(); syncTouch();
    var fromCal = recFromCal;
    recEdit = null; closeModal(); showToast('기록을 삭제했어요');
    updateCalendarViews();
    if (fromCal) openCalendarModal();
  }


  function renderKidResult() {
    var st = stepByCi(S.ci), best = S.records[stageKey()];
    if (!calView) resetCalView();
    var res = kid.res || S.daily.results[S.daily.results.length - 1];
    if (!res) return;
    if (!kid.res) kid.res = res;
    var att = res.attempt, done = S.daily.done, total = res.total || attemptTotal();
    // v3.9: 시작 전 목표 시간 — 목표 안에 만점/완료했을 때만 크게 축하 (통과 횟수에는 영향을 주지 않음)
    var goalSec = Number((res.goalSec != null) ? res.goalSec : ((S.daily && S.daily.goalSec) || 0)) || 0;
    var goalHit = !!(res.ok && goalSec > 0 && res.ms <= goalSec * 1000);
    var main, side = '';
    var remain = (res.wrong || []).filter(function (w) { return !w.fixed; }).length;
    var reviewHTML = buildReviewHTML(res);

    if (res.ok) {
      var headline, chips;
      if (res.newRecord) {
        headline = (goalHit ? '🎯 목표 시간 달성! ' : '') + '와! 만점 받고 <em>' + (goalHit ? '목표 시간과 최고 기록까지' : '최고 기록까지') + '</em> 깼어!';
        var diff = res.prevBest !== null ? Math.max(0, Math.round((res.prevBest - res.ms) / 100) / 10) : null;
        chips = (goalHit ? '<span class="recchip goal">🎯 목표 ' + fmtGoal(goalSec) + ' 달성!</span>' : '') + '<span class="recchip hot">🎉🏆 신기록! ' + (res.prevBest !== null ? '이전 최고 ' + fmtShort(res.prevBest) + ' → ' + fmtShort(res.ms) + ' (' + diff + '초 빨라요!)' : '이 단계 첫 최고 기록!') + '</span>';
      } else {
        headline = (goalHit ? '🎯 목표 시간 달성! ' : '') + total + (isGrid(st) ? '칸 <em>모두 맞혔어!</em>' : '문제 <em>모두 맞혔어!</em>') + ' 오늘 연산 끝!';
        chips = (goalHit ? '<span class="recchip goal">🎯 목표 ' + fmtGoal(goalSec) + ' 달성!</span>' : '') + '<span class="recchip">' + (isGrid(st) ? '100칸 만점!' : '10문제 만점!') + '</span>' + (res.prevBest !== null ? '<span class="recchip plain">최고 기록은 ' + fmtShort(res.prevBest) + ' · 이번 기록 ' + fmtShort(res.ms) + '</span>' : '');
      }
      if (goalSec > 0 && !goalHit) chips += '<span class="recchip plain">🎯 목표 ' + fmtGoal(goalSec) + ' · 이번 ' + fmtShort(res.ms) + '</span>';
      var goalBanner = goalHit ? '<div><span class="goalbanner">🎯 목표 시간 달성! ' + fmtGoal(goalSec) + ' 안에 ' + (isGrid(st) ? '100칸' : '10문제') + ' 만점!</span></div>' : '';
      main = '<div class="res-top"><div class="scorebig"><b>' + res.correct + '</b><small>/ ' + total + '</small></div><div><div class="res-title">' + att + '차 도전 결과' + (res.fixed ? ' · 오답 정정 완료' : '') + (res.newRecord ? ' · <span style="color:var(--orange-d)">🎉🏆 신기록!</span>' : '') + '</div><div class="res-headline">' + headline + '</div></div></div>' +
        '<div class="res-time"><span class="timepill">⏱️ 걸린 시간 ' + fmtTime(res.ms) + '</span>' + chips + '</div>' + goalBanner +
        '<div class="encourage" style="font-size:15.5px;color:var(--green-d);margin-top:5px">✅ 오늘 연산 공부 끝! ' + dateKo() + ' ' + (goalHit ? '🎯' : (res.newRecord ? '🏆' : '🎉')) + '</div>' +
        (reviewHTML || '<div class="res-emoji">' + (goalHit ? '🎯' : (res.newRecord ? '🏆' : '🎉')) + '</div>') +
        '<div class="res-actions"><span class="donechip">🎉 오늘의 도전 완료</span><span style="font-size:12px;color:var(--ink3);font-weight:700">내일 다시 새로운 도전이 기다려요</span></div>';
    } else {
      var last = att >= 3;
      var checkHTML = reviewHTML;
      main = '<div class="res-top"><div class="scorebig"><b>' + res.correct + '</b><small>/ ' + total + '</small></div><div><div class="res-title">' + att + '차 도전 결과</div><div class="res-headline">아쉽지만 잘했어요!</div></div></div>' +
        '<div class="res-time"><span class="timepill">⏱️ 걸린 시간 ' + fmtTime(res.ms) + '</span><span class="recchip plain">이번 기록 ' + fmtShort(res.ms) + '</span>' + (goalSec > 0 ? '<span class="recchip plain">🎯 목표 ' + fmtGoal(goalSec) + '</span>' : '') + '</div>' +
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
      if (goalHit) badges += '<span class="badge goal">🎯 목표 시간 달성</span>';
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
    if (goalHit) cls += ' goalhit';
    $('#screenKid').innerHTML = kidHeaderHTML(res.ms) + '<div class="kres ' + cls + '"><div class="maincard">' + main + '</div><div class="side">' + side + '</div></div>';
    bindKidHeader();
    bindCalendar($('#screenKid'), renderKidResult);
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

  // =========================================================
  //  ☁️ 폰 · 아이패드 자동 동기화 (구글 드라이브 백업 전용)
  // =========================================================
  //  · history(날짜별 연산 달력), records(단계별 최고 기록), passCounts(차시별 1차 만점 통과 횟수)를 덮어쓰지 않고 병합한다.
  //  · 구글 Apps Script: GET  ?code&action=health | drive_meta | drive_load&app=math-daily&fileId=latest
  //                       POST { action:'drive_save', code, app:'math-daily', kind:'daily', expectedRev, summary, payload }
  //  · 주소·코드는 S(앱 기록)가 아닌 이 기기의 별도 키(mathDaily.sync.v1)에만 둔다.
  var SYNC_KEY = 'mathDaily.sync.v1';
  var SYNC_APP = 'math-daily';
  var SYNC_DELAY = 2000;
  var syncCfg = null, syncTimer = 0, syncBusy = false, syncLastPullAt = 0, syncStatus = '';

  function syncStore() { try { return JSON.parse(localStorage.getItem(SYNC_KEY) || 'null') || {}; } catch (e) { return {}; } }
  function syncGet() { if (!syncCfg) syncCfg = syncStore(); return syncCfg; }
  function syncWrite(patch) { syncCfg = Object.assign({}, syncStore(), patch || {}); try { localStorage.setItem(SYNC_KEY, JSON.stringify(syncCfg)); } catch (e) { } return syncCfg; }
  function syncNormUrl(v) { var s = String(v == null ? '' : v).trim().replace(/\s+/g, ''); if (!s) return ''; if (!/^https?:\/\//i.test(s)) s = 'https://' + s.replace(/^\/+/, ''); return s; }
  function syncBase() { var s = syncNormUrl(syncGet().url); return s.replace(/[?#].*$/, '').replace(/\/+$/, ''); }
  function syncCode() { return String(syncGet().code || '').trim(); }
  function syncReady() { return !!(syncBase() && syncCode()); }
  function syncIsGoogle() { return /^https:\/\/(?:script\.google\.com\/macros\/s\/|script\.googleusercontent\.com\/macros\/s\/)/i.test(syncBase()); }
  function syncFmt(v) {
    var d = null;
    if (typeof v === 'number' || /^\d+$/.test(String(v || ''))) d = new Date(Number(v));
    else d = v ? new Date(v) : null;
    if (!d || isNaN(d.getTime())) return '—';
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + pad2n(d.getHours()) + ':' + pad2n(d.getMinutes());
  }
  function syncSummary() {
    var kids = S.children.length, days = 0, b = 0, pc = 0;
    S.children.forEach(function (k) {
      var d = S.kidData[k.id] || {};
      var h = (d.history && typeof d.history === 'object') ? d.history : {};
      Object.keys(h).forEach(function (key) { if (historyAttemptOf(h[key])) days++; });
      b += d.records && typeof d.records === 'object' ? Object.keys(d.records).length : 0;
      if (d.passCounts && typeof d.passCounts === 'object') Object.keys(d.passCounts).forEach(function (key) { var n = Number(d.passCounts[key]) || 0; if (n > 0) pc += n; });
    });
    return '아이 ' + kids + '명 · 완료 ' + days + '일 · 최고 기록 ' + b + '개 · 1차 통과 ' + pc + '회';
  }
  // v3.13: 기존 페이로드에 children 맵(아이 id 기준)을 더한다. activeKidId는 기기별 화면 상태라 넣지 않는다.
  //        맨 앞 아이(top-level history/records/passCounts)는 예전 버전 호환을 위해 그대로 남긴다.
  function syncPayload() {
    var ch = {}, firstId = S.children[0] ? S.children[0].id : null;
    S.children.forEach(function (k) {
      var d = kidDataOf(k.id);
      ch[k.id] = {
        name: k.name, tone: k.tone, updatedAt: Number(d.updatedAt || 0), deleted: false,
        goalSec: Number(d.goalSec) || 0, goalAt: Number(d.goalAt || 0), goalHits: Number(d.goalHits) || 0,
        history: d.history || {}, records: d.records || {}, passCounts: d.passCounts || {}
      };
    });
    var f = firstId ? kidDataOf(firstId) : emptyKidData();
    return { app: SYNC_APP, v: 40, clearedAt: Number(S.clearedAt || 0), children: ch,
             history: f.history || {}, records: f.records || {}, passCounts: f.passCounts || {} };
  }
  // 비교용 정규화 — 페이로드의 children(구버전이면 top-level 단일 기록)을 같은 모양으로 만든다.
  function syncCoreSnap(p) {
    if (!p || typeof p !== 'object') return null;
    if (p.children && typeof p.children === 'object' && !Array.isArray(p.children)) {
      var ch = {};
      Object.keys(p.children).sort().forEach(function (id) {
        var r = p.children[id] || {};
        ch[id] = { name: r.name || '', tone: r.tone || '', updatedAt: Number(r.updatedAt || 0), deleted: !!r.deleted,
                   goalSec: Number(r.goalSec || 0), goalAt: Number(r.goalAt || 0), goalHits: Number(r.goalHits || 0),
                   history: r.history || {}, records: r.records || {}, passCounts: r.passCounts || {} };
      });
      return { clearedAt: Number(p.clearedAt || 0), children: ch };
    }
    return { legacy: true, clearedAt: Number(p.clearedAt || 0), history: p.history || {}, records: p.records || {}, passCounts: p.passCounts || {} };
  }
  function syncStable(v) {
    if (v === null || typeof v !== 'object') return JSON.stringify(v === undefined ? null : v);
    if (Array.isArray(v)) return '[' + v.map(syncStable).join(',') + ']';
    return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + syncStable(v[k]); }).join(',') + '}';
  }
  function syncHash(s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16) + '-' + s.length; }
  function syncSig() { return syncHash(syncStable(syncPayload())); }
  function syncErrText(code) {
    var c = String(code || '');
    if (/지원하지 않는 앱|unsupported/i.test(c)) return '통합 백업 스크립트에 일일연산이 아직 없어요 — 새 스크립트(APP_FOLDERS에 math-daily 추가)로 다시 배포해 주세요';
    if (c === 'unauthorized') return '백업 코드가 맞지 않아요';
    if (c === 'unknown_action') return '웹 앱이 이 기능을 모릅니다 — 통합 백업 스크립트를 새로 배포해 주세요';
    if (c === 'empty') return '저장된 백업이 없어요';
    return '동기화 오류' + (c ? ' · ' + c : '');
  }
  function syncFailMsg(e) {
    var m = String((e && e.message) || e || '');
    if (/failed to fetch|networkerror|load failed|err_|timed out/i.test(m)) return '인터넷과 주소를 확인해 주세요 (연결 안 됨)';
    return m || '알 수 없는 오류';
  }
  function syncShow(msg, bad) {
    syncStatus = msg;
    var el = $('#syncState'); if (!el) return;
    el.textContent = msg; el.className = 'sync-state' + (bad ? ' bad' : (syncReady() ? ' ok' : ''));
  }
  function syncReadInputs() {
    var u = $('#syncUrl'), c = $('#syncCode');
    if (!u && !c) return;
    var url = u ? syncNormUrl(u.value) : String(syncGet().url || '');
    var code = c ? String(c.value || '').trim() : String(syncGet().code || '');
    if (u && u.value !== url) u.value = url;
    syncWrite({ url: url, code: code });
  }
  function syncSyncUI() {
    var u = $('#syncUrl'), c = $('#syncCode');
    var cfg = syncGet();
    if (u) u.value = String(cfg.url || '');
    if (c) c.value = String(cfg.code || '');
    var el = $('#syncState'); if (!el) return;
    var msg = !syncReady() ? '구글 백업 웹 앱 URL과 백업 코드를 넣으면 폰·아이패드 기록이 자동으로 합쳐져요'
      : (cfg.lastAt ? '마지막 동기화 ' + syncFmt(cfg.lastAt) + (cfg.lastSummary ? ' · ' + cfg.lastSummary : '') : '아직 동기화한 적 없어요 — 연결 확인을 눌러 보세요');
    el.textContent = msg; el.className = 'sync-state' + (syncReady() ? ' ok' : '');
  }
  function bindSyncSettings() {
    var u = $('#syncUrl'), c = $('#syncCode');
    if (u) u.addEventListener('change', function () { syncReadInputs(); syncTouch(); });
    if (c) {
      c.addEventListener('change', function () { syncReadInputs(); syncTouch(); });
      c.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); syncReadInputs(); syncTouch(); } });
    }
    var bchk = $('#btnSyncCheck'); if (bchk) bchk.addEventListener('click', syncCheck);
    var bnow = $('#btnSyncNow'); if (bnow) bnow.addEventListener('click', function () {
      syncReadInputs();
      if (!syncReady()) { showToast('웹 앱 URL과 백업 코드를 먼저 넣어 주세요'); return; }
      syncFull(false);
    });
    var bpull = $('#btnSyncPull'); if (bpull) bpull.addEventListener('click', function () {
      syncReadInputs();
      if (!syncReady()) { showToast('웹 앱 URL과 백업 코드를 먼저 넣어 주세요'); return; }
      syncPullMerge(false);
    });
    syncSyncUI();
  }

  // --- 서버 ---
  function syncScriptGet(params) {
    var q = Object.assign({ code: syncCode() }, params || {});
    var qs = Object.keys(q).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]); }).join('&');
    return fetch(syncBase() + '?' + qs, { cache: 'no-store', redirect: 'follow' }).then(function (res) {
      return res.text().then(function (raw) {
        if (!res.ok) throw new Error('구글 응답 오류 (' + res.status + ')');
        var data = null; try { data = JSON.parse(raw); } catch (e) { data = null; }
        if (!data) throw new Error('웹 앱이 JSON이 아닌 응답을 보냈어요 — 배포 주소·접근 권한(모든 사용자)을 확인해 주세요');
        if (data.ok === false) throw new Error(syncErrText(data.error));
        return data;
      });
    });
  }
  async function syncCheck() {
    syncReadInputs();
    if (!syncReady()) { syncShow('구글 백업 웹 앱 URL과 백업 코드를 넣어 주세요', true); return; }
    if (!syncIsGoogle()) { syncShow('구글 드라이브 백업만 지원해요 — script.google.com/…/exec 주소를 넣어 주세요', true); return; }
    syncShow('연결 확인 중…', false);
    try {
      var h = await syncScriptGet({ action: 'health' });
      var apps = Array.isArray(h.apps) ? h.apps : [];
      if (apps.indexOf(SYNC_APP) < 0) { syncShow('연결은 됐지만 통합 백업 스크립트에 일일연산이 아직 없어요 — 새 스크립트로 다시 배포해 주세요', true); return; }
      var m = await syncScriptGet({ action: 'drive_meta', app: SYNC_APP });
      if (m && m.exists) {
        syncWrite({ lastRev: Number(m.rev || 0), lastAt: new Date(Number(m.savedAt || Date.now())).toISOString(), lastFileName: String(m.fileName || ''), lastSummary: String(m.summary || '') });
        syncShow('연결됨 · 드라이브 마지막 백업 ' + syncFmt(m.savedAt) + (m.summary ? ' (' + m.summary + ')' : ''), false);
      } else {
        syncShow('연결됨 · 아직 드라이브에 일일연산 백업이 없어요', false);
      }
    } catch (e) { syncShow('연결 실패 · ' + syncFailMsg(e), true); }
  }
  async function syncFetchRemote() {
    if (!syncIsGoogle()) throw new Error('구글 드라이브 백업 주소가 아니에요 — script.google.com/…/exec 주소를 넣어 주세요');
    var d = await syncScriptGet({ action: 'drive_load', app: SYNC_APP, fileId: 'latest' });
    if (!d || !d.exists || !d.payload) return null;
    return { payload: d.payload, rev: Number(d.rev || 0), savedAt: d.savedAt, fileName: String(d.fileName || '') };
  }
  async function syncPushRemote(payload, remote) {
    var summary = syncSummary();
    if (!syncIsGoogle()) throw new Error('구글 드라이브 백업 주소가 아니에요 — script.google.com/…/exec 주소를 넣어 주세요');
    for (var attempt = 0; attempt < 3; attempt++) {
      var body = { action: 'drive_save', code: syncCode(), app: SYNC_APP, kind: 'daily', expectedRev: remote ? Number(remote.rev || 0) : 0, summary: summary, payload: payload };
      if (attempt >= 2) body.force = true;
      var res = await fetch(syncBase(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' });
      var raw = await res.text(); var data = null; try { data = JSON.parse(raw); } catch (e) { data = null; }
      if (!data) throw new Error('웹 앱 응답을 읽지 못했어요 — 배포 주소를 확인해 주세요');
      if (data.ok === false && data.error === 'conflict' && attempt < 2) {
        // 다른 기기가 먼저 올렸다 → 최신본을 내려받아 합쳐 다시 올린다
        var latest = await syncFetchRemote();
        if (latest) { applyRemoteMerge(latest.payload); payload = syncPayload(); remote = latest; summary = syncSummary(); }
        continue;
      }
      if (data.ok === false) throw new Error(syncErrText(data.error));
      return { rev: Number(data.rev || 0), fileName: String(data.fileName || ''), savedAt: data.savedAt };
    }
    throw new Error('드라이브에 저장하지 못했어요');
  }

  // --- 병합 ---
  function histUpdOf(r) { return Number((r && (r.updatedAt != null ? r.updatedAt : r.at)) || 0) || 0; }
  function pickHistoryRecord(a, b) {
    if (!a && !b) return null;
    if (!a) return b;
    if (!b) return a;
    var ua = histUpdOf(a), ub = histUpdOf(b), win, lose;
    if (ub > ua) { win = b; lose = a; }
    else if (ua > ub) { win = a; lose = b; }
    else {
      var aa = historyAttemptOf(a), ab = historyAttemptOf(b);
      if (ab && (!aa || ab < aa)) { win = b; lose = a; }
      else if (aa && ab && ab === aa && a.ci == null && b.ci != null) { win = b; lose = a; }
      else { win = a; lose = b; }
    }
    var rec = Object.assign({}, win);
    if (rec.deleted !== true && rec.ci == null && lose && lose.deleted !== true && lose.ci != null) rec.ci = lose.ci;
    return rec;
  }
  function mergeHistoryMaps(local, remote) {
    var out = {}, changed = false;
    var keys = {};
    Object.keys(local || {}).forEach(function (k) { keys[k] = 1; });
    Object.keys(remote || {}).forEach(function (k) { keys[k] = 1; });
    Object.keys(keys).sort().forEach(function (k) {
      var a = local ? local[k] : null, b = remote ? remote[k] : null;
      var win = pickHistoryRecord(a, b);
      if (win) out[k] = win;
      if (JSON.stringify(out[k] || null) !== JSON.stringify(a || null)) changed = true;
    });
    return { map: out, changed: changed };
  }
  function mergeRecordMaps(local, remote) {
    var out = {}, changed = false;
    var keys = {};
    Object.keys(local || {}).forEach(function (k) { keys[k] = 1; });
    Object.keys(remote || {}).forEach(function (k) { keys[k] = 1; });
    Object.keys(keys).sort().forEach(function (k) {
      var a = local ? local[k] : null, b = remote ? remote[k] : null;
      var win = a;
      if (!a) win = b;
      else if (b) {
        var am = Number(a.ms), bm = Number(b.ms);
        if (isFinite(bm) && bm > 0 && (!(am > 0) || bm < am)) win = b;
        else if (am === bm && a.date && b.date && String(b.date) < String(a.date)) win = b;
      }
      if (win) out[k] = { ms: Number(win.ms) || 0, date: win.date || '' };
      if (JSON.stringify(out[k] || null) !== JSON.stringify(a || null)) changed = true;
    });
    return { map: out, changed: changed };
  }
  function mergePassMaps(local, remote) {
    var out = {}, changed = false;
    var keys = {};
    Object.keys(local || {}).forEach(function (k) { keys[k] = 1; });
    Object.keys(remote || {}).forEach(function (k) { keys[k] = 1; });
    Object.keys(keys).sort().forEach(function (k) {
      var a = Number((local || {})[k]) || 0, b = Number((remote || {})[k]) || 0;
      var w = Math.max(a, b);
      if (w > 0) out[k] = w;
      if ((out[k] || 0) !== a) changed = true;
    });
    return { map: out, changed: changed };
  }
  function applyRemoteMerge(payload) {
    if (!payload || typeof payload !== 'object') return false;
    // v3.8: 전체 기록 초기화(clearedAt) — 더 나중에 초기화한 쪽이 이긴다.
    var rc = Number(payload.clearedAt || 0), lc = Number(S.clearedAt || 0);
    if (lc > rc) return false; // 이 기기가 나중에 초기화함 → 오래된 백업은 무시(다음 올리기에서 백업을 덮어쓴다)
    var wiped = false;
    if (rc > lc) {
      S.children.forEach(function (k) { var d = kidDataOf(k.id); d.history = {}; d.records = {}; d.passCounts = {}; d.daily = null; d.goalHits = 0; });
      S.clearedAt = rc; wiped = true;
    }
    // children 맵(아이 id 기준) — 구버전 페이로드(children 없음)는 맨 앞 아이의 기록으로 본다.
    var rchildren = {};
    if (payload.children && typeof payload.children === 'object' && !Array.isArray(payload.children)) {
      rchildren = payload.children;
    } else {
      var fid = S.children[0] ? S.children[0].id : 'k1';
      rchildren[fid] = { name: null, tone: null, updatedAt: 0, goalAt: 0, goalHits: 0,
                        history: payload.history || {}, records: payload.records || {}, passCounts: payload.passCounts || {} };
    }
    var changed = false;
    Object.keys(rchildren).sort().forEach(function (id) {
      var r = rchildren[id]; if (!r || typeof r !== 'object') return;
      var local = kidById(id);
      if (r.deleted === true) {
        // 삭제 표시가 로컬 메타보다 새로우면 아이를 목록에서 뺀다(마지막 한 명은 남긴다).
        var dAt = Number(r.deletedAt || r.updatedAt || 0);
        var lAt = local ? Number(kidDataOf(id).updatedAt || 0) : 0;
        if (local && dAt > lAt && S.children.length > 1) {
          S.children = S.children.filter(function (x) { return x.id !== id; });
          delete S.kidData[id];
          if (S.activeKidId === id) S.activeKidId = S.children[0].id;
          changed = true;
        }
        return;
      }
      if (!local) {
        // 다른 기기에서 만든 아이 — 이름·기록을 그대로 받아온다(activeKidId는 받지 않음).
        var nm = String(r.name == null ? '' : r.name).trim().slice(0, 12) || nextKidName();
        if (S.children.some(function (x) { return x.name === nm; })) {
          var base = nm; for (var ci2 = 2; ci2 < 50 && S.children.some(function (x) { return x.name === nm; }); ci2++) nm = base.slice(0, 9) + ' ' + ci2;
        }
        local = { id: id, name: nm, tone: (r.tone === 'orange' || r.tone === 'navy') ? r.tone : nextKidTone() };
        S.children.push(local); S.kidData[id] = emptyKidData();
        changed = true;
      } else {
        var dd = kidDataOf(id);
        var ru = Number(r.updatedAt || 0);
        if (r.name && String(r.name).trim() && ru > Number(dd.updatedAt || 0)) {
          var nm2 = String(r.name).trim().replace(/\s+/g, ' ').slice(0, 12);
          if (nm2 && nm2 !== local.name) { local.name = nm2; dd.updatedAt = ru; changed = true; }
          else if (nm2 === local.name) dd.updatedAt = Math.max(Number(dd.updatedAt || 0), ru);
        }
        if ((r.tone === 'orange' || r.tone === 'navy') && r.tone !== local.tone && ru > Number(dd.updatedAt || 0)) { local.tone = r.tone; changed = true; }
      }
      var d = kidDataOf(id);
      var rga = Number(r.goalAt || 0);
      if (rga > Number(d.goalAt || 0)) {
        var gs = Number(r.goalSec); if (isFinite(gs) && gs >= 0) { if (Number(d.goalSec) !== gs) changed = true; d.goalSec = gs; }
        d.goalAt = rga; changed = true;
      }
      var rgh = Math.floor(Number(r.goalHits) || 0);
      if (rgh > Number(d.goalHits || 0)) { d.goalHits = rgh; changed = true; }
      var mh = mergeHistoryMaps(d.history || {}, r.history || {});
      var mr = mergeRecordMaps(d.records || {}, r.records || {});
      var mp = mergePassMaps(d.passCounts || {}, r.passCounts || {});
      if (mh.changed) { d.history = mh.map; changed = true; }
      if (mr.changed) { d.records = mr.map; changed = true; }
      if (mp.changed) { d.passCounts = mp.map; changed = true; }
    });
    if (!S.activeKidId || !kidById(S.activeKidId)) S.activeKidId = S.children[0] ? S.children[0].id : '';
    if (!wiped && !changed) return false;
    save();
    return true;
  }
  function refreshAfterSync(changed) {
    if (!changed) return;
    if (S.mode === 'parent') {
      if ($('#screenParent')) renderParent();
      return;
    }
    if (S.mode !== 'kid') return;
    if (!$('#screenKid') || $('#screenKid .ksmall')) return;
    if (kid.phase === 'solve') return; // 풀이 중에는 화면을 가만히 둔다 (다음 화면부터 반영)
    if (kid.calOpen) { renderKidCalendar(); return; }
    if (kid.phase === 'result' && (kid.res || (S.daily && S.daily.results.length))) {
      if (kid.res) renderKidResult(); else { var keep = calView; enterKidView(); calView = keep; }
    } else {
      renderKidReady();
    }
  }

  // --- 전체 동기화: 내려받아 병합 → 필요하면 올리기 ---
  async function syncFull(quiet) {
    if (syncBusy) return { ok: false, busy: true };
    if (!syncReady()) return { ok: false, error: 'not_ready' };
    syncBusy = true;
    try {
      var remote = await syncFetchRemote();
      var changed = remote ? applyRemoteMerge(remote.payload) : false;
      if (changed) refreshAfterSync(true);
      var merged = syncPayload();
      var remoteCore = remote ? syncCoreSnap(remote.payload) : null;
      var needPush = !remote || syncStable(remoteCore) !== syncStable(syncCoreSnap(merged));
      var res = null;
      if (needPush) res = await syncPushRemote(merged, remote);
      var upd = { sig: syncSig(), lastAt: new Date().toISOString(), lastSummary: syncSummary() };
      if (res) { if (res.rev) upd.lastRev = res.rev; if (res.fileName) upd.lastFileName = res.fileName; }
      syncWrite(upd);
      syncShow('동기화됨 · ' + syncSummary() + ' · ' + syncFmt(upd.lastAt), false);
      if (!quiet) showToast('☁️ 동기화했어요 · ' + syncSummary());
      syncLastPullAt = Date.now();
      return { ok: true, pushed: needPush, changed: changed };
    } catch (e) {
      syncShow('동기화 실패 · ' + syncFailMsg(e), true);
      if (!quiet) showToast('동기화 실패 · ' + syncFailMsg(e));
      return { ok: false, error: syncFailMsg(e) };
    } finally { syncBusy = false; }
  }
  async function syncPullMerge(quiet) {
    if (syncBusy) return { ok: false, busy: true };
    if (!syncReady()) return { ok: false, error: 'not_ready' };
    syncBusy = true;
    try {
      var remote = await syncFetchRemote();
      if (!remote) {
        if (!quiet) { showToast('내려받을 백업이 아직 없어요'); }
        syncShow('백업이 아직 없어요', false);
        return { ok: true, empty: true };
      }
      var changed = applyRemoteMerge(remote.payload);
      if (changed) refreshAfterSync(true);
      var upd = { sig: syncSig(), lastAt: new Date().toISOString(), lastSummary: syncSummary() };
      if (remote.rev) upd.lastRev = remote.rev;
      if (remote.fileName) upd.lastFileName = remote.fileName;
      syncWrite(upd);
      syncShow('불러오기 완료 · ' + syncSummary(), false);
      if (!quiet) showToast(changed ? '백업을 합쳤어요 · ' + syncSummary() : '이미 최신 기록이에요');
      return { ok: true, changed: changed };
    } catch (e) {
      syncShow('불러오기 실패 · ' + syncFailMsg(e), true);
      if (!quiet) showToast('불러오기 실패 · ' + syncFailMsg(e));
      return { ok: false, error: syncFailMsg(e) };
    } finally { syncBusy = false; }
  }
  // 기록이 바뀌면 2초 디바운스 뒤 자동 동기화(내려받아 병합 → 올리기)
  function syncTouch() {
    if (!syncReady()) return;
    if (syncSig() === String(syncGet().sig || '')) return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(function () { syncTimer = 0; syncFull(true); }, SYNC_DELAY);
  }
  // 앱 열기 · 다시 포커스 · 홈 화면으로 복귀할 때 내려받기·병합
  function syncAutoPull() {
    if (!syncReady() || syncBusy) return;
    var now = Date.now(); if (now - syncLastPullAt < 4000) return;
    syncLastPullAt = now;
    syncFull(true);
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
    else if ('.' === e.key || '/' === e.key || ',' === e.key || ':' === e.key) { var ex = MD.extraKeys(p.ans); if (ex.indexOf(e.key) >= 0 || (e.key === '.' && document.querySelector('#kDotClear .dotkey'))) { kidPress(e.key); e.preventDefault(); } }
  });
  window.addEventListener('resize', function () {
    if (kid.phase === 'solve') { var e = kid.entries[kid.cur]; if (e && e.ui === 'vgrid') updateVLine(); if (e && e.ui === 'vdiv') updateVDivLayout(kid.problems[kid.cur], e); fitProbWidth(); }
    ensureKidLayout();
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
  window.addEventListener('orientationchange', function () { syncAppHeight(); ensureKidLayout(); setTimeout(function () { syncAppHeight(); ensureKidLayout(); }, 150); setTimeout(function () { syncAppHeight(); ensureKidLayout(); }, 450); });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', function () { syncAppHeight(); ensureKidLayout(); });
    window.visualViewport.addEventListener('scroll', syncAppHeight);
  }
  // v3.10: 보호자 모드 날짜 변경 시 자동 새 문제지 — 마지막 문제지 날짜(codeDate)와 오늘이 다르면
  //        어제 문제지 번호를 그대로 쓰지 않고 오늘 새 번호를 뽑아 codeDate를 오늘로 갱신한다.
  //        (#문제지번호로 직접 불러온 loadCode는 그 순간 codeDate를 오늘로 두어 유지하고, 새 문제지·단계 선택은 오늘 날짜로 갱신)
  function refreshCodeIfDateChanged() {
    var td = todayStr();
    if (S.codeDate === td) return false;
    S.code = MD.makeCode(S.ci);
    S.codeDate = td;
    wsCache = {};
    save();
    if (S.mode === 'parent') { try { render(); } catch (e) { } }
    else { try { updatePrintSheet(); } catch (e) { } }
    return true;
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { refreshCodeIfDateChanged(); syncAppHeight(); ensureKidLayout(); syncAutoPull(); } });
  window.addEventListener('focus', function () { refreshCodeIfDateChanged(); syncAutoPull(); });
  window.addEventListener('pageshow', function () { refreshCodeIfDateChanged(); syncAppHeight(); ensureKidLayout(); syncAutoPull(); });
  window.addEventListener('load', function () { refreshCodeIfDateChanged(); syncAppHeight(); ensureKidLayout(); syncAutoPull(); });

  window.MDApp = {
    go: function (ci) { stopKidTimer(); S.mode = 'parent'; S.ci = ci; S.code = MD.makeCode(ci); S.codeDate = todayStr(); S.view = 'worksheet'; save(); render(); },
    kid: function (ci) { stopKidTimer(); S.mode = 'kid'; S.ci = ci; S.code = MD.makeCode(ci); S.codeDate = todayStr(); save(); kid.phase = 'ready'; kid.res = null; kid.problems = []; kid.entries = []; kid.penDrafts = {}; kid.penCur = null; kid.calOpen = false; S.daily = null; resetCalView(); render(); },
    start: function () { if (kid.phase === 'ready') startAttempt(); },
    list: function () { return FLAT.map(function (f) { return f.ci + '|' + f.grade + '-' + f.sem + '-' + f.ch + '-' + f.no + '|' + f.title + '|' + f.gen; }); },
    prep: function (ci) { S.ci = ci; S.code = MD.makeCode(ci); S.codeDate = todayStr(); save(); updatePrintSheet(); },
    answerHTML: function (ci) { var st = stepByCi(ci); var ps = MD.genWorksheet(st.gen, 'PREVIEW' + ci, st.p); return ps.map(function (p) { return answeredProblemHTML(p); }).join('\n'); },
    kidInfo: function () {
      function plainOf(a) {
        if (!a) return '';
        function ff(f) { if (f.d === 1) return String(f.n); if (f.n > f.d) return Math.floor(f.n / f.d) + ' ' + (f.n % f.d) + '/' + f.d; return f.n + '/' + f.d; }
        if (a.k === 'num') return ff(a.f);
        if (a.k === 'custom' && a.ui && a.ui.kind === 'pct') return String(a.html || '');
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
    find: function (q) { return FLAT.filter(function (f) { return f.title.indexOf(q) >= 0; }).map(function (f) { return f.ci; }); },
    data: function () { return JSON.parse(JSON.stringify(S)); },
    sync: function () {
      return { ready: syncReady, get: syncGet, write: syncWrite, check: syncCheck, full: syncFull, pull: syncPullMerge, merge: applyRemoteMerge, payload: syncPayload, touch: syncTouch, sig: syncSig, autoPull: syncAutoPull };
    }
  };
  try { updatePrintSheet(); } catch (e) { }
  render();
  setTimeout(syncAutoPull, 600);
})();
