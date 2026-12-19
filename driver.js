/* 일일 연산 챌린지 v3 — 채점·문제지 번호·생성 드라이버 */
(function (global) {
  'use strict';
  var M = global.MD3;

  // ---------- 정규화 ----------
  function norm(s) {
    return String(s == null ? '' : s)
      .replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .replace(/[＜﹤〈]/g, '<').replace(/[＞﹥〉]/g, '>').replace(/[＝]/g, '=')
      .replace(/[，、]/g, ',').replace(/[：]/g, ':').replace(/[⋯…]/g, '⋯')
      .replace(/\.{2,}/g, '⋯').replace(/[×xX✕]/g, '×').replace(/[÷⁄]/g, '÷')
      .replace(/[−–—]/g, '-')
      .replace(/\s+/g, ' ').trim();
  }
  function splitNums(s) {
    return s.replace(/(mL|kg|cm|시간|분|초|L|g)/g, ' ')
      .split(/[,⋯:\s]+/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length; });
  }
  function parseNum(raw) { return M.parseNum(raw); }

  function checkAnswer(ans, raw) {
    if (!ans) return false;
    try {
      if (ans.k === 'grid') {
        if (!Array.isArray(raw)) return false;
        for (var r = 0; r < ans.rows.length; r++) {
          for (var c = 0; c < ans.rows[r].length; c++) {
            var got = raw[r] && raw[r][c];
            if (got === '' || got === null || got === undefined) return false;
            if (Number(String(got).trim()) !== ans.rows[r][c]) return false;
          }
        }
        return true;
      }
      if (ans.k === 'clock') {
        if (!raw || typeof raw !== 'object') return false;
        return Number(raw.h) === ans.h && Number(raw.m) === ans.m;
      }
      var s = norm(raw);
      if (!s) return false;
      if (ans.k === 'custom') return !!ans.check(s);
      if (ans.k === 'num') { var f = parseNum(s); return f ? (f.n === ans.f.n && f.d === ans.f.d) : false; }
      if (ans.k === 'unit') return checkUnitAnswer(s, ans);
      if (ans.k === 'rem') {
        var ps = splitNums(s);
        if (ps.length !== 2) return false;
        var q = parseNum(ps[0]), rr = parseNum(ps[1]);
        return q && rr && q.n === ans.q.n && q.d === ans.q.d && rr.n === ans.r.n && rr.d === ans.r.d;
      }
      if (ans.k === 'sym') { return s.replace(/\s/g, '') === ans.v; }
      if (ans.k === 'series') {
        var arr = splitNums(s);
        if (arr.length !== ans.items.length) return false;
        for (var i = 0; i < arr.length; i++) {
          var fi = parseNum(arr[i]);
          if (!fi) return false;
          if (!(fi.n === ans.items[i].n && fi.d === ans.items[i].d)) return false;
        }
        return true;
      }
      if (ans.k === 'ratio2') {
        var rp = s.split(/[:,\s]+/).filter(function (x) { return x.length; });
        if (rp.length !== 2) return false;
        var a = parseNum(rp[0]), b = parseNum(rp[1]);
        return a && b && a.n === ans.items[0].n && a.d === ans.items[0].d && b.n === ans.items[1].n && b.d === ans.items[1].d;
      }
      if (ans.k === 'time') {
        var mm = s.match(/^(\d{1,2})\s*(?:시|:|,|\s)\s*(\d{1,2})\s*분?$/);
        if (mm) return +mm[1] === ans.h && +mm[2] === ans.m;
        var m1 = s.match(/^(\d{1,2})\s*시?$/);
        if (m1) return +m1[1] === ans.h && ans.m === 0;
        var m2 = s.match(/^(\d{1,2}):(\d{2})$/);
        if (m2) return +m2[1] === ans.h && +m2[2] === ans.m;
        return false;
      }
    } catch (e) { return false; }
    return false;
  }

  // 단위까지 답해야 하는 문제: 숫자마다 단위가 붙어야 하며, 단위가 없으면 오답
  var UNIT_ALIAS = { 'ml': 'mL', 'mL': 'mL', 'l': 'L', 'L': 'L', 'g': 'g', 'kg': 'kg', 'cm': 'cm', 'm': 'm', 'mm': 'mm', 'km': 'km', '시간': '시간', '분': '분', '초': '초', '일': '일', '개월': '개월', '년': '년' };
  function checkUnitAnswer(s, ans) {
    if (!ans || !ans.factors) return false;
    var str = String(s).replace(/\s+/g, '');
    if (!str) return false;
    var re = /(\d+(?:\.\d+)?)([A-Za-z가-힣]+)/g, m, total = 0, used = 0, covered = '';
    while ((m = re.exec(str))) {
      var u = UNIT_ALIAS[m[2]] || m[2];
      if (!(u in ans.factors)) return false;
      var val = parseNum(m[1]); if (!val) return false;
      total += (val.n / val.d) * ans.factors[u];
      used++; covered += m[0];
    }
    if (!used) return false; // 단위 미입력 → 오답
    if (covered !== str) return false;
    var t = ans.total;
    return Math.abs(total - t.n / t.d) < 1e-6;
  }
  // v3.6: 답에 실제로 필요한 기호만 돌려준다 — 불필요한 '/'·빈칸(␣) 버튼 제거.
  //   num   : 소수점(.)이 답에 있을 때만 '.'
  //   rem   : '⋯' (+ 소수 답이면 '.')
  //   series: 쉼표, 분수가 섞인 답이면 '/' , 소수 답이면 '.'
  //   ratio2: ':'  /  time: ':', '시', '분'  /  custom: 답 문자열에 들어 있는 '/'·'×'·','·'.'
  function extraKeys(ans) {
    if (!ans) return [];
    var html = String(ans.html == null ? '' : ans.html);
    var hasDot = html.indexOf('.') >= 0;
    switch (ans.k) {
      case 'num': return hasDot ? ['.'] : [];
      case 'rem': { var rr = ['⋯']; if (hasDot) rr.push('.'); return rr; }
      case 'sym': return ['<', '>', '='];
      case 'series': {
        var s = [];
        if (html.indexOf(',') >= 0) s.push(',');
        // 분수 모양으로 답하는 문제(예: 비율을 분수·소수로)에서만 '/'
        if (/class="(?:fr|mx)"/.test(html)) s.push('/');
        if (hasDot) s.push('.');
        return s;
      }
      case 'ratio2': return [':'];
      case 'time': return [':', '시', '분'];
      case 'custom': {
        var c = [];
        if (html.indexOf('/') >= 0) c.push('/');
        if (html.indexOf('×') >= 0) c.push('×');
        if (html.indexOf(',') >= 0) c.push(',');
        if (hasDot) c.push('.');
        return c;
      }
      case 'unit': return [];
      case 'grid': return [];
      case 'clock': return [];
      default: return [];
    }
  }
  function placeholderFor(ans) {
    if (!ans) return '';
    switch (ans.k) {
      case 'num': return '답을 숫자로 쓰세요';
      case 'rem': return '몫 ⋯ 나머지';
      case 'sym': return '<, >, = 중 하나를 고르세요';
      case 'series': return '쉼표로 차례대로 쓰세요';
      case 'ratio2': return '비를 : 로 쓰세요';
      case 'time': return '시와 분을 쓰세요';
      case 'clock': return '시계를 눌러 바늘을 맞추세요';
      case 'grid': return '100칸을 모두 채우세요';
      case 'unit': return '숫자와 단위 버튼으로 답을 쓰세요';
      case 'custom': return '답을 쓰세요';
      default: return '답을 입력하세요';
    }
  }

  // ---------- 빈칸 개수 확인 / 생성 ----------
  function blankCount(html) {
    var h = String(html);
    var m = h.match(/<span class="blank[^"]*"[^>]*><\/span>/g);
    var n = m ? m.length : 0;
    var f = h.match(/<span class="fracslot"[^>]*><\/span>/g);
    if (f) n += f.length;
    var v = h.match(/<span class="vdivslot"[^>]*><\/span>/g);
    if (v) n += v.length;
    return n;
  }
  function validateProblem(p, spec) {
    if (!p || typeof p.html !== 'string') return false;
    if (/NaN|undefined|Infinity/.test(p.html)) return false;
    if (!p.ans || !p.ans.k) return false;
    var bc = blankCount(p.html);
    if (p.kind !== 'grid' && p.kind !== 'clock' && bc < 1) return false;
    var ui = p.ans.ui;
    if (ui && ui.kind === 'boxes') {
      var need = (ui.n != null) ? ui.n : (p.ans.parts ? p.ans.parts.length : null);
      if (need != null && bc !== need) return false;
    }
    if (ui && ui.kind === 'fracs') {
      var needF = (ui.n != null) ? ui.n : (p.ans.parts ? p.ans.parts.length : null);
      if (needF != null && bc !== needF) return false;
    }
    return true;
  }
  // v3.7: 답이 자연수일 수도 분수·대분수일 수도 있는 분수 연산 단계 — 처음에는 네모 1칸(fracflex),
  // 아이가 숫자판 위 '분수 / 대분수' 버튼으로 칸 형태를 직접 바꿔 입력한다 (힌트 방지).
  // v3.8: 모든 학년의 '분수 답이 있는 연산 문제'로 확대 통일 — 구조상 분수 칸이 고정인 유형(fracs·boxes 등
  //   이미 ui가 정해진 구슬 분수·크기가 같은 분수·통분·표 안 분수)만 예외다.
  var FLEX_GENS = { faddsame: 1, fmixed: 1, fmixedSimple: 1, faddunlike: 1, natdivfrac: 1, fdiv: 1 };
  function applyAnsUI(key, pr, spec) {
    if (!pr || !pr.ans) return;
    var a = pr.ans;
    if (a.ui) return;
    if (a.k !== 'num') return;
    if (FLEX_GENS[key] || key === 'fmul') { a.ui = { kind: 'fracflex' }; return; }
    if (a.f && a.f.d > 1 && /class="(?:fr|mx)"/.test(String(a.html || ''))) { a.ui = { kind: 'fracflex' }; return; }
  }
  function genWorksheet(key, seedStr, spec) {
    var gen = global.GENS3[key];
    if (!gen) throw new Error('no generator ' + key);
    var rng = M.makeRng(String(seedStr) + ':' + key);
    var p = spec || {};
    var out = {}, tries = 0;
    var want = (key === 'grid100') ? 1 : 10;
    while (Object.keys(out).length < want && tries < 4000) {
      tries++;
      var pr;
      try { pr = gen(rng, p); } catch (e) { pr = null; }
      if (!validateProblem(pr, spec)) continue;
      applyAnsUI(key, pr, spec);
      var k = pr.html + '||' + (pr.ans && pr.ans.html);
      if (out[k]) continue;
      out[k] = pr;
    }
    var list = Object.keys(out).map(function (k) { return out[k]; });
    if (list.length < want) throw new Error('could not generate ' + want + ' for ' + key + ' (' + list.length + ')');
    return list;
  }

  // ---------- 문제지 번호 (# + 7자) ----------
  var ALPHA = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  function stepCode(ci) {
    var n = ci % 1296;
    return ALPHA[Math.floor(n / 36)] + ALPHA[n % 36];
  }
  function decodeStepCode(s) { return ALPHA.indexOf(s[0]) * 36 + ALPHA.indexOf(s[1]); }
  function randChars(n) {
    var out = '';
    if (global.crypto && global.crypto.getRandomValues) {
      var a = new Uint8Array(n); global.crypto.getRandomValues(a);
      for (var i = 0; i < n; i++) out += ALPHA[a[i] % 36];
    } else { for (var j = 0; j < n; j++) out += ALPHA[Math.floor(Math.random() * 36)]; }
    return out;
  }
  function makeCode(ci) { return stepCode(ci) + randChars(5); }
  function parseCode(code) {
    var c = String(code || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    if (c.length !== 7) return null;
    return { code: c, ci: decodeStepCode(c.slice(0, 2)) };
  }

  M.checkAnswer = checkAnswer;
  M.extraKeys = extraKeys;
  M.placeholderFor = placeholderFor;
  M.genWorksheet = genWorksheet;
  M.makeCode = makeCode;
  M.parseCode = parseCode;
  M.blankCount = blankCount;
  global.MathDaily = M;
})(typeof window !== 'undefined' ? window : globalThis);
