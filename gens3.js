/* 일일 연산 챌린지 v3 — 확장·대체 생성기 (분수 도형·몫을 분수로·혼합계산·단위 세로셈) */
(function (global) {
  'use strict';
  var M = global.MD3, G = global.GENS3;
  var ri = M.ri, pick = M.pick, F = M.F, BL = M.BL, E = M.E, esc = M.esc, frac = M.frac;
  var A_num = M.A_num, A_series = M.A_series, P = M.P, intP = M.intP, A_custom = M.A_custom;
  function retry(rng, fn, n) { n = n || 900; for (var i = 0; i < n; i++) { var r = fn(); if (r !== null && r !== undefined && r !== false) return r; } throw new Error('retry'); }
  function fAdd(a, b) { return F(a.n * b.d + b.n * a.d, a.d * b.d); }
  function fSub(a, b) { return F(a.n * b.d - b.n * a.d, a.d * b.d); }
  function fMul(a, b) { return F(a.n * b.n, a.d * b.d); }
  function fDiv(a, b) { return F(a.n * b.d, a.d * b.n); }
  function fMix(a) { if (a.d === 1) return String(a.n); if (a.n < a.d) return a.n + '/' + a.d; return Math.floor(a.n / a.d) + ' ' + (a.n % a.d) + '/' + a.d; }

  // 자연수 ÷ 자연수 (몫을 기약분수·대분수로)
  G.natdivfrac = function (rng, p) {
    return retry(rng, function () {
      var b = ri(rng, 4, 20), a = ri(rng, 2, 30);
      if (a % b === 0) return null;
      var f = F(a, b);
      return P(E(a + ' ÷ ' + b + ' = □'), A_num(f, frac(f)), a + ' ÷ ' + b + ' = ' + a + '/' + b + (f.d !== b ? ' = ' + frac(f) : ''));
    });
  };

  // v3.8: 6-2 1. 분수의 나눗셈 — 분모가 십의 자리 수(10~99)까지도 나오게 상향
  function upDen(rng) { var r = rng(); if (r < 0.5) return ri(rng, 2, 9); if (r < 0.85) return ri(rng, 10, 30); return ri(rng, 31, 99); }
  function mixDen(rng) { return rng() < 0.55 ? ri(rng, 2, 9) : ri(rng, 10, 30); }
  // 분수의 나눗셈 (6-1·6-2)
  G.fdiv = function (rng, p) {
    var t = p.pat;
    if (t === 'fracbynat') {
      var d = ri(rng, 2, 9), n = ri(rng, 1, d - 1), k = ri(rng, 2, 6);
      var r = fDiv(F(n, d), F(k));
      return P(E(n + '/' + d + ' ÷ ' + k + ' = □'), A_num(r, frac(r)), n + '/' + d + ' ÷ ' + k + ' = ' + n + '/' + d + ' × 1/' + k + ' = ' + frac(r));
    }
    if (t === 'impbynat') {
      var d2 = ri(rng, 2, 9), n2 = ri(rng, d2 + 1, d2 * 2 - 1), k2 = ri(rng, 2, 5);
      var r2 = fDiv(F(n2, d2), F(k2));
      return P(E(n2 + '/' + d2 + ' ÷ ' + k2 + ' = □'), A_num(r2, frac(r2)), n2 + '/' + d2 + ' ÷ ' + k2 + ' = ' + n2 + '/' + d2 + ' × 1/' + k2 + ' = ' + fMix(r2));
    }
    if (t === 'mixbynat') {
      var d3 = ri(rng, 2, 9), w3 = ri(rng, 1, 3), n3 = ri(rng, 1, d3 - 1), k3 = ri(rng, 2, 5);
      var X = F(w3 * d3 + n3, d3), r3 = fDiv(X, F(k3));
      return P(E(fMix(X) + ' ÷ ' + k3 + ' = □'), A_num(r3, frac(r3)), fMix(X) + ' ÷ ' + k3 + ' = ' + frac(X) + ' × 1/' + k3 + ' = ' + fMix(r3));
    }
    if (t === 'natbyunit') {
      var k4 = ri(rng, 2, 8), d4 = upDen(rng);
      var r4 = F(k4 * d4);
      return P(E(k4 + ' ÷ 1/' + d4 + ' = □'), A_num(r4, String(r4.n)), k4 + ' ÷ 1/' + d4 + ' = ' + k4 + ' × ' + d4 + ' = ' + r4.n);
    }
    if (t === 'natbyfrac') {
      var k5 = ri(rng, 2, 8), d5 = upDen(rng), n5 = ri(rng, 2, d5 - 1);
      var r5 = fDiv(F(k5), F(n5, d5));
      return P(E(k5 + ' ÷ ' + n5 + '/' + d5 + ' = □'), A_num(r5, frac(r5)), k5 + ' ÷ ' + n5 + '/' + d5 + ' = ' + k5 + ' × ' + d5 + '/' + n5 + ' = ' + fMix(r5));
    }
    if (t === 'samdenunit') {
      var d6 = upDen(rng), n6 = ri(rng, 2, d6 - 1);
      var r6 = F(n6);
      return P(E(n6 + '/' + d6 + ' ÷ 1/' + d6 + ' = □'), A_num(r6, String(n6)), n6 + '/' + d6 + ' ÷ 1/' + d6 + ' = ' + n6 + '/' + d6 + ' × ' + d6 + ' = ' + n6);
    }
    if (t === 'samden') {
      var d7 = upDen(rng), n7 = ri(rng, 2, d7 - 1), m7 = ri(rng, 1, n7 - 1);
      var r7 = fDiv(F(n7, d7), F(m7, d7));
      return P(E(n7 + '/' + d7 + ' ÷ ' + m7 + '/' + d7 + ' = □'), A_num(r7, frac(r7)), n7 + '/' + d7 + ' ÷ ' + m7 + '/' + d7 + ' = ' + n7 + ' ÷ ' + m7 + ' = ' + frac(r7));
    }
    if (t === 'difden') {
      return retry(rng, function () {
        var a1 = upDen(rng), b1 = ri(rng, 1, a1 - 1), a2 = upDen(rng), b2 = ri(rng, 1, a2 - 1);
        if (a1 === a2) return null;
        var r8 = fDiv(F(b1, a1), F(b2, a2));
        if (r8.n > 999 || r8.d > 999) return null; // 답의 분자·분모 세 자리 이하 (입력 칸 3자리)
        return P(E(b1 + '/' + a1 + ' ÷ ' + b2 + '/' + a2 + ' = □'), A_num(r8, frac(r8)), b1 + '/' + a1 + ' ÷ ' + b2 + '/' + a2 + ' = ' + b1 + '/' + a1 + ' × ' + a2 + '/' + b2 + ' = ' + fMix(r8));
      });
    }
    // mixed
    return retry(rng, function () {
      var d9 = mixDen(rng), w9 = ri(rng, 1, 3), n9 = ri(rng, 1, d9 - 1), d10 = mixDen(rng), n10 = ri(rng, 1, d10 - 1), w10 = ri(rng, 1, 2);
      var Aa = F(w9 * d9 + n9, d9), Bb = F(w10 * d10 + n10, d10), r9 = fDiv(Aa, Bb);
      if (r9.n > 999 || r9.d > 999) return null;
      return P(E(fMix(Aa) + ' ÷ ' + fMix(Bb) + ' = □'), A_num(r9, frac(r9)), fMix(Aa) + ' ÷ ' + fMix(Bb) + ' = ' + frac(Aa) + ' × ' + frac(F(Bb.d, Bb.n)) + ' = ' + fMix(r9));
    });
  };

  // 나눗셈 기초 (똑같이 묶어 덜어내기) — 덜어내는 식(위 카드) → ↓ → a ÷ □ = □ (v3.5 화살표 2단 틀)
  G.divShare = function (rng, p) {
    return retry(rng, function () {
      var b = ri(rng, 2, 9), q = ri(rng, 2, 8), a = b * q;
      if (a > 81) return null;
      var sub = String(a);
      for (var i = 0; i < q; i++) sub += ' - ' + b;
      sub += ' = 0';
      var ans = A_series([F(b), F(q)], b + ', ' + q, true, '');
      ans.ui = { kind: 'boxes', max: [1, 1], need: [0, 1], join: 'comma' };
      ans.parts = [String(b), String(q)];
      var html = M.arrowFig(sub, [a + ' ÷ □ = □'], true); // v3.11: ↓만 남기고 → 제거
      return P(html, ans, sub + ' → ' + a + ' ÷ ' + b + ' = ' + q);
    });
  };

  // 소수 알아보기 (0.1이 몇 개) — 3-1 readCount는 그대로, v3.7에서 readCount3(4-2)·rel(4-2 두 빈칸) 추가
  function decScaledStr(m, places) { // m / 10^places 를 소수 문자열로 (끝의 0은 지운다)
    var neg = m < 0; m = Math.abs(m);
    var s = String(m);
    while (s.length <= places) s = '0' + s;
    var ip = s.slice(0, s.length - places), fp = places > 0 ? s.slice(s.length - places).replace(/0+$/, '') : '';
    return (neg ? '-' : '') + (fp ? ip + '.' + fp : ip);
  }
  function josaEun(word) { // 받침이 있으면 '은', 없으면 '는' (숫자 읽기: 1 일·2 이·3 삼·4 사·5 오·6 육·7 칠·8 팔·9 구·0 영)
    var s = String(word), last = s[s.length - 1];
    if (isNaN(Number(last))) { var c = s.charCodeAt(s.length - 1); return (c >= 0xAC00 && c <= 0xD7A3 && ((c - 0xAC00) % 28 !== 0)) ? '은' : '는'; }
    return (last === '2' || last === '4' || last === '5' || last === '9') ? '는' : '은';
  }
  var baseDecBasic = G.decBasic;
  G.decBasic = function (rng, p) {
    if (p.mode === 'rel') {
      // 4-2 3) 소수 사이의 관계 (v3.7): 한 문제에 두 빈칸 — "26의 1/10배는 ( )이고, 1/100배는 ( )입니다."
      var kind = ri(rng, 1, 3); // 1: 정수 ÷10·÷100, 2: 소수 ÷10·÷100, 3: 소수 ×10·×100
      var baseStr, a1, a2;
      if (kind === 1) {
        var B = ri(rng, 11, 99); if (B % 10 === 0) return null;
        var m1 = F(B, 1);
        baseStr = String(B);
        a1 = decScaledStr(B, 1); a2 = decScaledStr(B, 2);
        var html1 = '<span class="eq relq"><span class="relcl">' + E(baseStr + '의 1/10배는 □이고,') + '</span> <span class="relcl">' + E('1/100배는 □입니다.') + '</span></span>';
        var ans1 = M.A_series([M.parseNum(a1), M.parseNum(a2)], a1 + ', ' + a2, true);
        ans1.ui = { kind: 'boxes', n: 2, max: [5, 5], need: [0, 1], join: 'comma' };
        ans1.parts = [a1, a2];
        return P(html1, ans1, baseStr + ' ÷ 10 = ' + a1 + ', ' + baseStr + ' ÷ 100 = ' + a2);
      }
      if (kind === 2) {
        var M1 = ri(rng, 11, 99); // 예: 10.6 (1자리 소수)
        baseStr = decScaledStr(M1, 1);
        a1 = decScaledStr(M1, 2); a2 = decScaledStr(M1, 3);
        var html2 = '<span class="eq relq"><span class="relcl">' + E(baseStr + '의 1/10배는 □이고,') + '</span> <span class="relcl">' + E('1/100배는 □입니다.') + '</span></span>';
        var ans2 = M.A_series([M.parseNum(a1), M.parseNum(a2)], a1 + ', ' + a2, true);
        ans2.ui = { kind: 'boxes', n: 2, max: [5, 5], need: [0, 1], join: 'comma' };
        ans2.parts = [a1, a2];
        return P(html2, ans2, baseStr + ' ÷ 10 = ' + a1 + ', ' + baseStr + ' ÷ 100 = ' + a2);
      }
      var pl = rng() < 0.5 ? 2 : 3;
      var M2 = ri(rng, 1, Math.pow(10, pl) - 1);
      if (String(M2).length > pl) return null;
      baseStr = decScaledStr(M2, pl);
      if (baseStr.indexOf('.') < 0) return null;
      // ×10: 소수점 한 칸 오른쪽, ×100: 두 칸 오른쪽
      a1 = decScaledStr(M2, pl - 1); a2 = pl - 2 >= 0 ? decScaledStr(M2, pl - 2) : String(M2 * Math.pow(10, 2 - pl));
      if (a1 === baseStr) return null;
      var html3 = '<span class="eq relq"><span class="relcl">' + E(baseStr + '의 10배는 □이고,') + '</span> <span class="relcl">' + E('100배는 □입니다.') + '</span></span>';
      var ans3 = M.A_series([M.parseNum(a1), M.parseNum(a2)], a1 + ', ' + a2, true);
      ans3.ui = { kind: 'boxes', n: 2, max: [5, 5], need: [0, 1], join: 'comma' };
      ans3.parts = [a1, a2];
      return P(html3, ans3, baseStr + ' × 10 = ' + a1 + ', ' + baseStr + ' × 100 = ' + a2);
    }
    if (p.mode === 'readCount3') {
      // 4-2 1) 소수 알아보기 (v3.7): 0.1·0.01·0.001을 섞어 두 가지 문장 형태로
      var k = ri(rng, 1, 3);
      var n = k === 1 ? ri(rng, 2, 99) : ri(rng, 11, 99);
      if (k === 1 && n % 10 === 0) return null;
      var unitStr = k === 1 ? '0.1' : (k === 2 ? '0.01' : '0.001');
      var valStr = decScaledStr(n, k);
      if (k > 1 && valStr.indexOf('.') < 0) return null;
      if (rng() < 0.5) {
        // 0.047은 0.001이 ( )개인 수입니다.
        var h1 = '<span class="dectext"><span class="dtq">' + valStr + josaEun(valStr) + ' ' + unitStr + '이</span><span class="blank qblank"></span><span class="dtq">개인 수입니다.</span></span>';
        return P(h1, A_num(F(n), String(n)), valStr + ' ÷ ' + unitStr + ' = ' + n);
      }
      // 0.001이 50개인 수는 ( )입니다.
      var h2 = '<span class="dectext"><span class="dtq">' + unitStr + '이 ' + n + '개인 수는</span><span class="blank qblank"></span><span class="dtq">입니다.</span></span>';
      return P(h2, A_num(M.parseNum(valStr), valStr), unitStr + ' × ' + n + ' = ' + valStr);
    }
    if (p.mode === 'readCount') {
      // 3-1 6단원 4) 소수 알아보기: 소수 첫째 자리(0.1)만, 두 가지 문장 형태를 랜덤하게
      var cnt = ri(rng, 1, 99);
      var vStr = (cnt % 10 === 0) ? String(cnt / 10) : (cnt / 10).toFixed(1);
      var f = F(cnt, 10);
      if (rng() < 0.5) {
        var html1 = '<span class="dectext"><span class="dtq">0.1이 ' + cnt + '개인 수는</span><span class="blank qblank"></span><span class="dtq">입니다.</span></span>';
        return P(html1, A_num(f, vStr), '0.1 × ' + cnt + ' = ' + vStr);
      }
      var last = cnt % 10;
      var josa = (last === 2 || last === 4 || last === 5 || last === 9) ? '는' : '은';
      var html2 = '<span class="dectext"><span class="dtq">' + vStr + josa + ' 0.1이</span><span class="blank qblank"></span><span class="dtq">개인 수입니다.</span></span>';
      return P(html2, A_num(F(cnt), String(cnt)), vStr + ' ÷ 0.1 = ' + cnt);
    }
    return baseDecBasic(rng, p);
  };

  // 가분수 ↔ 대분수 (양방향)
  var baseImp = G.improper;
  G.improper = function (rng, p) {
    if (p.mode === 'both') return baseImp(rng, { mode: rng() < 0.5 ? 'toMixed' : 'toImproper' });
    return baseImp(rng, p);
  };

  // 10×10칸 — 두 자리 수 뺄셈 표
  var baseGrid = G.grid100;
  G.grid100 = function (rng, p) {
    if (p.head !== 'subtwo') return baseGrid(rng, p);
    var cols = [], rows = [];
    while (cols.length < 10) { var v = ri(rng, 31, 99); if (cols.indexOf(v) < 0) cols.push(v); }
    while (rows.length < 10) { var w = ri(rng, 1, 29); if (rows.indexOf(w) < 0) rows.push(w); }
    cols = M.shuffle(rng, cols); rows = M.shuffle(rng, rows);
    var vals = [], html = '<table class="g100"><thead><tr><th class="corner">−</th>';
    cols.forEach(function (c) { html += '<th>' + c + '</th>'; });
    html += '</tr></thead><tbody>';
    rows.forEach(function (r) {
      html += '<tr><th>' + r + '</th>';
      var rv = [];
      cols.forEach(function (c) { var v = c - r; rv.push(v); html += '<td data-v="' + v + '"></td>'; });
      vals.push(rv); html += '</tr>';
    });
    html += '</tbody></table>';
    var ans = M.A_grid(vals); ans.html = '100칸';
    return P(html, ans, '뺄셈 표 100칸', 'grid');
  };

  // ---- 혼합계산 (템플릿 기반) ----
  function evalTok(tk) { // tk: 배열. 정수·음수 불가 규칙
    var i = 0, bad = false;
    function peek() { return tk[i]; }
    function expr() {
      var v = term();
      while (peek() === '+' || peek() === '-') { var op = tk[i++], r = term(); if (v === null || r === null) return null; v = op === '+' ? v + r : v - r; if (v < 0 || v !== Math.round(v)) { bad = true; return null; } }
      return v;
    }
    function term() {
      var v = factor();
      while (peek() === '×' || peek() === '÷') { var op = tk[i++], r = factor(); if (v === null || r === null) return null; if (op === '×') { if (v * r > 100000) { bad = true; return null; } v = v * r; } else { if (r === 0 || v % r !== 0) { bad = true; return null; } v = v / r; } if (v < 0 || v !== Math.round(v)) { bad = true; return null; } }
      return v;
    }
    function factor() {
      var t = tk[i++];
      if (t === '(' || t === '{') { var close = t === '(' ? ')' : '}'; var v = expr(); if (tk[i++] !== close) return null; return v; }
      if (t === undefined) return null;
      var n = Number(t); return isNaN(n) ? null : n;
    }
    var v = expr();
    if (bad || v === null || i !== tk.length) return null;
    return v;
  }
  G.mixed = function (rng, p) {
    var tpl = p.tpl;
    return retry(rng, function () {
      var nums = [], need = (tpl.match(/\{\d\}/g) || []).length;
      for (var i = 0; i < need; i++) nums.push(ri(rng, 2, p.big ? 40 : 9));
      var s = tpl.replace(/\{(\d)\}/g, function (m, g) { return nums[+g]; });
      var tk = s.replace(/−/g, '-').replace(/\s+/g, ' ').match(/\d+|[+\-×÷(){}]/g);
      if (!tk) return null;
      var v = evalTok(tk);
      if (v === null || v <= 0) return null;
      return P(E(s + ' = □'), A_num(F(v), String(v)), s + ' = ' + v);
    });
  };

  // ---- 단위 합·차 (가로/세로 — 길이·시간은 해답 칸을 단위별로 쪼개고, 들이·무게는 단위 버튼 입력) ----
  G.unitsum = function (rng, p) {
    var kind = p.kind, op = p.op || '+', form = p.form || 'h';
    var opS = op === '+' ? '+' : '−';
    var ans, html, sol;
    if (kind === 'length') {
      // 2-2 3단원: 6m 50cm + 3m 10cm 꼴 (받아올림·받아내림 없음) — 해답은 □m □cm 로 쪼개 입력 (v3.5)
      return retry(rng, function () {
        var am = ri(rng, 1, 6), bm = ri(rng, 1, 3), ac, bc;
        if (op === '+') {
          ac = ri(rng, 11, 88); bc = ri(rng, 11, 88);
          if (ac + bc > 99) return null;
        } else {
          if (am <= bm) return null;
          ac = ri(rng, 22, 98); bc = ri(rng, 11, ac - 1); // cm 차 ≥ 1
        }
        var total = op === '+' ? (am * 100 + ac) + (bm * 100 + bc) : (am * 100 + ac) - (bm * 100 + bc);
        var rm = Math.floor(total / 100), rc = total % 100;
        if (rm < 1 || rm > 9 || rc < 1 || rc > 99) return null; // 초과 단위 금지 (cm 1~99)
        var aStr = am + 'm ' + ac + 'cm', bStr = bm + 'm ' + bc + 'cm';
        var ansHtml = rm + 'm ' + rc + 'cm';
        var body = form === 'v'
          ? '<span class="uvert"><span class="ur">' + aStr + '</span><span class="ur"><b>' + opS + '</b> ' + bStr + '</span><i class="uline"></i><span class="ur ans"><span class="blank ansblank"></span>m <span class="blank ansblank"></span>cm</span></span>'
          : '<span class="lunitsum"><span class="lgrp">' + aStr + ' <span class="uop">' + opS + '</span> ' + bStr + ' <span class="uop">=</span></span><span class="lans"><span class="blank qblank"></span><span class="ul">m</span> <span class="blank qblank"></span><span class="ul">cm</span></span></span>';
        var ans = M.A_unit(total, ['m', 'cm'], { 'm': 100, 'cm': 1 }, ansHtml);
        ans.ui = { kind: 'boxes', max: [2, 2], need: [0, 1], join: 'unit', units: ['m', 'cm'] };
        ans.parts = [String(rm), String(rc)];
        return P(body, ans, aStr + ' ' + opS + ' ' + bStr + ' = ' + ansHtml);
      });
    }
    if (kind === 'time') {
      // 3-1 5단원 4)·5) 시간의 합, 6)·7) 시간의 차 — ○시간 ○분 ○초, 해답은 □시간 □분 □초 로 쪼개 입력 (v3.5)
      // 초과 단위 금지: 분 1~59, 초 1~59 (해답도 분·초가 1~59가 되게)
      return retry(rng, function () {
        var h1 = ri(rng, 1, 4), h2 = ri(rng, 1, 4);
        var m1 = ri(rng, 1, 59), m2 = ri(rng, 1, 59);
        var s1 = ri(rng, 1, 59), s2 = ri(rng, 1, 59);
        var a1 = h1 * 3600 + m1 * 60 + s1, b1 = h2 * 3600 + m2 * 60 + s2;
        if (op === '+') { if (a1 + b1 > 9 * 3600) return null; }
        else if (a1 <= b1) return null;
        var tot = op === '+' ? a1 + b1 : a1 - b1;
        var rh = Math.floor(tot / 3600), rmv = Math.floor((tot % 3600) / 60), rs = tot % 60;
        if (rh < 1 || rh > 9 || rmv < 1 || rmv > 59 || rs < 1 || rs > 59) return null;
        var aStr = h1 + '시간 ' + m1 + '분 ' + s1 + '초', bStr = h2 + '시간 ' + m2 + '분 ' + s2 + '초';
        var ansHtml = rh + '시간 ' + rmv + '분 ' + rs + '초';
        var body = form === 'v'
          ? '<span class="uvert"><span class="ur">' + aStr + '</span><span class="ur"><b>' + opS + '</b> ' + bStr + '</span><i class="uline"></i><span class="ur ans"><span class="blank ansblank"></span>시간 <span class="blank ansblank"></span>분 <span class="blank ansblank"></span>초</span></span>'
          : '<span class="hunitsum"><span class="hgrp">' + E(aStr + ' ' + opS + ' ' + bStr) + '</span><span class="hgrp">' + E('=') + '<span class="blank qblank"></span>시간 <span class="blank qblank"></span>분 <span class="blank qblank"></span>초</span></span>';
        var ans = M.A_unit(tot, ['시간', '분', '초'], { '시간': 3600, '분': 60, '초': 1 }, ansHtml);
        ans.ui = { kind: 'boxes', max: [2, 2, 2], need: [0, 1, 2], join: 'unit', units: ['시간', '분', '초'] };
        ans.parts = [String(rh), String(rmv), String(rs)];
        return P(body, ans, aStr + ' ' + opS + ' ' + bStr + ' = ' + ansHtml);
      });
    }
    var baseMain = 1000;
    var unitMain = kind === 'vol' ? 'L' : 'kg';
    var unitSub = kind === 'vol' ? 'mL' : 'g';
    var factors = {}; factors[unitMain] = baseMain; factors[unitSub] = 1;
    return retry(rng, function () {
      // v3.7: 답 자리에 □L □mL / □kg □g 기호를 미리 넣는다 (2학년 □m □cm와 동일)
      var main1 = kind === 'vol' ? ri(rng, 1, 5) : ri(rng, 1, 4);
      var main2 = kind === 'vol' ? ri(rng, 1, 3) : ri(rng, 1, 2);
      var sub1 = ri(rng, 1, 5) * 100, sub2 = ri(rng, 1, 4) * 100;
      var a1 = main1 * 1000 + sub1, b1 = main2 * 1000 + sub2;
      if (op === '-' && a1 <= b1) return null;
      var tot = op === '+' ? a1 + b1 : a1 - b1;
      var main = Math.floor(tot / baseMain), sub = tot % baseMain;
      if (sub === 0 || main < 1 || main > 9) return null; // 두 칸 모두 1~999/1~9 범위의 유효한 수
      var aStr = fmtU(a1, baseMain, unitMain, unitSub), bStr = fmtU(b1, baseMain, unitMain, unitSub);
      var ansHtml = main + unitMain + ' ' + sub + unitSub;
      var B = '<span class="blank ansblank"></span>';
      var body;
      if (form === 'v') {
        body = '<span class="uvert"><span class="ur">' + aStr + '</span><span class="ur"><b>' + opS + '</b> ' + bStr + '</span><i class="uline"></i><span class="ur ans">' + B + unitMain + ' ' + B + unitSub + '</span></span>';
      } else {
        body = '<span class="lunitsum"><span class="lgrp">' + aStr + ' <span class="uop">' + opS + '</span> ' + bStr + ' <span class="uop">=</span></span><span class="lans"><span class="blank qblank"></span><span class="ul">' + unitMain + '</span> <span class="blank qblank"></span><span class="ul">' + unitSub + '</span></span></span>';
      }
      var ans = M.A_unit(tot, [unitMain, unitSub], factors, ansHtml);
      ans.ui = { kind: 'boxes', max: [2, 3], need: [0, 1], join: 'unit', units: [unitMain, unitSub] };
      ans.parts = [String(main), String(sub)];
      return P(body, ans, aStr + ' ' + opS + ' ' + bStr + ' = ' + ansHtml);
    });
  };
  function fmtU(v, base, um, us) { var m = Math.floor(v / base), s = v % base; return m + um + (s ? ' ' + s + us : ''); }

  // 분수 도형
  G.fracShape = function (rng, p) {
    var d = ri(rng, 2, 9), n = ri(rng, 1, d - 1);
    var cells = '';
    for (var i = 0; i < d; i++) cells += '<span class="fc' + (i < n ? ' on' : '') + '"></span>';
    var html = '<span class="fracshape"><span class="fsrow">' + cells + '</span><span class="fsq">색칠한 부분은 전체의</span><span class="blank qblank"></span><span class="fsq">입니다.</span></span>';
    var f = F(n, d);
    return P(html, A_num(f, frac(f)), '전체 ' + d + '칸 중 ' + n + '칸 → ' + n + '/' + d);
  };

  // 분수만큼 알아보기
  G.fracPart = function (rng, p) {
    var d = ri(rng, 2, 5), n = ri(rng, 1, d - 1), per = ri(rng, 2, 9), base = d * per;
    return intP(E(base + '의 ' + n + '/' + d + '은 □'), per * n, base + ' ÷ ' + d + ' × ' + n + ' = ' + (per * n));
  };

  // ---- 단위 환산 확장 ----
  var baseConv = G.unitConv;
  G.unitConv = function (rng, p) {
    var k = p.kind;
    if (k === 'cmmmix') {
      // v3.11: cm↔mm 단순 변환에 더해 cm·mm가 섞인 변환(1cm 5mm = □mm, 25mm = □cm □mm)을 랜덤 출제
      var cm0 = ri(rng, 1, 4);
      if (cm0 === 4) return baseConv(rng, { kind: 'mmcm' });
      if (cm0 === 3) return baseConv(rng, { kind: 'cmmm' });
      var cmv2 = ri(rng, 1, 9), mmv2 = ri(rng, 1, 9);
      var tot2 = cmv2 * 10 + mmv2;
      if (cm0 === 1) {
        return intP(E(cmv2 + ' cm ' + mmv2 + ' mm = □ mm'), tot2, cmv2 + ' cm ' + mmv2 + ' mm = ' + tot2 + ' mm');
      }
      var ansC = A_series([F(cmv2), F(mmv2)], cmv2 + ', ' + mmv2, true, '');
      ansC.ui = { kind: 'boxes', max: [1, 2], need: [0, 1], join: 'comma' };
      ansC.parts = [String(cmv2), String(mmv2)];
      return P(E(tot2 + ' mm = □cm □mm'), ansC, tot2 + ' mm = ' + cmv2 + ' cm ' + mmv2 + ' mm');
    }
    if (k === 'mkmmix') {
      // 3-1 5단원 2) m를 km로, km를 m로 바꾸기 — 잠수네 수준의 복합 단위 변환 (v3.5)
      // 5065m = □km □m, 8400m = □km □m, 2km 523m = □m, 5km 20m = □m — 초과 단위 금지 (m 1~999)
      if (rng() < 0.5) {
        var kmv = ri(rng, 1, 9), rem = ri(rng, 1, 999); // m 1~999
        var mTot = kmv * 1000 + rem;
        var ansK = M.A_unit(mTot, ['km', 'm'], { 'km': 1000, 'm': 1 }, kmv + 'km ' + rem + 'm');
        ansK.ui = { kind: 'boxes', max: [2, 3], need: [0, 1], join: 'unit', units: ['km', 'm'] };
        ansK.parts = [String(kmv), String(rem)];
        return P(E(mTot + ' m = □km □m'), ansK, mTot + ' m = ' + kmv + ' km ' + rem + ' m');
      }
      var km2 = ri(rng, 1, 9), m2 = ri(rng, 1, 999); // m 1~999
      var tot2 = km2 * 1000 + m2;
      return intP(E(km2 + ' km ' + m2 + ' m = □ m'), tot2, km2 + ' km ' + m2 + ' m = ' + tot2 + ' m');
    }
    if (k === 'mlLmix') {
      // 3-2 5단원 1) 들이의 단위 (v3.7): 7100mL = □L □mL, 7L 150mL = □mL 복합 단위 양방향
      if (rng() < 0.5) {
        var L = ri(rng, 2, 9), rem = ri(rng, 1, 99) * 10; if (rem === 0) return null;
        var totM = L * 1000 + rem;
        var ansL = M.A_unit(totM, ['L', 'mL'], { 'L': 1000, 'mL': 1 }, L + 'L ' + rem + 'mL');
        ansL.ui = { kind: 'boxes', max: [2, 3], need: [0, 1], join: 'unit', units: ['L', 'mL'] };
        ansL.parts = [String(L), String(rem)];
        return P(E(totM + ' mL = □L □mL'), ansL, totM + ' mL = ' + L + ' L ' + rem + ' mL');
      }
      var L2 = ri(rng, 2, 9), rem2 = ri(rng, 1, 99) * 10; if (rem2 === 0) return null;
      var totM2 = L2 * 1000 + rem2;
      return P(E(L2 + ' L ' + rem2 + ' mL = □ mL'), A_num(F(totM2), String(totM2)), L2 + ' L ' + rem2 + ' mL = ' + totM2 + ' mL');
    }
    if (k === 'gkgmix') {
      // 3-2 5단원 4) 무게의 단위 (v3.7): 3560g = □kg □g, 4kg 250g = □g 복합 단위 양방향
      if (rng() < 0.5) {
        var kg = ri(rng, 1, 9), remg = ri(rng, 1, 99) * 10; if (remg === 0) return null;
        var totG = kg * 1000 + remg;
        var ansG = M.A_unit(totG, ['kg', 'g'], { 'kg': 1000, 'g': 1 }, kg + 'kg ' + remg + 'g');
        ansG.ui = { kind: 'boxes', max: [2, 3], need: [0, 1], join: 'unit', units: ['kg', 'g'] };
        ansG.parts = [String(kg), String(remg)];
        return P(E(totG + ' g = □kg □g'), ansG, totG + ' g = ' + kg + ' kg ' + remg + ' g');
      }
      var kg2 = ri(rng, 1, 9), remg2 = ri(rng, 1, 99) * 10; if (remg2 === 0) return null;
      var totG2 = kg2 * 1000 + remg2;
      return P(E(kg2 + ' kg ' + remg2 + ' g = □ g'), A_num(F(totG2), String(totG2)), kg2 + ' kg ' + remg2 + ' g = ' + totG2 + ' g');
    }
    if (k === 'timeMix') {
      // 3-1 5단원 3) 분과 초의 관계 — 초는 반드시 1~59 (초과 단위 금지), 양방향 랜덤 (v3.5)
      var tsel = ri(rng, 1, 3);
      if (tsel === 1) { // ○분 ○초 = □초
        var mm = ri(rng, 1, 9), ss = ri(rng, 1, 59);
        var totS = mm * 60 + ss;
        return P(E(mm + ' 분 ' + ss + ' 초 = □ 초'), A_num(F(totS), String(totS)), mm + ' 분 ' + ss + ' 초 = ' + totS + ' 초');
      }
      if (tsel === 2) { // ○분 = □초
        var mm2 = ri(rng, 2, 9);
        return P(E(mm2 + ' 분 = □ 초'), A_num(F(mm2 * 60), String(mm2 * 60)), mm2 + ' 분 = ' + (mm2 * 60) + ' 초');
      }
      // ○초 = □분 □초 (칸 쪼개기, 분 1~9 · 초 1~59)
      var fm = ri(rng, 1, 9), fs = ri(rng, 1, 59);
      var totS2 = fm * 60 + fs;
      var ansT = M.A_unit(totS2, ['분', '초'], { '분': 60, '초': 1 }, fm + '분 ' + fs + '초');
      ansT.ui = { kind: 'boxes', max: [2, 2], need: [0, 1], join: 'unit', units: ['분', '초'] };
      ansT.parts = [String(fm), String(fs)];
      return P(E(totS2 + ' 초 = □분 □초'), ansT, totS2 + ' 초 = ' + fm + ' 분 ' + fs + ' 초');
    }
    return baseConv(rng, p);
  };

  // 크기가 같은 분수 3개 만들기 — 정답 예시 없이, 분수선 그어진 입력 칸 3개
  G.equalfrac = function (rng, p) {
    var d = ri(rng, 2, 9), n = ri(rng, 1, d - 1);
    if (M.gcd(n, d) !== 1) return null; // 문제의 분수를 기약분수로 보여 주기 위해
    var base = F(n, d);
    var check = function (str) {
      var parts = String(str).split(',').map(function (x) { return x.trim(); }).filter(function (x) { return x.length; });
      if (parts.length !== 3) return false;
      var seen = {};
      for (var i = 0; i < parts.length; i++) {
        var m = parts[i].match(/^(\d+)\s*\/\s*(\d+)$/);
        if (!m) return false;
        var rn = +m[1], rd = +m[2];
        if (!rd) return false;
        if (rd === d && rn === n) return false; // 문제의 분수 그대로는 안 됨
        if (rn * base.d !== rd * base.n) return false; // 크기가 같아야 함
        var key = rn + '/' + rd;
        if (seen[key]) return false;
        seen[key] = 1;
      }
      return true;
    };
    var ex = [];
    for (var k = 2; ex.length < 3; k++) ex.push((n * k) + '/' + (d * k));
    var slot = M.fracSlot();
    var html = '<span class="qline multi eqf"><span class="qtext">' + frac(base) + '와 크기가 같은 분수를 3개 쓰세요.</span>' +
      '<span class="fslots">' + slot + '<span class="fscomma">,</span>' + slot + '<span class="fscomma">,</span>' + slot + '</span></span>';
    var ans = A_custom(check, ex.join(', '), '');
    ans.ui = { kind: 'fracs', n: 3 };
    ans.parts = ex.map(function (s) { var q2 = s.split('/'); return '<span class="fr"><span class="fn">' + q2[0] + '</span><span class="fd">' + q2[1] + '</span></span>'; });
    return P(html, ans, n + '/' + d + ' = ' + ex.join(' = '));
  };

  // =====================================================
  // v3.7: 3-2 4) 분수로 나타내기 — 구슬 묶어 분수로 (구슬 20개를 10개씩 묶으면 □묶음이므로, 10은 20의 □/□입니다)
  G.fracBeads = function (rng, p) {
    return retry(rng, function () {
      var g = ri(rng, 2, 9), k = ri(rng, 2, 9);
      var total = g * k;
      if (total > 40) return null;
      var last = String(g).slice(-1);
      var josa = (last === '2' || last === '4' || last === '5' || last === '9') ? '는' : '은';
      var B = '<span class="blank qblank"></span>';
      var html = '<span class="beadtext"><span class="bgrp"><span class="btq">구슬 ' + total + '개를 ' + g + '개씩 묶으면</span>' + B +
        '<span class="btq">묶음이므로,</span></span> <span class="bgrp"><span class="btq">' + g + josa + ' ' + total + '의</span>' +
        '<span class="qfr"><span class="blank qblank"></span><i class="qfbar"></i><span class="blank qblank"></span></span>' +
        '<span class="btq">입니다.</span></span></span>';
      var check = function (str) {
        var ps = String(str).split(',').map(function (x) { return Number(String(x).trim()); });
        if (ps.length !== 3) return false;
        if (ps[0] !== k) return false;
        var num = ps[1], den = ps[2];
        if (!(num > 0 && den > 0)) return false;
        return num * total === den * g; // g/total 과 크기가 같은 분수 (10/20, 1/2 모두 인정)
      };
      var ans = M.A_custom(check, g + '/' + total, '');
      ans.ui = { kind: 'boxes', n: 3, max: [2, 2, 2], need: [0, 1, 2], join: 'comma' };
      ans.parts = [String(k), String(g), String(total)];
      return P(html, ans, '구슬 ' + total + '개를 ' + g + '개씩 묶으면 ' + k + '묶음 → ' + g + '/' + total);
    });
  };

  // =====================================================
  // v3.7: 5-1 1. 자연수의 혼합계산 단원 전체 — 모드별 생성기
  function m51Eval(s) {
    var tk = String(s).replace(/−/g, '-').match(/\d+|[+\-×÷(){}]/g);
    if (!tk) return null;
    var v = evalTok(tk);
    if (v === null || v <= 0 || v > 100000) return null;
    return v;
  }
  G.mixed51 = function (rng, p) {
    var mode = p.mode;
    function p2() { return rng() < 0.16 ? ri(rng, 2, 9) : ri(rng, 10, 99); }
    function small() { return ri(rng, 2, 9); }
    function any() { var t = rng(); return t < 0.14 ? ri(rng, 2, 9) : (t < 0.9 ? ri(rng, 10, 99) : ri(rng, 100, 200)); }
    function divsOf(v, lo, hi) { return M.divisors(v).filter(function (x) { return x >= lo && x <= hi; }); }
    return retry(rng, function () {
      var s = null;
      if (mode === 'addsub3') {
        var a = p2(), b = p2(), c = p2();
        s = rng() < 0.5 ? (a + ' + ' + b + ' − ' + c) : (a + ' − ' + b + ' + ' + c);
      } else if (mode === 'addsub4') {
        var seqs = ['+ - +', '- + -', '+ - -', '- + +', '+ + -', '- + +'];
        var sq = seqs[ri(rng, 1, 6) - 1], A = p2(), B = p2(), C = p2(), D = p2();
        s = A + ' ' + sq[0] + ' ' + B + ' ' + sq[2] + ' ' + C + ' ' + sq[4] + ' ' + D;
      } else if (mode === 'muldiv3') {
        if (rng() < 0.55) { // a × b ÷ c
          var x = rng() < 0.62 ? ri(rng, 10, 19) : ri(rng, 2, 9), y = rng() < 0.5 ? ri(rng, 10, 16) : ri(rng, 2, 9), z = ri(rng, 2, 12);
          if (x < 10 && y < 10 && rng() < 0.85) return null;
          if ((x * y) % z !== 0) return null;
          s = x + ' × ' + y + ' ÷ ' + z;
        } else { // a ÷ b × c
          var b1 = rng() < 0.25 ? ri(rng, 10, 15) : ri(rng, 2, 9), q1 = ri(rng, 3, 12), a1 = b1 * q1;
          if (a1 < 10 || a1 > 99) return null;
          var c1 = rng() < 0.25 ? ri(rng, 10, 12) : ri(rng, 2, 9);
          s = a1 + ' ÷ ' + b1 + ' × ' + c1;
        }
      } else if (mode === 'muldiv4') {
        var f = ri(rng, 1, 5);
        if (f === 1) { // a ÷ b × c ÷ d
          var b2 = rng() < 0.2 ? ri(rng, 11, 13) : ri(rng, 2, 9), q2 = ri(rng, 3, 12), a2 = b2 * q2;
          if (a2 > 999) return null;
          var c2 = rng() < 0.25 ? ri(rng, 10, 19) : ri(rng, 2, 9), ds = divsOf(q2 * c2, 2, 15);
          if (!ds.length) return null;
          s = a2 + ' ÷ ' + b2 + ' × ' + c2 + ' ÷ ' + pick(rng, ds);
        } else if (f === 2) { // a × b ÷ c ÷ d
          var a3 = rng() < 0.45 ? ri(rng, 10, 19) : ri(rng, 2, 9), b3 = rng() < 0.35 ? ri(rng, 10, 15) : ri(rng, 2, 12), c3 = ri(rng, 2, 12), d3 = ri(rng, 2, 12);
          if (a3 < 10 && b3 < 10 && c3 < 10 && d3 < 10 && rng() < 0.7) return null;
          if ((a3 * b3) % c3 !== 0) return null;
          var qq = (a3 * b3) / c3; if (qq % d3 !== 0) return null;
          s = a3 + ' × ' + b3 + ' ÷ ' + c3 + ' ÷ ' + d3;
        } else if (f === 3) { // a ÷ b × c × d
          var b4 = rng() < 0.25 ? ri(rng, 11, 13) : ri(rng, 2, 9), q4 = ri(rng, 3, 12), a4 = b4 * q4;
          if (a4 > 999) return null;
          s = a4 + ' ÷ ' + b4 + ' × ' + (rng() < 0.3 ? ri(rng, 10, 19) : ri(rng, 2, 9)) + ' × ' + (rng() < 0.3 ? ri(rng, 10, 12) : ri(rng, 2, 9));
        } else if (f === 4) { // a × b ÷ c × d
          var a5 = rng() < 0.45 ? ri(rng, 10, 15) : ri(rng, 2, 9), b5 = rng() < 0.45 ? ri(rng, 10, 15) : ri(rng, 2, 9), c5 = ri(rng, 2, 12), d5b = rng() < 0.35 ? ri(rng, 10, 16) : ri(rng, 2, 12);
          if ((a5 * b5) % c5 !== 0) return null;
          s = a5 + ' × ' + b5 + ' ÷ ' + c5 + ' × ' + d5b;
        } else { // a ÷ b ÷ c × d
          var b6 = ri(rng, 2, 9), q6 = ri(rng, 4, 12), a6 = b6 * q6;
          if (a6 > 999) return null;
          var c6 = ri(rng, 2, 9); if (q6 % c6 !== 0) return null;
          s = a6 + ' ÷ ' + b6 + ' ÷ ' + c6 + ' × ' + ri(rng, 2, 12);
        }
      } else if (mode === 'addmul4') {
        var f7 = ri(rng, 1, 6), A7 = any(), B7 = any(), C7 = any(), D7 = any();
        if (f7 === 1) s = A7 + ' + ' + B7 + ' × ' + small() + ' − ' + D7;
        else if (f7 === 2) s = A7 + ' + ' + B7 + ' − ' + C7 + ' × ' + small();
        else if (f7 === 3) s = (rng() < 0.5 ? ri(rng, 10, 30) : small()) + ' × ' + (rng() < 0.4 ? ri(rng, 11, 15) : small()) + ' + ' + C7 + ' − ' + D7;
        else if (f7 === 4) s = (rng() < 0.5 ? ri(rng, 10, 30) : small()) + ' × ' + small() + ' − ' + C7 + ' + ' + D7;
        else if (f7 === 5) s = A7 + ' − ' + (rng() < 0.5 ? small() : ri(rng, 11, 20)) + ' × ' + small() + ' + ' + D7;
        else s = A7 + ' − ' + B7 + ' + ' + small() + ' × ' + small();
      } else if (mode === 'adddiv3') {
        var f8 = ri(rng, 1, 4);
        var c8 = rng() < 0.3 ? ri(rng, 11, 13) : ri(rng, 2, 9), q8 = ri(rng, 2, 15), b8 = c8 * q8;
        if (b8 > 99) return null;
        if (f8 === 1) { if (q8 + 2 > 99) return null; s = ri(rng, q8 + 2, 99) + ' − ' + b8 + ' ÷ ' + c8; }
        else if (f8 === 2) s = p2() + ' + ' + b8 + ' ÷ ' + c8;
        else if (f8 === 3) { if (q8 < 4) return null; s = b8 + ' ÷ ' + c8 + ' − ' + ri(rng, 2, Math.min(30, q8 - 1)); }
        else s = b8 + ' ÷ ' + c8 + ' + ' + p2();
      } else if (mode === 'adddiv4') {
        var f9 = ri(rng, 1, 6);
        var c9 = rng() < 0.3 ? ri(rng, 11, 13) : ri(rng, 2, 9), q9 = ri(rng, 2, 20), b9 = c9 * q9;
        if (b9 > 99) return null;
        var A9 = any(), D9 = any();
        if (f9 === 1) s = A9 + ' + ' + b9 + ' ÷ ' + c9 + ' − ' + D9;
        else if (f9 === 2) s = A9 + ' − ' + b9 + ' ÷ ' + c9 + ' + ' + D9;
        else if (f9 === 3) s = A9 + ' + ' + b9 + ' ÷ ' + c9 + ' + ' + D9;
        else if (f9 === 4) { if (q9 + 2 > 99) return null; s = ri(rng, q9 + 2, 99) + ' − ' + b9 + ' ÷ ' + c9 + ' − ' + ri(rng, 2, 30); }
        else if (f9 === 5) s = b9 + ' ÷ ' + c9 + ' + ' + A9 + ' − ' + D9;
        else s = A9 + ' − ' + ri(rng, 2, 60) + ' + ' + b9 + ' ÷ ' + c9;
      } else if (mode === 'paren3') {
        var f10 = ri(rng, 1, 8);
        if (f10 === 1) { var x1 = rng() < 0.55 ? ri(rng, 10, 50) : ri(rng, 2, 9), y1 = rng() < 0.55 ? ri(rng, 10, 50) : ri(rng, 2, 9); s = ri(rng, 2, 15) + ' × (' + x1 + ' + ' + y1 + ')'; }
        else if (f10 === 2) { var x2 = rng() < 0.55 ? ri(rng, 10, 50) : ri(rng, 2, 9), y2 = rng() < 0.55 ? ri(rng, 10, 50) : ri(rng, 2, 9); s = '(' + x2 + ' + ' + y2 + ') × ' + ri(rng, 2, 15); }
        else if (f10 === 3) { var d3v = ri(rng, 2, 9), q3v = ri(rng, 2, 20), sum3 = d3v * q3v; var b3v = ri(rng, 1, sum3 - 1); s = '(' + b3v + ' + ' + (sum3 - b3v) + ') ÷ ' + d3v; }
        else if (f10 === 4) { var b4v = ri(rng, 10, 50), c4v = ri(rng, 2, b4v - 2); s = ri(rng, 2, 15) + ' × (' + b4v + ' − ' + c4v + ')'; }
        else if (f10 === 5) { var b5v = ri(rng, 10, 50), c5v = ri(rng, 2, b5v - 2); s = '(' + b5v + ' − ' + c5v + ') × ' + ri(rng, 2, 15); }
        else if (f10 === 6) { var d6v = ri(rng, 2, 9), q6v = ri(rng, 2, 15), dif6 = d6v * q6v, c6v = ri(rng, 2, 30), b6v = c6v + dif6; if (b6v > 99) return null; s = '(' + b6v + ' − ' + c6v + ') ÷ ' + d6v; }
        else if (f10 === 7) { var sum7 = ri(rng, 2, 15), q7v = ri(rng, 2, 12), a7v = sum7 * q7v, b7v = ri(rng, 1, sum7 - 1); s = a7v + ' ÷ (' + b7v + ' + ' + (sum7 - b7v) + ')'; }
        else { var dif8 = ri(rng, 2, 15), q8v = ri(rng, 2, 9), a8v = dif8 * q8v, c8v = ri(rng, 2, 25), b8v = c8v + dif8; if (b8v > 99) return null; s = a8v + ' ÷ (' + b8v + ' − ' + c8v + ')'; }
      } else if (mode === 'paren4') {
        var f11 = ri(rng, 1, 9);
        if (f11 === 1) { var a13 = ri(rng, 50, 99), b13 = ri(rng, 10, 40), c13 = ri(rng, 40, 99), d13 = ri(rng, 2, c13 - 1); s = a13 + ' − ' + b13 + ' − (' + c13 + ' − ' + d13 + ')'; }
        else if (f11 === 2) { var b14 = ri(rng, 30, 90), c14 = ri(rng, 5, b14 - 5), d14 = ri(rng, 2, 5), prod14 = (b14 - c14) * d14; if (prod14 >= 99) return null; s = ri(rng, prod14 + 1, 99) + ' − (' + b14 + ' − ' + c14 + ') × ' + d14; }
        else if (f11 === 3) { var b15 = ri(rng, 30, 60), c15 = ri(rng, 5, b15 - 5), d15 = ri(rng, 2, 20), inner15 = b15 - c15 + d15; if (inner15 >= 99) return null; s = ri(rng, inner15 + 1, 99) + ' − (' + b15 + ' − ' + c15 + ' + ' + d15 + ')'; }
        else if (f11 === 4) { var c16 = ri(rng, 2, 9), d16 = ri(rng, 2, 9), sum16 = c16 + d16, q16 = ri(rng, 2, 15), b16 = sum16 * q16; if (b16 > 99) return null; s = ri(rng, q16 + 1, 99) + ' − ' + b16 + ' ÷ (' + c16 + ' + ' + d16 + ')'; }
        else if (f11 === 5) { var b17 = ri(rng, 4, 30), c17 = ri(rng, 4, 30), d17 = ri(rng, 4, 30), sum17 = b17 + c17 + d17; s = ri(rng, Math.min(sum17 + 1, 150), 150) + ' − (' + b17 + ' + ' + c17 + ' + ' + d17 + ')'; }
        else if (f11 === 6) { var b18 = ri(rng, 2, 9), c18 = ri(rng, 2, 9), d18 = ri(rng, 2, 6), p18 = b18 * c18, a18 = p18 * d18 * ri(rng, 2, 9); s = a18 + ' ÷ (' + b18 + ' × ' + c18 + ') ÷ ' + d18; }
        else if (f11 === 7) { var b19 = ri(rng, 2, 9), c19 = ri(rng, 2, 9), p19 = b19 * c19, a19 = p19 * ri(rng, 2, 12); s = a19 + ' ÷ (' + b19 + ' × ' + c19 + ') × ' + ri(rng, 2, 12); }
        else if (f11 === 8) { var d20 = ri(rng, 2, 30), dif20 = ri(rng, 2, 9), c20 = d20 + dif20, q20 = ri(rng, 2, 15), b20 = dif20 * q20; if (b20 > 99 || c20 > 99) return null; s = ri(rng, q20 + 1, 99) + ' − ' + b20 + ' ÷ (' + c20 + ' − ' + d20 + ')'; }
        else { var b21 = ri(rng, 5, 30), c21 = ri(rng, 5, 30), d21 = ri(rng, 2, 5), p21 = (b21 + c21) * d21; if (p21 >= 99) return null; s = ri(rng, p21 + 1, 120) + ' − (' + b21 + ' + ' + c21 + ') × ' + d21; }
      } else if (mode === 'five') {
        var f12 = ri(rng, 1, 9);
        if (f12 === 9) { // 세 자리 피제수 ÷ 두 자리 수 포함 (예: 200 ÷ 40 + 16 − 4 × 3)
          var bb = ri(rng, 11, 45), qq2 = ri(rng, 3, 9), aa = bb * qq2;
          if (aa < 100 || aa > 999) return null;
          s = aa + ' ÷ ' + bb + ' + ' + ri(rng, 2, 99) + ' − ' + ri(rng, 2, 20) + ' × ' + small();
        } else if (f12 === 1 || f12 === 2) { // a ∓ b × c ÷ d ± e
          var a22 = any(), b22 = ri(rng, 2, 15), c22 = ri(rng, 2, 12), e22 = any(), ds22 = divsOf(b22 * c22, 2, 15);
          if (!ds22.length) return null;
          s = a22 + (f12 === 1 ? ' − ' : ' + ') + b22 + ' × ' + c22 + ' ÷ ' + pick(rng, ds22) + (f12 === 1 ? ' + ' : ' − ') + e22;
        } else if (f12 === 3) { var a23 = any(), b23 = ri(rng, 2, 15), d23 = ri(rng, 2, 9), e23 = small(), c23 = d23 * ri(rng, 2, 12); if (c23 > 99) return null; s = a23 + ' × ' + b23 + ' − ' + c23 + ' ÷ ' + d23 + ' + ' + any(); }
        else if (f12 === 4) { var c24 = ri(rng, 2, 9), q24 = ri(rng, 2, 15), b24 = c24 * q24; if (b24 > 99) return null; s = any() + ' − ' + b24 + ' ÷ ' + c24 + ' + ' + ri(rng, 2, 15) + ' × ' + small(); }
        else if (f12 === 5) { var b25 = ri(rng, 2, 9), q25 = ri(rng, 3, 12), a25 = b25 * q25; if (a25 < 10 || a25 > 99) return null; s = a25 + ' ÷ ' + b25 + ' + ' + any() + ' − ' + ri(rng, 2, 30) + ' × ' + small(); }
        else if (f12 === 6) { var b26 = ri(rng, 2, 9), q26 = ri(rng, 2, 12), a26 = b26 * q26; if (a26 < 10 || a26 > 99) return null; s = a26 + ' ÷ ' + b26 + ' × ' + ri(rng, 2, 12) + ' − ' + any() + ' + ' + any(); }
        else if (f12 === 7) { var c27 = ri(rng, 2, 12), q27 = ri(rng, 2, 15), b27 = c27 * q27; if (b27 > 99) return null; s = any() + ' − ' + b27 + ' ÷ ' + c27 + ' × ' + ri(rng, 2, 12) + ' + ' + any(); }
        else { var c28 = ri(rng, 2, 12), q28 = ri(rng, 2, 15), b28 = c28 * q28; if (b28 > 99) return null; s = any() + ' + ' + b28 + ' ÷ ' + c28 + ' − ' + ri(rng, 2, 30) + ' × ' + small(); }
      } else if (mode === 'brace5') {
        var f13 = ri(rng, 1, 10);
        if (f13 === 1) { var d30 = ri(rng, 2, 9), q30 = ri(rng, 2, 15), e30 = ri(rng, 2, 20), sum30 = d30 * q30, b30 = ri(rng, 1, sum30 - 1); s = ri(rng, q30 + e30 + 1, 200) + ' − {(' + b30 + ' + ' + (sum30 - b30) + ') ÷ ' + d30 + ' + ' + e30 + '}'; }
        else if (f13 === 2) { var d31 = ri(rng, 2, 9), e31 = ri(rng, 1, 10), q31 = ri(rng, e31 + 2, 15), dif31 = d31 * q31, c31 = ri(rng, 5, 30), b31 = c31 + dif31; if (b31 > 120) return null; s = ri(rng, 2, 100) + ' + {(' + b31 + ' − ' + c31 + ') ÷ ' + d31 + ' − ' + e31 + '}'; }
        else if (f13 === 3) { var d32 = ri(rng, 2, 9), q32 = ri(rng, 2, 15), dif32 = d32 * q32, c32 = ri(rng, 2, 20), b32 = c32 + dif32, e32 = ri(rng, 1, 15); if (b32 > 120) return null; s = ri(rng, 2, 9) + ' × {(' + b32 + ' − ' + c32 + ') ÷ ' + d32 + ' + ' + e32 + '}'; }
        else if (f13 === 4 || f13 === 8) { var dif33 = ri(rng, 2, 9), c33 = ri(rng, 2, 20), b33 = c33 + dif33, d33 = ri(rng, 2, 9), e33 = ri(rng, 1, 20), p33 = dif33 * d33 + e33; s = (p33 * ri(rng, 2, 12)) + ' ÷ {(' + b33 + ' − ' + c33 + ') × ' + d33 + ' + ' + e33 + '}'; }
        else if (f13 === 5) { var a34 = ri(rng, 2, 9), b34 = ri(rng, 2, 20), c34 = ri(rng, 2, 20), p34 = a34 * (b34 + c34), d34 = ri(rng, 1, p34 - 1), ds34 = divsOf(p34 - d34, 2, 9); if (!ds34.length) return null; s = '{' + a34 + ' × (' + b34 + ' + ' + c34 + ') − ' + d34 + '} ÷ ' + pick(rng, ds34); }
        else if (f13 === 6) { var b35 = ri(rng, 5, 30), c35 = ri(rng, 5, 30), d35 = ri(rng, 2, 5), e35 = ri(rng, 1, 20), p35 = (b35 + c35) * d35 - e35; if (p35 <= 0) return null; s = ri(rng, p35 + 1, 250) + ' − {(' + b35 + ' + ' + c35 + ') × ' + d35 + ' − ' + e35 + '}'; }
        else if (f13 === 7) { var b36 = ri(rng, 5, 30), c36 = ri(rng, 5, 30), d36 = ri(rng, 2, 5), e36 = ri(rng, 1, 20), p36 = (b36 + c36) * d36 - e36; if (p36 <= 0) return null; s = ri(rng, 2, 60) + ' + {(' + b36 + ' + ' + c36 + ') × ' + d36 + ' − ' + e36 + '}'; }
        else if (f13 === 9) { var d39 = ri(rng, 2, 8), q39 = ri(rng, 2, 15), dif39 = d39 * q39, c39 = ri(rng, 2, 20), b39 = c39 + dif39, e39 = ri(rng, 2, 15); if (b39 > 120) return null; s = ri(rng, 2, 9) + ' × {' + q39 + ' ÷ (' + b39 + ' − ' + c39 + ') + ' + e39 + '}'; }
        else { var c40 = ri(rng, 5, 30), dif40 = ri(rng, 2, 9), d40 = c40 - dif40; if (d40 < 2) return null; var q40 = ri(rng, 2, 12), b40 = dif40 * q40, e40 = ri(rng, 1, 15); s = ri(rng, 2, 9) + ' × {' + b40 + ' ÷ (' + c40 + ' − ' + d40 + ') + ' + e40 + '}'; }
      } else if (mode === 'brace6') {
        var f14 = ri(rng, 1, 9);
        if (f14 === 1 || f14 === 7) { var a41 = ri(rng, 5, 25), b41 = ri(rng, 5, 25), c41 = ri(rng, 2, 4), d41 = ri(rng, 1, 20), p41 = (a41 + b41) * c41 - d41; if (p41 <= 0) return null; var ds41 = divsOf(p41, 2, 9); if (!ds41.length) return null; var e41 = pick(rng, ds41); if (f14 === 1) s = '{(' + a41 + ' + ' + b41 + ') × ' + c41 + ' − ' + d41 + '} ÷ ' + e41 + ' + ' + ri(rng, 2, 60); else s = '{(' + a41 + ' + ' + b41 + ') × ' + c41 + ' − ' + d41 + '} ÷ ' + e41 + ' − ' + ri(rng, 1, Math.max(1, p41 / e41 - 1)); }
        else if (f14 === 2) { var c42 = ri(rng, 2, 9), q42 = ri(rng, 3, 12), a42 = ri(rng, 2, 20), b42 = c42 * q42 - a42; if (b42 <= 0 || b42 > 50) return null; var e42 = ri(rng, 1, 12), f42 = ri(rng, 1, 12), inner42 = ri(rng, 2, 20), d42 = e42 + f42 + inner42; s = '(' + a42 + ' + ' + b42 + ') ÷ ' + c42 + ' × {' + d42 + ' − (' + e42 + ' + ' + f42 + ')}'; }
        else if (f14 === 3) { var a43 = ri(rng, 5, 20), b43 = ri(rng, 5, 20), c43 = ri(rng, 2, 4), d43 = ri(rng, 1, 15), p43 = (a43 + b43) * c43 + d43, ds43 = divsOf(p43, 2, 9); if (!ds43.length) return null; var e43 = pick(rng, ds43), q43 = p43 / e43; if (q43 < 2) return null; s = '{(' + a43 + ' + ' + b43 + ') × ' + c43 + ' + ' + d43 + '} ÷ ' + e43 + ' − ' + ri(rng, 1, q43 - 1); }
        else if (f14 === 4) { var c44 = ri(rng, 2, 9), q44 = ri(rng, 2, 12), b44 = c44 * q44, e44 = ri(rng, 5, 20), f44 = ri(rng, 1, e44 - 1), dif44 = e44 - f44; s = ri(rng, 5, 40) + ' + (' + b44 + ' ÷ ' + c44 + ') × {' + ri(rng, dif44 + 1, dif44 + 20) + ' − (' + e44 + ' − ' + f44 + ')}'; }
        else if (f14 === 5) { var b45 = ri(rng, 2, 9), q45 = ri(rng, 2, 12), a45 = b45 * q45, c45 = ri(rng, 2, 9), d45 = ri(rng, 2, 20), inner45 = q45 * c45 + d45, e45 = ri(rng, 2, 9), val45 = inner45 * e45; s = '{(' + a45 + ' ÷ ' + b45 + ') × ' + c45 + ' + ' + d45 + '} × ' + e45 + ' − ' + ri(rng, 1, val45 - 1); }
        else if (f14 === 6) { var c46 = ri(rng, 2, 9), q46 = ri(rng, 2, 12), b46 = c46 * q46, e46 = ri(rng, 1, 12), f46 = ri(rng, 1, 12), d46 = e46 + f46 + ri(rng, 2, 20); s = ri(rng, 5, 60) + ' + (' + b46 + ' ÷ ' + c46 + ') × {' + d46 + ' − (' + e46 + ' + ' + f46 + ')}'; }
        else if (f14 === 7) { var b47 = ri(rng, 2, 9), c47 = ri(rng, 2, 20), d47 = ri(rng, 2, 20), f47b = ri(rng, 1, 20); var p47 = b47 * (c47 + d47); var ds47 = divsOf(p47, 2, 9); if (!ds47.length) return null; var e47 = pick(rng, ds47), q47 = p47 / e47; if (q47 + f47b >= 280) return null; s = ri(rng, q47 + f47b + 1, Math.min(300, q47 + f47b + 80)) + ' − {' + b47 + ' × (' + c47 + ' + ' + d47 + ') ÷ ' + e47 + ' + ' + f47b + '}'; }
        else if (f14 === 8) { var a48 = ri(rng, 12, 30), b48 = ri(rng, 2, a48 - 10), c48 = ri(rng, 2, 5), e48 = ri(rng, 1, 10), f48 = ri(rng, 1, 10), p48 = ri(rng, 2, 9), d48 = e48 + f48 + p48; if (((a48 - b48) * c48) % p48 !== 0) return null; s = '(' + a48 + ' − ' + b48 + ') × ' + c48 + ' ÷ {' + d48 + ' − (' + e48 + ' + ' + f48 + ')}'; }
        else { var b49 = ri(rng, 2, 9), c49 = ri(rng, 2, 20), d49 = ri(rng, 2, 20), p49 = b49 * (c49 + d49), ds49 = divsOf(p49, 2, 9); if (!ds49.length) return null; var e49 = pick(rng, ds49), q49 = p49 / e49; if (q49 < 3) return null; var f49 = ri(rng, 1, q49 - 1); s = ri(rng, 5, 30) + ' + {' + b49 + ' × (' + c49 + ' + ' + d49 + ') ÷ ' + e49 + ' − ' + f49 + '}'; }
      } else return null;
      if (!s) return null;
      var v = m51Eval(s);
      if (v === null) return null;
      return P(E(s + ' = □'), A_num(F(v), String(v)), s + ' = ' + v);
    }, 6000);
  };

  global.GENS3 = G;
})(typeof window !== 'undefined' ? window : globalThis);
