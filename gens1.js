/* 일일 연산 챌린지 v3 — 유형별 문제 생성기 (잠수네 캡처 구성) */
(function (global) {
  'use strict';
  var M = global.MD3;
  var ri = M.ri, pick = M.pick, shuffle = M.shuffle, F = M.F, BL = M.BL, esc = M.esc, E = M.E;
  var A_num = M.A_num, A_series = M.A_series, A_sym = M.A_sym, A_time = M.A_time, A_clock = M.A_clock;
  var A_rem = M.A_rem, A_grid = M.A_grid, A_custom = M.A_custom, P = M.P, numP = M.numP, intP = M.intP;
  var clockSvg = M.clockSvg, clockEmpty = M.clockEmpty, diagSplit = M.diagSplit, diagCombine = M.diagCombine;
  var tableHTML = M.tableHTML, between = M.between, parseSpec = M.parseSpec, frac = M.frac, gcd = M.gcd, lcm = M.lcm;

  var G = {};

  // ---------- 유틸 ----------
  function retry(rng, fn, n) { n = n || 800; for (var i = 0; i < n; i++) { var r = fn(); if (r !== null && r !== undefined && r !== false) return r; } throw new Error('retry'); }
  function carriesOfAdd(a, b) {
    var A = String(a).split('').reverse(), B = String(b).split('').reverse(), c = 0, n = 0;
    for (var i = 0; i < Math.max(A.length, B.length); i++) { var s = (+A[i] || 0) + (+B[i] || 0) + c; if (s >= 10) { n++; c = 1; } else c = 0; }
    return n;
  }
  function borrowsOfSub(a, b) {
    var A = String(a).split('').reverse(), B = String(b).split('').reverse(), c = 0, n = 0;
    for (var i = 0; i < A.length; i++) { var d = (+A[i] || 0) - (+B[i] || 0) - c; if (d < 0) { n++; c = 1; } else c = 0; }
    return n;
  }
  function horiz(a, op, b) { return E(a + ' ' + op + ' ' + b + ' = □'); }
  function vertHTML(a, b, op, resLen) { return M.vArith(a, b, op, resLen); }

  // =====================================================
  //  1학년
  // =====================================================
  // 가르기 / 모으기 (사각형 3개 + 대각선)
  G.split = function (rng, p) {
    var mode = p.mode || 'split';
    var n = ri(rng, 2, p.max || 9);
    if (mode === 'combine') {
      var x = ri(rng, 1, n - 1), y = n - x;
      return intP(diagCombine(x, y, BL), n, x + ' + ' + y + ' = ' + n);
    }
    var a = ri(rng, 1, n - 1), b = n - a;
    if (rng() < 0.5) return intP(diagSplit(n, BL, b), a, n + ' = ' + a + ' + ' + b);
    return intP(diagSplit(n, a, BL), b, n + ' = ' + a + ' + ' + b);
  };
  // 모든 방법으로 가르기 — 표의 한 칸
  G.splitAll = function (rng, p) {
    var n = ri(rng, 4, 9);
    var pairs = [];
    for (var i = 1; i < n; i++) pairs.push([i, n - i]);
    var hide = ri(rng, 0, pairs.length - 1);
    var cells = pairs.map(function (pr, i) {
      return '<span class="sacell">' + n + ' = ' + pr[0] + ' + ' + (i === hide ? BL : pr[1]) + '</span>';
    });
    var ans = pairs[hide][1];
    return P('<span class="splitall">' + cells.join('') + '</span>', A_num(F(ans), String(ans)), n + ' = ' + pairs[hide][0] + ' + ' + ans);
  };
  // 덧셈/뺄셈 (자리·받아올림·받아내림 지정)
  G.addsub = function (rng, p) {
    var op = p.op || '+';
    if (op === '±') op = rng() < 0.5 ? '+' : '-';
    var a, b;
    if (p.fixedA !== undefined) a = p.fixedA;
    else a = between(rng, parseSpec(p.a));
    if (p.fixedB !== undefined) b = p.fixedB;
    else b = between(rng, parseSpec(p.b));
    if (op === '+') {
      if (p.sumMax && a + b > p.sumMax) b = Math.max(1, p.sumMax - a);
      if (p.carry !== undefined && carriesOfAdd(a, b) !== p.carry) return null;
      var s = a + b;
      var html = p.form === 'v' ? vertHTML(a, b, '+', String(s).length) : horiz(a, '+', b);
      return intP(html, s, a + ' + ' + b + ' = ' + s);
    }
    if (p.diffMax && a - b > p.diffMax) b = a - p.diffMax;
    if (a <= b) return null;
    if (p.borrow !== undefined && borrowsOfSub(a, b) !== p.borrow) return null;
    var d = a - b;
    var h2 = p.form === 'v' ? vertHTML(a, b, '−', String(d).length) : horiz(a, '−', b);
    return intP(h2, d, a + ' − ' + b + ' = ' + d);
  };
  // 세 수 계산 (몇+몇+몇, 몇-몇-몇, 몇+몇-몇)
  G.three = function (rng, p) {
    var patt = p.patt || '++';
    var max = p.max || 9;
    var a = p.aBig ? ri(rng, 11, 89) : ri(rng, 1, max);
    var b = p.bBig ? ri(rng, 11, 49) : ri(rng, 1, max);
    var c = p.cBig ? ri(rng, 11, 49) : ri(rng, 1, max);
    var v = a, expr = String(a), op;
    for (var i = 0; i < 2; i++) {
      op = patt[i];
      var nb = i === 0 ? b : c;
      if (op === '+') { if (v + nb > (p.sumMax || 999)) return null; v += nb; }
      else { if (v - nb < 0) return null; v -= nb; }
    }
    expr = a + ' ' + patt[0] + ' ' + b + ' ' + patt[1] + ' ' + c;
    if (p.tenPair) { // 두 수의 합이 10 (보수 활용)
      if (b + c !== 10) return null; expr = a + ' + ' + b + ' + ' + c; v = a + 10;
    }
    return intP(E(expr + ' = □'), v, expr + ' = ' + v);
  };
  // 10이 되는 더하기 / 10에서 빼기
  G.ten = function (rng, p) {
    if (p.mode === 'sub') {
      var a = ri(rng, 1, 9);
      if (rng() < 0.5) return intP(E('10 − □ = ' + (10 - a)), a, '10 − ' + a + ' = ' + (10 - a));
      return intP(E('10 − ' + a + ' = □'), 10 - a, '10 − ' + a + ' = ' + (10 - a));
    }
    var x = ri(rng, 1, 9);
    if (rng() < 0.5) return intP(E('□ + ' + x + ' = 10'), 10 - x, (10 - x) + ' + ' + x + ' = 10');
    return intP(E(x + ' + □ = 10'), 10 - x, x + ' + ' + (10 - x) + ' = 10');
  };
  // 수의 크기 비교 (두 수 / 세 수)
  G.compare = function (rng, p) {
    var lo = p.lo || 1, hi = p.hi || 50;
    var a = ri(rng, lo, hi), b = ri(rng, lo, hi);
    if (p.mode === 'three') {
      var c = ri(rng, lo, hi);
      if (a === b || b === c || a === c) return null;
      var arr = [a, b, c];
      if (rng() < 0.5) {
        var mx = Math.max(a, b, c);
        return P('<span class="qline"><span class="qtext">' + a + ', ' + b + ', ' + c + ' 중에서 가장 큰 수</span>' + BL + '</span>', A_num(F(mx), String(mx)), a + ', ' + b + ', ' + c + ' → 가장 큰 수 ' + mx);
      }
      var mn = Math.min(a, b, c);
      return P('<span class="qline"><span class="qtext">' + a + ', ' + b + ', ' + c + ' 중에서 가장 작은 수</span>' + BL + '</span>', A_num(F(mn), String(mn)), a + ', ' + b + ', ' + c + ' → 가장 작은 수 ' + mn);
    }
    if (a === b && rng() < 0.7) b = a + 1 > hi ? a - 1 : a + 1;
    var sym = a > b ? '>' : (a < b ? '<' : '=');
    return P(E(a + ' □ ' + b), A_sym(sym), a + ' ' + sym + ' ' + b);
  };
  // 곱셈구구 (한 단 집중 / 종합)
  G.gugudan = function (rng, p) {
    var dan = p.dan;
    if (dan === 'mix') { dan = ri(rng, 1, 9); }
    else if (Array.isArray(dan)) { dan = pick(rng, dan); }
    var n = ri(rng, 1, 9);
    var s = dan * n;
    if (rng() < 0.5) return intP(E(dan + ' × ' + n + ' = □'), s, dan + ' × ' + n + ' = ' + s);
    return intP(E(n + ' × ' + dan + ' = □'), s, n + ' × ' + dan + ' = ' + s);
  };
  // 곱셈구구에서 □ 안의 수
  G.guguBox = function (rng, p) {
    var dan = ri(rng, 2, 9), n = ri(rng, 2, 9), s = dan * n;
    var t = ri(rng, 1, 3);
    if (t === 1) return intP(E('□ × ' + n + ' = ' + s), dan, dan + ' × ' + n + ' = ' + s);
    if (t === 2) return intP(E(dan + ' × □ = ' + s), n, dan + ' × ' + n + ' = ' + s);
    return intP(E('□ × □ = ' + s), dan, dan + ' × ' + n + ' = ' + s, A_num(F(s), String(s)));
  };
  // 여러 가지 방법으로 덧셈/뺄셈 (보수·자리끼리)
  G.method = function (rng, p) {
    var op = p.op || '+';
    if (op === '+') {
      var a = ri(rng, 21, 79), b = ri(rng, 11, 49);
      if (a + b > 99) return null;
      var t = ri(rng, 1, 2);
      if (t === 1) { // b를 10의 보수로 만들어 더하고 빼기
        var up = 10 - (b % 10);
        if (up === 10) return null;
        return P(E(a + ' + ' + b + ' = ' + a + ' + ' + (b + up) + ' − □'), A_num(F(up), String(up)), a + ' + ' + b + ' = ' + (a + b));
      }
      return P(E(a + ' + ' + b + ' = ' + a + ' + ' + Math.floor(b / 10) * 10 + ' + □'), A_num(F(b % 10), String(b % 10)), a + ' + ' + b + ' = ' + (a + b));
    }
    var x = ri(rng, 31, 99), y = ri(rng, 11, 29);
    if (x - y < 0) return null;
    var t2 = ri(rng, 1, 2);
    if (t2 === 1) {
      var add = 10 - (y % 10);
      if (add === 10) return null;
      return P(E(x + ' − ' + y + ' = ' + x + ' − ' + (y + add) + ' + □'), A_num(F(add), String(add)), x + ' − ' + y + ' = ' + (x - y));
    }
    return P(E(x + ' − ' + y + ' = ' + x + ' − ' + Math.floor(y / 10) * 10 + ' − □'), A_num(F(y % 10), String(y % 10)), x + ' − ' + y + ' = ' + (x - y));
  };
  // 덧셈식↔뺄셈식 만들기
  G.relEq = function (rng, p) {
    var a = ri(rng, p.lo || 3, p.hi || 9), b = ri(rng, p.lo || 3, p.hi || 9);
    var s = a + b;
    if (p.mode === 'sub') { // 뺄셈식을 보고 덧셈식
      return P('<span class="qline multi"><span class="qtext">' + s + ' − ' + b + ' = ' + a + '</span><span class="qtext">덧셈식으로 나타내면?</span></span>' + BL, A_num(F(s), String(s)), s + ' − ' + b + ' = ' + a + ' → ' + a + ' + ' + b + ' = ' + s);
    }
    return P('<span class="qline multi"><span class="qtext">' + a + ' + ' + b + ' = ' + s + '</span><span class="qtext">뺄셈식으로 나타내면?</span></span>' + BL, A_num(F(a), String(a)), a + ' + ' + b + ' = ' + s + ' → ' + s + ' − ' + b + ' = ' + a);
  };
  // 식에서 □의 값
  G.boxVal = function (rng, p) {
    var big = p.big || false;
    var a, b, v, html, kind = ri(rng, 1, 4);
    if (p.mode === 'add') {
      a = big ? ri(rng, 20, 80) : ri(rng, 2, 9); b = big ? ri(rng, 10, 40) : ri(rng, 2, 9);
      if (p.carry === 1 && carriesOfAdd(a, b) !== 1) return null;
      if (kind === 1) return intP(E('□ − ' + b + ' = ' + a), a + b, (a + b) + ' − ' + b + ' = ' + a);
      if (kind === 2) return intP(E(a + ' + □ = ' + (a + b)), b, a + ' + ' + b + ' = ' + (a + b));
      if (kind === 3) return intP(E('□ + ' + b + ' = ' + (a + b)), a, a + ' + ' + b + ' = ' + (a + b));
      return intP(E((a + b) + ' − □ = ' + a), b, (a + b) + ' − ' + b + ' = ' + a);
    }
    a = big ? ri(rng, 30, 99) : ri(rng, 5, 9); b = ri(rng, 1, a - 1);
    if (p.borrow === 1 && borrowsOfSub(a, b) !== 1) return null;
    if (kind === 1) return intP(E(a + ' − □ = ' + (a - b)), b, a + ' − ' + b + ' = ' + (a - b));
    if (kind === 2) return intP(E('□ − ' + b + ' = ' + (a - b)), a, a + ' − ' + b + ' = ' + (a - b));
    if (kind === 3) return intP(E(a + ' − □ = ' + b), a - b, a + ' − ' + (a - b) + ' = ' + b);
    return intP(E('□ + ' + b + ' = ' + a), a - b, (a - b) + ' + ' + b + ' = ' + a);
  };
  // 단위 환산 (길이·들이·무게)
  G.unitConv = function (rng, p) {
    var k = p.kind;
    if (k === 'mmcm') { var mm = ri(rng, 11, 89) * 10; return intP(E(mm + ' mm = □ cm'), mm / 10, mm + ' mm = ' + (mm / 10) + ' cm'); }
    if (k === 'cmmm') { var cm = ri(rng, 2, 9) * 10 + ri(rng, 1, 9); return intP(E(cm + ' cm = □ mm'), cm * 10, cm + ' cm = ' + (cm * 10) + ' mm'); }
    if (k === 'cmm') { var c2 = ri(rng, 2, 9); return intP(E(c2 + ' m = □ cm'), c2 * 100, c2 + ' m = ' + (c2 * 100) + ' cm'); }
    if (k === 'mcm') { var c3 = ri(rng, 2, 9) * 100 + ri(rng, 1, 9) * 10; return intP(E(c3 + ' cm = □ m'), c3 / 100, c3 + ' cm = ' + (c3 / 100) + ' m'); }
    if (k === 'mkm') { var m = ri(rng, 1, 9) * 1000 + ri(rng, 1, 9) * 100; return intP(E(m + ' m = □ km'), m / 1000, m + ' m = ' + (m / 1000) + ' km'); }
    if (k === 'kmm') { var km = ri(rng, 2, 9); var mm2 = ri(rng, 1, 9) * 100;
      return P(E(km + ' km ' + mm2 + ' m = □ m'), A_num(F(km * 1000 + mm2), String(km * 1000 + mm2)), km + ' km ' + mm2 + ' m = ' + (km * 1000 + mm2) + ' m'); }
    if (k === 'seccmin') { var sec = ri(rng, 2, 9) * 60; return intP(E(sec + ' 초 = □ 분'), sec / 60, sec + ' 초 = ' + (sec / 60) + ' 분'); }
    if (k === 'minsec') { var mn = ri(rng, 2, 9); return intP(E(mn + ' 분 = □ 초'), mn * 60, mn + ' 분 = ' + (mn * 60) + ' 초'); }
    if (k === 'minsec2') { var m2 = ri(rng, 2, 9), s2 = ri(rng, 1, 9) * 10; return intP(E(m2 + ' 분 ' + s2 + ' 초 = □ 초'), m2 * 60 + s2, m2 + ' 분 ' + s2 + ' 초 = ' + (m2 * 60 + s2) + ' 초'); }
    if (k === 'hourmin') { var hr = ri(rng, 2, 5), mi = ri(rng, 1, 5) * 10; return intP(E(hr + ' 시간 ' + mi + ' 분 = □ 분'), hr * 60 + mi, hr + ' 시간 ' + mi + ' 분 = ' + (hr * 60 + mi) + ' 분'); }
    if (k === 'mlL') { var ml = ri(rng, 1, 9) * 1000 + ri(rng, 1, 9) * 100; return intP(E(ml + ' mL = □ L'), ml / 1000, ml + ' mL = ' + (ml / 1000) + ' L'); }
    if (k === 'Lml') { var L = ri(rng, 2, 9), mm3 = ri(rng, 1, 9) * 50;
      return P(E(L + ' L ' + mm3 + ' mL = □ mL'), A_num(F(L * 1000 + mm3), String(L * 1000 + mm3)), L + ' L ' + mm3 + ' mL = ' + (L * 1000 + mm3) + ' mL'); }
    if (k === 'gkg') { var g = ri(rng, 1, 9) * 1000 + ri(rng, 1, 9) * 100; return intP(E(g + ' g = □ kg'), g / 1000, g + ' g = ' + (g / 1000) + ' kg'); }
    if (k === 'kgg') { var kg = ri(rng, 2, 9), gg = ri(rng, 1, 9) * 100;
      return P(E(kg + ' kg ' + gg + ' g = □ g'), A_num(F(kg * 1000 + gg), String(kg * 1000 + gg)), kg + ' kg ' + gg + ' g = ' + (kg * 1000 + gg) + ' g'); }
    if (k === 'kmcm') { var kmv = ri(rng, 2, 9), mv = ri(rng, 1, 9) * 100;
      return P(E(kmv + ' km ' + mv + ' m = □ cm'), A_num(F(kmv * 100000 + mv * 100), String(kmv * 100000 + mv * 100)), kmv + ' km ' + mv + ' m = ' + (kmv * 100000 + mv * 100) + ' cm'); }
    throw new Error('unitConv kind ' + k);
  };
  // 단위가 있는 합·차 (길이/들이/무게/시간)
  G.unitsum = function (rng, p) {
    var kind = p.kind, op = p.op || '+', form = p.form || 'h';
    if (kind === 'length') {
      var a = ri(rng, 11, 88), b = ri(rng, 11, 88);
      if (op === '-' && a <= b) return null;
      var r = op === '+' ? a + b : a - b;
      var expr = a + ' cm ' + (op === '+' ? '+' : '−') + ' ' + b + ' cm';
      return P(E(expr + ' = □ cm'), A_num(F(r), String(r) + ' cm'), expr + ' = ' + r + ' cm');
    }
    if (kind === 'vol') {
      var L1 = ri(rng, 2, 8), m1 = ri(rng, 0, 9) * 100, L2 = ri(rng, 1, 5), m2 = ri(rng, 0, 9) * 100;
      var t1 = L1 * 1000 + m1, t2 = L2 * 1000 + m2;
      if (op === '-' && t1 <= t2) return null;
      var res = op === '+' ? t1 + t2 : t1 - t2;
      var expr2 = L1 + ' L ' + m1 + ' mL ' + (op === '+' ? '+' : '−') + ' ' + L2 + ' L ' + m2 + ' mL';
      return P(E(expr2 + ' = □ L □ mL'), A_num(F(t1), String(t1)), expr2 + ' = ' + Math.floor(res / 1000) + ' L ' + (res % 1000) + ' mL', 'volunit');
    }
    if (kind === 'mass') {
      var g1 = ri(rng, 1, 5), gg1 = ri(rng, 0, 9) * 100, g2 = ri(rng, 1, 3), gg2 = ri(rng, 0, 9) * 100;
      var s1 = g1 * 1000 + gg1, s2 = g2 * 1000 + gg2;
      if (op === '-' && s1 <= s2) return null;
      var r2 = op === '+' ? s1 + s2 : s1 - s2;
      var expr3 = g1 + ' kg ' + gg1 + ' g ' + (op === '+' ? '+' : '−') + ' ' + g2 + ' kg ' + gg2 + ' g';
      return P(E(expr3 + ' = □ kg □ g'), A_num(F(s1), String(s1)), expr3 + ' = ' + Math.floor(r2 / 1000) + ' kg ' + (r2 % 1000) + ' g', 'massunit');
    }
    if (kind === 'time') {
      var h1 = ri(rng, 1, 4), min1 = ri(rng, 1, 11) * 5, h2 = ri(rng, 1, 3), min2 = ri(rng, 1, 11) * 5;
      var tot1 = h1 * 60 + min1, tot2 = h2 * 60 + min2;
      if (op === '-' && tot1 <= tot2) return null;
      var tot = op === '+' ? tot1 + tot2 : tot1 - tot2;
      var expr4 = h1 + '시간 ' + min1 + '분 ' + (op === '+' ? '+' : '−') + ' ' + h2 + '시간 ' + min2 + '분';
      return P(E(expr4 + ' = □시간 □분'), A_num(F(tot1), fmtHM(tot1)), expr4 + ' = ' + fmtHM(tot), 'timeunit');
    }
    throw new Error('unitsum ' + kind);
  };
  function fmtHM(min) { return Math.floor(min / 60) + '시간' + (min % 60 ? ' ' + (min % 60) + '분' : ''); }

  // 시계 — 읽기 / 그리기
  G.clock = function (rng, p) {
    var gran = p.gran || 'half';
    var h = ri(rng, 1, 12), m = 0;
    if (gran === 'half') m = rng() < 0.5 ? 0 : 30;
    else if (gran === '5') m = ri(rng, 0, 11) * 5;
    else if (gran === '1') m = ri(rng, 0, 59);
    if (p.mode === 'draw') { // 시각 보고 시계 그리기 → 아이 모드 인터랙티브
      var hs = h + '시' + (m ? ' ' + m + '분' : '');
      var html = '<span class="clockwrap"><span class="clockholder" data-h="' + h + '" data-m="' + m + '">' + clockEmpty() + '</span><span class="clabel">' + esc(h + '시') + (m ? '<small>' + esc(m + '분') + '</small>' : '') + '</span></span>';
      return P(html, A_clock(h, m), hs + ' → 시계에 그리기', 'clock');
    }
    return P('<span class="clockwrap">' + clockSvg(h, m) + '<span class="clabel">' + BL + '</span></span>', A_time(h, m), h + '시 ' + (m ? m + '분' : '정각'));
  };

  // 10×10칸 표 (보충학습) — 한 세트 = 100칸
  G.grid100 = function (rng, p) {
    var op = p.op || '+';
    var cols, rows;
    if (p.head === 'digit') { cols = shuffle(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); rows = shuffle(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); }
    else if (p.head === 'digit1') { cols = shuffle(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); rows = shuffle(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); }
    else if (p.head === 'sub') { cols = shuffle(rng, [11, 12, 13, 14, 15, 16, 17, 18, 19, 20]); rows = shuffle(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); }
    else { // 두 자리 수
      var pool = []; while (pool.length < 20) { var v = ri(rng, 11, 79); if (pool.indexOf(v) < 0) pool.push(v); }
      cols = pool.slice(0, 10); rows = pool.slice(10, 20);
    }
    var vals = [], html = '<table class="g100"><thead><tr><th class="corner">' + op + '</th>';
    cols.forEach(function (c) { html += '<th>' + c + '</th>'; });
    html += '</tr></thead><tbody>';
    rows.forEach(function (r) {
      html += '<tr><th>' + r + '</th>';
      var rowVals = [];
      cols.forEach(function (c) {
        var v = op === '+' ? r + c : (op === '−' || op === '-') ? c - r : r * c;
        rowVals.push(v);
        html += '<td data-v="' + v + '"></td>';
      });
      vals.push(rowVals);
      html += '</tr>';
    });
    html += '</tbody></table>';
    var ans = A_grid(vals);
    ans.html = '100칸';
    return P(html, ans, op + ' 표 100칸', 'grid');
  };

  // =====================================================
  //  곱셈 / 나눗셈 (2~4학년)
  // =====================================================
  G.mul = function (rng, p) {
    var a = p.fixedA !== undefined ? p.fixedA : between(rng, parseSpec(p.a));
    var b = p.fixedB !== undefined ? p.fixedB : between(rng, parseSpec(p.b));
    var s = a * b;
    if (p.minProd && s < p.minProd) return null;
    var ad = String(a).split('').map(Number), bd = String(b).split('').map(Number);
    if (p.carryOnes !== undefined) { // 일의 자리에서 올림
      var oc = (ad[ad.length - 1] * (bd[bd.length - 1])) >= 10;
      if (oc !== !!p.carryOnes) return null;
    }
    if (p.carryTens !== undefined) { // 십의 자리 올림
      var tc = ad.length > 1 && ad[0] * bd[bd.length - 1] >= 10;
      if (tc !== !!p.carryTens) return null;
    }
    if (p.noCarry) { // 올림 없음
      for (var i = 0; i < ad.length; i++) if (ad[i] * (bd[bd.length - 1]) >= 10) return null;
    }
    if (p.form === 'v') {
      var lines = p.lines || (bd.length > 1 ? 2 : 1);
      return P(M.vArith ? vMulHTML(a, b, String(s).length, lines) : '', A_num(F(s), String(s)), a + ' × ' + b + ' = ' + s);
    }
    return P(E(a + ' × ' + b + ' = □'), A_num(F(s), String(s)), a + ' × ' + b + ' = ' + s);
  };
  function vMulHTML(a, b, resLen, lines) {
    a = String(a); b = String(b);
    var w = Math.max(a.length, b.length) + 1;
    var rows = '<div class="vr">' + vc(padL(a, w)) + '</div><div class="vr"><span class="vc op">×</span>' + vc(padL(b, w - 1)) + '</div><div class="vline"></div>';
    var n = lines || 1;
    for (var i = 0; i < n; i++) rows += '<div class="vr res"><span class="vc op"></span><span class="blank vblank" style="min-width:calc(' + (i === 0 ? resLen : w) + ' * 1.28em)"></span></div>';
    return '<span class="vert">' + rows + '</span>';
  }
  function padL(s, n) { while (s.length < n) s = ' ' + s; return s; }
  function vc(s) { var o = ''; for (var i = 0; i < s.length; i++) o += s[i] === ' ' ? '<span class="vc"></span>' : '<span class="vc">' + s[i] + '</span>'; return o; }

  G.div = function (rng, p) {
    var a = between(rng, parseSpec(p.a)), b = between(rng, parseSpec(p.b));
    if (b === 0) return null;
    var q = Math.floor(a / b), r = a % b;
    if (p.rem === false && r !== 0) return null;
    if (p.rem === true && r === 0) return null;
    if (p.qdigits && String(q).length !== p.qdigits) return null;
    if (p.borrow !== undefined) {
      var hasBorrow = String(q).length < String(a).length;
      if (hasBorrow !== !!p.borrow) return null;
    }
    if (q === 0) return null;
    var html;
    if (p.form === 'v') html = M.longDiv(a, b, String(q).length) + (p.wl ? M.workLines(p.wl) : '');
    else html = E(a + ' ÷ ' + b + ' = □');
    if (r === 0) return intP(html, q, a + ' ÷ ' + b + ' = ' + q);
    return P(html, A_rem(F(q), F(r), q + ' ⋯ ' + r), a + ' ÷ ' + b + ' = ' + q + ' ⋯ ' + r);
  };
  // 나눗셈의 검산
  G.divcheck = function (rng, p) {
    var b = ri(rng, 3, 9), q = ri(rng, 3, 9), r = ri(rng, 1, b - 1), a = b * q + r;
    var t = ri(rng, 1, 2);
    if (t === 1) return intP(E(b + ' × ' + q + ' + □ = ' + a), r, b + ' × ' + q + ' + ' + r + ' = ' + a);
    return intP(E('□ × ' + q + ' + ' + r + ' = ' + a), b, b + ' × ' + q + ' + ' + r + ' = ' + a);
  };
  // 곱셈과 나눗셈의 관계
  G.muldivrel = function (rng, p) {
    var a = ri(rng, 2, 9), b = ri(rng, 2, 9), s = a * b;
    if (p.dir === 'div') return intP(E(a + ' × ' + b + ' = ' + s + '  →  ' + s + ' ÷ ' + b + ' = □'), a, s + ' ÷ ' + b + ' = ' + a);
    return intP(E(s + ' ÷ ' + a + ' = ' + b + '  →  ' + a + ' × □ = ' + s), b, a + ' × ' + b + ' = ' + s);
  };
  // 나눗셈을 곱셈으로 나타내기 (식 자체를 답으로)
  G.divtomul = function (rng, p) {
    var t = ri(rng, 1, 3);
    var a, b;
    if (t === 1) { b = ri(rng, 2, 9); a = b * ri(rng, 2, 9); }        // 자연수÷자연수(약수)
    else if (t === 2) { b = ri(rng, 2, 9); a = ri(rng, 2, 9); }         // 임의의 자연수
    else { b = ri(rng, 2, 12); a = ri(rng, 2, 12); }
    var ansStr = a + ' × 1/' + b;
    var check = function (s) {
      var m = String(s).replace(/\s+/g, '').match(/^(\d+)×(?:1\/(\d+)|(\d+)\/(\d+))$/);
      if (!m) return false;
      if (+m[1] !== a) return false;
      if (m[2]) return +m[2] === b;
      return (+m[3] / +m[4]) === 1 / b;
    };
    return P(E(a + ' ÷ ' + b + ' = □'), A_custom(check, a + ' × 1/' + b, '예: ' + a + ' × 1/' + b), a + ' ÷ ' + b + ' = ' + a + ' × 1/' + b, 'expr');
  };

  global.GENS3 = G;
})(typeof window !== 'undefined' ? window : globalThis);
