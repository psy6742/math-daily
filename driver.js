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

  function extraKeys(ans) {
    if (!ans) return [];
    switch (ans.k) {
      case 'num': return ['/', '.', ' '];
      case 'rem': return ['⋯', '.', ' '];
      case 'sym': return ['<', '>', '='];
      case 'series': return [',', '/', ' '];
      case 'ratio2': return [':', '/'];
      case 'time': return [':', '시', '분'];
      case 'custom': return ['/', '×', ',', ' '];
      case 'grid': return [];
      case 'clock': return [];
      default: return [];
    }
  }
  function placeholderFor(ans) {
    if (!ans) return '';
    switch (ans.k) {
      case 'num': return '/ · . 로 분수·소수 입력';
      case 'rem': return '몫 ⋯ 나머지';
      case 'sym': return '<, >, = 중 하나';
      case 'series': return '쉼표로 차례대로 (예: 4, 300)';
      case 'ratio2': return '예: 9 : 12';
      case 'time': return '예: 3시 30분';
      case 'clock': return '시계를 눌러 바늘을 맞추세요';
      case 'grid': return '100칸을 모두 채우세요';
      case 'custom': return (ans.hint || '식을 쓰세요');
      default: return '답을 입력하세요';
    }
  }

  // ---------- 빈칸 개수 확인 / 생성 ----------
  function blankCount(html) {
    var m = String(html).match(/<span class="blank[^"]*"[^>]*><\/span>/g);
    return m ? m.length : 0;
  }
  function validateProblem(p, spec) {
    if (!p || typeof p.html !== 'string') return false;
    if (/NaN|undefined|Infinity/.test(p.html)) return false;
    if (!p.ans || !p.ans.k) return false;
    if (p.kind !== 'grid' && p.kind !== 'clock' && blankCount(p.html) < 1) return false;
    return true;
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
