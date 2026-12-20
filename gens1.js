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
  // 모든 방법으로 가르기·모으기 — 도식(위 1칸→아래 2칸 / 위 2칸→아래 1칸), 0 포함 랜덤
  G.splitAll = function (rng, p) {
    var n = ri(rng, 1, 9);
    var a = ri(rng, 0, n), b = n - a;
    if (rng() < 0.5) {
      // 가르기: 위 n → 아래 a, b 중 하나를 빈칸
      if (rng() < 0.5) return intP(diagSplit(n, BL, b), a, n + ' = ' + a + ' + ' + b);
      return intP(diagSplit(n, a, BL), b, n + ' = ' + a + ' + ' + b);
    }
    // 모으기: 위 a, b → 아래 n (위 두 칸 또는 아래 칸을 빈칸)
    var t = ri(rng, 0, 2);
    if (t === 0) return intP(diagCombine(BL, b, n), a, a + ' + ' + b + ' = ' + n);
    if (t === 1) return intP(diagCombine(a, BL, n), b, a + ' + ' + b + ' = ' + n);
    return intP(diagCombine(a, b, BL), n, a + ' + ' + b + ' = ' + n);
  };
  // 1학년 세로셈: 점선 격자 결과 칸에 한 자리씩 입력 (십의 자리·일의 자리)
  function g1FigP(a, b, op, res, sol) {
    var ans = A_num(F(res), String(res));
    ans.ui = { kind: 'boxes', join: 'concat', need: [1], max: [1, 1], start: 1 };
    ans.parts = [res >= 10 ? String(Math.floor(res / 10)) : '', String(res % 10)];
    return P(M.vArithG1(a, b, op), ans, sol);
  }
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
      if (p.sumMin !== undefined && s < p.sumMin) return null; // 1-2 받아올림 덧셈은 합이 11~18
      if (p.sumMax !== undefined && s > p.sumMax) return null;
      if (p.form === 'v' && p.g1) return g1FigP(a, b, '+', s, a + ' + ' + b + ' = ' + s);
      var html = p.form === 'v' ? vertHTML(a, b, '+', String(s).length) : horiz(a, '+', b);
      return intP(html, s, a + ' + ' + b + ' = ' + s);
    }
    if (p.diffMax && a - b > p.diffMax) b = a - p.diffMax;
    if (a <= b) return null;
    if (p.borrow !== undefined && borrowsOfSub(a, b) !== p.borrow) return null;
    var d = a - b;
    if (p.form === 'v' && p.g1) return g1FigP(a, b, '-', d, a + ' − ' + b + ' = ' + d);
    var h2 = p.form === 'v' ? vertHTML(a, b, '−', String(d).length) : horiz(a, '−', b);
    return intP(h2, d, a + ' − ' + b + ' = ' + d);
  };
  // 세 수 계산 (몇+몇+몇, 몇-몇-몇, 몇+몇-몇)
  G.three = function (rng, p) {
    var patt = p.patt || '++';
    var max = p.max || 9;
    var a, b, c, v, expr;
    if (p.tenPair) { // 두 수의 합이 10 (보수 활용): 세 경우를 고르게 랜덤으로
      var t = ri(rng, 0, 2);
      if (t === 0) { a = ri(rng, 1, 9); b = 10 - a; c = ri(rng, 1, 9); } // 첫째+둘째=10
      else if (t === 1) { a = ri(rng, 1, 9); c = 10 - a; b = ri(rng, 1, 9); } // 첫째+셋째=10
      else { b = ri(rng, 1, 9); c = 10 - b; a = ri(rng, 1, 9); } // 둘째+셋째=10
      expr = a + ' + ' + b + ' + ' + c; v = a + b + c;
      return intP(E(expr + ' = □'), v, expr + ' = ' + v);
    }
    a = p.aBig ? ri(rng, 11, 89) : ri(rng, 1, max);
    b = p.bBig ? ri(rng, 11, 49) : ri(rng, 1, max);
    c = p.cBig ? ri(rng, 11, 49) : ri(rng, 1, max);
    v = a;
    for (var i = 0; i < 2; i++) {
      var op = patt[i], nb = i === 0 ? b : c;
      if (op === '+') { if (v + nb > (p.sumMax || 999)) return null; v += nb; }
      else { if (v - nb < 0) return null; v -= nb; }
    }
    expr = a + ' ' + patt[0] + ' ' + b + ' ' + patt[1] + ' ' + c;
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
    var dan0 = p.dan;
    if (dan0 === 'mix') { // 종합만 순서를 섞는다
      var dm = ri(rng, 1, 9), nm = ri(rng, 1, 9), sm = dm * nm;
      if (rng() < 0.5) return intP(E(nm + ' × ' + dm + ' = □'), sm, nm + ' × ' + dm + ' = ' + sm);
      return intP(E(dm + ' × ' + nm + ' = □'), sm, dm + ' × ' + nm + ' = ' + sm);
    }
    if (Array.isArray(dan0)) { // 1의 단과 0의 단 — 단이 항상 곱하기 앞
      var d1 = pick(rng, dan0), n1 = ri(rng, 1, 9), s1 = d1 * n1;
      return intP(E(d1 + ' × ' + n1 + ' = □'), s1, d1 + ' × ' + n1 + ' = ' + s1);
    }
    // 'N의 단' (2~9): 단이 항상 곱하기 앞에 온다 (2 × 3, 3 × 2가 아니라).
    // 한 단의 사실은 9개뿐이라, 10문제 세트는 'N × 1'~'N × 9' + 'N × □ = 답' 1문제로 채운다.
    if (!p.__gbag || p.__gbagDan !== dan0 || !p.__gbag.length) {
      var bag = []; for (var bi = 1; bi <= 9; bi++) bag.push({ n: bi, box: false });
      bag.push({ n: ri(rng, 1, 9), box: true });
      p.__gbag = shuffle(rng, bag); p.__gbagDan = dan0;
    }
    var it = p.__gbag.pop();
    var s2 = dan0 * it.n;
    if (it.box) return intP(E(dan0 + ' × □ = ' + s2), it.n, dan0 + ' × ' + it.n + ' = ' + s2);
    return intP(E(dan0 + ' × ' + it.n + ' = □'), s2, dan0 + ' × ' + it.n + ' = ' + s2);
  };
  // 곱셈구구에서 □ 안의 수
  G.guguBox = function (rng, p) {
    var dan = ri(rng, 2, 9), n = ri(rng, 2, 9), s = dan * n;
    if (rng() < 0.5) return intP(E('□ × ' + n + ' = ' + s), dan, dan + ' × ' + n + ' = ' + s);
    return intP(E(dan + ' × □ = ' + s), n, dan + ' × ' + n + ' = ' + s);
  };
  // 여러 가지 방법으로 덧셈·뺄셈하기 — 가지치기 도식 2종 (순차 ①→② / 십의 자리·일의 자리 따로 ①,②→③)
  // v3.5: 두 수는 각 자리를 따로 놓고(두 자리 수 보장), 자릿수별로 선 끝을 정확히 맞춘다.
  //  · seq   : 분홍 = 첫째 수 전체 + 둘째 수의 십의 자리 → ①,  하늘 = ① + 둘째 수의 일의 자리 → ②
  //  · branch: 분홍 = 십의 자리끼리 → ①,  하늘 = 일의 자리끼리 → ②,  초록 = ① + ② → ③
  function mfigHTML(type, a, b, op) {
    var opS = op === '+' ? '+' : '−';
    var W = 324, H = 198;
    function pct(x, y, w, h) { return 'left:' + (x / W * 100).toFixed(2) + '%;top:' + (y / H * 100).toFixed(2) + '%;width:' + (w / W * 100).toFixed(2) + '%;height:' + (h / H * 100).toFixed(2) + '%'; }
    var pink = '#E45A9A', blue = '#4A9FD8', green = '#57B26A';
    var da = String(a), db = String(b);
    var aT = 102, aO = 126, opX = 162, bT = 198, bO = 222, ty = 36;
    var digits = '<text x="' + aT + '" y="' + ty + '" text-anchor="middle" font-size="30" font-weight="800" fill="#1d2433">' + da[0] + '</text>' +
      '<text x="' + aO + '" y="' + ty + '" text-anchor="middle" font-size="30" font-weight="800" fill="#1d2433">' + da[1] + '</text>' +
      '<text x="' + opX + '" y="' + ty + '" text-anchor="middle" font-size="30" font-weight="800" fill="#1d2433">' + opS + '</text>' +
      '<text x="' + bT + '" y="' + ty + '" text-anchor="middle" font-size="30" font-weight="800" fill="#1d2433">' + db[0] + '</text>' +
      '<text x="' + bO + '" y="' + ty + '" text-anchor="middle" font-size="30" font-weight="800" fill="#1d2433">' + db[1] + '</text>';
    var lines, labels, box1, box2, box3;
    if (type === 'seq') {
      lines = '<path d="M93 43 H135 M114 43 V64 M190 43 H206 M198 43 V64 M114 64 H198" stroke="' + pink + '" />' +
        '<path d="M126 125 H186 M156 125 V141 M214 43 H230 M222 43 V141 M156 141 H222" stroke="' + blue + '" />';
      labels = '<text x="156" y="81" text-anchor="middle" font-size="15" font-weight="700" fill="#8a8f9a">①</text>' +
        '<text x="189" y="157" text-anchor="middle" font-size="15" font-weight="700" fill="#8a8f9a">②</text>';
      box1 = '<span class="mbox" style="' + pct(111, 87, 90, 30) + '"><span class="blank mblk"></span></span>';
      box2 = '<span class="mbox" style="' + pct(144, 163, 90, 30) + '"><span class="blank mblk"></span></span>';
    } else {
      lines = '<path d="M94 43 H110 M102 43 V64 M190 43 H206 M198 43 L102 64" stroke="' + pink + '" />' +
        '<path d="M118 43 H134 M126 43 L222 64 M214 43 H230 M222 43 V64" stroke="' + blue + '" />' +
        '<path d="M72 125 H132 M102 125 V141 M192 125 H252 M222 125 V141 M102 141 H222" stroke="' + green + '" />';
      labels = '<text x="102" y="81" text-anchor="middle" font-size="15" font-weight="700" fill="#8a8f9a">①</text>' +
        '<text x="222" y="81" text-anchor="middle" font-size="15" font-weight="700" fill="#8a8f9a">②</text>' +
        '<text x="162" y="157" text-anchor="middle" font-size="15" font-weight="700" fill="#8a8f9a">③</text>';
      box1 = '<span class="mbox" style="' + pct(57, 87, 90, 30) + '"><span class="blank mblk"></span></span>';
      box2 = '<span class="mbox" style="' + pct(177, 87, 90, 30) + '"><span class="blank mblk"></span></span>';
      box3 = '<span class="mbox" style="' + pct(117, 163, 90, 30) + '"><span class="blank mblk"></span></span>';
    }
    var svg = '<svg class="mlines" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<g fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' + lines + '</g>' +
      digits + labels + '</svg>';
    return '<span class="mfig mfig-' + type + '">' + svg + box1 + box2 + (box3 || '') + '</span>';
  }
  G.method = function (rng, p) {
    var op = p.op || '+';
    var type = rng() < 0.5 ? 'seq' : 'branch';
    if (type === 'seq') {
      return retry(rng, function () {
        var a = ri(rng, 11, 88), b = ri(rng, 12, 88);
        var bo = b % 10; if (bo === 0) return null;
        if (op === '+') { if (a + b > 99) return null; }
        else { if (a <= b || a <= Math.floor(b / 10) * 10) return null; }
        var bt = Math.floor(b / 10) * 10;
        var v1 = op === '+' ? a + bt : a - bt;
        var v2 = op === '+' ? v1 + bo : v1 - bo;
        if (v1 < 0 || v2 < 0) return null;
        var ans = A_series([F(v1), F(v2)], v1 + ', ' + v2, true, '');
        ans.ui = { kind: 'boxes', max: [3, 3], need: [0, 1], join: 'comma' };
        ans.parts = [String(v1), String(v2)];
        return P(mfigHTML('seq', a, b, op), ans, a + ' ' + op + ' ' + b + ' (① ' + v1 + ', ② ' + v2 + ')');
      });
    }
    return retry(rng, function () {
      var a = ri(rng, 21, 88), b = ri(rng, 11, 78);
      var aT = Math.floor(a / 10), aO = a % 10, bT = Math.floor(b / 10), bO = b % 10;
      if (aO === 0 || bO === 0) return null;
      var v1, v2, v3;
      if (op === '+') { v1 = (aT + bT) * 10; v2 = aO + bO; v3 = v1 + v2; if (v3 > 99) return null; }
      else { if (aO <= bO || aT <= bT) return null; v1 = (aT - bT) * 10; v2 = aO - bO; v3 = v1 + v2; }
      if (v1 < 0 || v2 <= 0 || v3 <= 0) return null;
      var ans = A_series([F(v1), F(v2), F(v3)], v1 + ', ' + v2 + ', ' + v3, true, '');
      ans.ui = { kind: 'boxes', max: [3, 3, 3], need: [0, 1, 2], join: 'comma' };
      ans.parts = [String(v1), String(v2), String(v3)];
      return P(mfigHTML('branch', a, b, op), ans, a + ' ' + op + ' ' + b + ' (① ' + v1 + ', ② ' + v2 + ', ③ ' + v3 + ')');
    });
  };
  // 관계식 2줄(6칸) 채우기 공통 채점: 숫자 6개를 두 줄로 나누어 두 사실(순서 자유)과 맞는지 본다
  function relRowsCheck(facts) {
    return function (s) {
      var parts = String(s).split(/[,\s]+/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length; });
      if (parts.length !== 6) return false;
      var nums = parts.map(function (x) { var f = M.parseNum(x); return f && f.d === 1 ? f.n : null; });
      for (var i = 0; i < nums.length; i++) if (nums[i] === null) return false;
      var r1 = nums.slice(0, 3).join(','), r2 = nums.slice(3, 6).join(',');
      var f0 = facts[0].join(','), f1 = facts[1].join(',');
      if (f0 === f1) return r1 === f0 && r2 === f1;
      return (r1 === f0 && r2 === f1) || (r1 === f1 && r2 === f0);
    };
  }
  // 덧셈식↔뺄셈식 만들기 — 위 카드(주어진 식) → ↓ → 두 줄 식(6칸) 채우기 (v3.5 화살표 2단 틀)
  G.relEq = function (rng, p) {
    return retry(rng, function () {
      var a = ri(rng, p.lo || 10, p.hi || 40), b = ri(rng, p.lo || 10, p.hi || 40);
      var s = a + b; if (s > 99) return null;
      var ui = { kind: 'boxes', max: [2, 2, 2, 2, 2, 2], need: [0, 1, 2, 3, 4, 5], join: 'comma' };
      if (p.mode === 'sub') { // 뺄셈식을 보고 덧셈식 두 개
        var facts = [[a, b, s], [b, a, s]];
        var html = M.arrowFig(s + ' − ' + b + ' = ' + a, ['□ + □ = □', '□ + □ = □']);
        var ans = M.A_custom(relRowsCheck(facts), facts[0].join(', ') + ', ' + facts[1].join(', '), '');
        ans.ui = ui; ans.parts = [String(a), String(b), String(s), String(b), String(a), String(s)];
        return P(html, ans, s + ' − ' + b + ' = ' + a + ' → ' + a + ' + ' + b + ' = ' + s + ', ' + b + ' + ' + a + ' = ' + s);
      }
      var f2 = [[s, a, b], [s, b, a]];
      var html2 = M.arrowFig(a + ' + ' + b + ' = ' + s, ['□ − □ = □', '□ − □ = □']);
      var ans2 = M.A_custom(relRowsCheck(f2), f2[0].join(', ') + ', ' + f2[1].join(', '), '');
      ans2.ui = ui; ans2.parts = [String(s), String(a), String(b), String(s), String(b), String(a)];
      return P(html2, ans2, a + ' + ' + b + ' = ' + s + ' → ' + s + ' − ' + a + ' = ' + b + ', ' + s + ' − ' + b + ' = ' + a);
    });
  };
  // 식에서 □의 값
  G.boxVal = function (rng, p) {
    var big = p.big || false;
    var a, b, v, html, kind = ri(rng, 1, 4);
    if (p.mode === 'add') {
      if (big) {
        a = ri(rng, 20, 80); b = ri(rng, 10, 40);
        if (p.carry === 1 && carriesOfAdd(a, b) !== 1) return null;
      } else {
        // 1학년 1학기 3단원(9까지의 수): 합·피감수가 9 이하, 받아올림 없음
        b = ri(rng, 1, 8); a = ri(rng, 1, 9 - b);
      }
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
    if (k === 'minsec2') { var m2 = ri(rng, 2, 9), s2 = ri(rng, 1, 59); return intP(E(m2 + ' 분 ' + s2 + ' 초 = □ 초'), m2 * 60 + s2, m2 + ' 분 ' + s2 + ' 초 = ' + (m2 * 60 + s2) + ' 초'); }
    if (k === 'hourmin') { var hr = ri(rng, 2, 5), mi = ri(rng, 1, 5) * 10; return intP(E(hr + ' 시간 ' + mi + ' 분 = □ 분'), hr * 60 + mi, hr + ' 시간 ' + mi + ' 분 = ' + (hr * 60 + mi) + ' 분'); }
    if (k === 'mlL') { var ml = ri(rng, 1, 9) * 1000 + ri(rng, 1, 9) * 100; return intP(E(ml + ' mL = □ L'), ml / 1000, ml + ' mL = ' + (ml / 1000) + ' L'); }
    if (k === 'Lml') { var L = ri(rng, 2, 9), mm3 = ri(rng, 1, 9) * 50;
      return P(E(L + ' L ' + mm3 + ' mL = □ mL'), A_num(F(L * 1000 + mm3), String(L * 1000 + mm3)), L + ' L ' + mm3 + ' mL = ' + (L * 1000 + mm3) + ' mL'); }
    if (k === 'gkg') { var g = ri(rng, 1, 9) * 1000 + ri(rng, 1, 9) * 100; return intP(E(g + ' g = □ kg'), g / 1000, g + ' g = ' + (g / 1000) + ' kg'); }
    if (k === 'kgg') { var kg = ri(rng, 2, 9), gg = ri(rng, 1, 9) * 100;
      return P(E(kg + ' kg ' + gg + ' g = □ g'), A_num(F(kg * 1000 + gg), String(kg * 1000 + gg)), kg + ' kg ' + gg + ' g = ' + (kg * 1000 + gg) + ' g'); }
    if (k === 'kmcm') { var kmv = ri(rng, 2, 9), mv = ri(rng, 1, 9) * 100;
      return P(E(kmv + ' km ' + mv + ' m = □ cm'), A_num(F(kmv * 100000 + mv * 100), String(kmv * 100000 + mv * 100)), kmv + ' km ' + mv + ' m = ' + (kmv * 100000 + mv * 100) + ' cm'); }
    // 2-2 3단원 길이 단위 환산: cm ↔ m·cm
    if (k === 'mcmMix') {
      if (rng() < 0.5) {
        var cmv = ri(rng, 101, 999);
        if (cmv % 100 === 0) return null; // 0cm 같은 초과·빈 단위 방지
        var mm1 = Math.floor(cmv / 100), cc1 = cmv % 100;
        if (cc1 < 1 || cc1 > 99 || mm1 < 1 || mm1 > 9) return null;
        var aa = A_series([F(mm1), F(cc1)], mm1 + ' m ' + cc1 + ' cm', true, '');
        aa.ui = { kind: 'boxes', max: [1, 3], need: [0, 1], join: 'comma' };
        aa.parts = [String(mm1), String(cc1)];
        return P(E(cmv + 'cm = □m □cm'), aa, cmv + 'cm = ' + mm1 + 'm ' + cc1 + 'cm');
      }
      var mmv = ri(rng, 1, 9), ccv = ri(rng, 1, 99);
      var tot = mmv * 100 + ccv;
      return intP(E(mmv + 'm ' + ccv + 'cm = □cm'), tot, mmv + 'm ' + ccv + 'cm = ' + tot + 'cm');
    }
    // 2-2 4단원 시간의 단위 환산: 개월 ↔ 년·개월, 분 ↔ 시간, 시간 ↔ 일
    if (k === 'timeConv2') {
      var tv = ri(rng, 1, 7);
      if (tv === 1) {
        var mo = ri(rng, 13, 35); if (mo % 12 === 0) return null;
        var yy = Math.floor(mo / 12), mm4 = mo % 12;
        var s1 = A_series([F(yy), F(mm4)], yy + '년 ' + mm4 + '개월', true, '');
        s1.ui = { kind: 'boxes', max: [1, 2], need: [0, 1], join: 'comma' };
        s1.parts = [String(yy), String(mm4)];
        return P(E(mo + '개월 = □년 □개월'), s1, mo + '개월 = ' + yy + '년 ' + mm4 + '개월');
      }
      if (tv === 2) {
        var y2 = ri(rng, 1, 4), m5 = ri(rng, 1, 11);
        return intP(E(y2 + '년 ' + m5 + '개월 = □개월'), y2 * 12 + m5, y2 + '년 ' + m5 + '개월 = ' + (y2 * 12 + m5) + '개월');
      }
      if (tv === 3) {
        var y3 = ri(rng, 2, 5);
        return intP(E(y3 + '년 = □개월'), y3 * 12, y3 + '년 = ' + (y3 * 12) + '개월');
      }
      if (tv === 4) {
        var hr1 = ri(rng, 1, 5);
        return intP(E((hr1 * 60) + '분 = □시간'), hr1, (hr1 * 60) + '분 = ' + hr1 + '시간');
      }
      if (tv === 5) {
        var hr2 = ri(rng, 1, 4);
        return intP(E(hr2 + '시간 = □분'), hr2 * 60, hr2 + '시간 = ' + (hr2 * 60) + '분');
      }
      if (tv === 6) {
        if (rng() < 0.5) { var d1 = ri(rng, 1, 5); return intP(E((d1 * 24) + '시간 = □일'), d1, (d1 * 24) + '시간 = ' + d1 + '일'); }
        var d2 = ri(rng, 1, 5); return intP(E(d2 + '일 = □시간'), d2 * 24, d2 + '일 = ' + (d2 * 24) + '시간');
      }
      var moB = ri(rng, 2, 6) * 12;
      return intP(E(moB + '개월 = □년'), moB / 12, moB + '개월 = ' + (moB / 12) + '년');
    }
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
      var html = '<span class="clockwrap"><span class="clockholder" data-h="' + h + '" data-m="' + m + '">' + clockEmpty() + '</span><span class="clabel">' + esc(h + '시') + (m ? ' <span class="cmin">' + esc(m + '분') + '</span>' : '') + '</span></span>';
      return P(html, A_clock(h, m), hs + ' → 시계에 그리기', 'clock');
    }
    // 시계 보고 □시 □분 쓰기 — 숫자만 적을 수 있는 입력 칸 2개
    var anst = A_time(h, m);
    // 시 칸만 채우면 정각이든 30분·몇 분이든 다음 문제로 통과 (분 칸을 비우면 0분으로 채점)
    anst.ui = { kind: 'boxes', max: [2, 2], need: [0], join: 'comma' };
    anst.parts = [String(h), String(m)];
    var hrHtml = '<span class="clockwrap read">' + clockSvg(h, m) + '<span class="clabel"><span class="blank qblank cbox"></span>시 <span class="blank qblank cbox"></span>분</span></span>';
    return P(hrHtml, anst, h + '시 ' + (m ? m + '분' : '정각'));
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
    // v3.9: 답 입력 칸은 한 줄(아이 모드 5칸 격자)만 — 남아 있던 긴 하늘색 칸을 모두 없앤다
    rows += '<div class="vr res"><span class="vc op"></span><span class="blank vblank" style="min-width:calc(' + (resLen || w) + ' * 1.28em)"></span></div>';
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
    if (p.form === 'v') html = M.longDiv(a, b) + (p.wl ? M.workLines(p.wl) : '');
    else html = E(a + ' ÷ ' + b + ' = □');
    if (r === 0) {
      var pr = intP(html, q, a + ' ÷ ' + b + ' = ' + q);
      if (p.form === 'v') pr.ans.ui = { kind: 'vdiv', rem: false };
      return pr;
    }
    var prm = P(html, A_rem(F(q), F(r), q + ' ⋯ ' + r), a + ' ÷ ' + b + ' = ' + q + ' ⋯ ' + r);
    if (p.form === 'v') prm.ans.ui = { kind: 'vdiv', rem: true };
    return prm;
  };
  // 나눗셈의 검산 (v3.7): a ÷ b = □ ⋯ □ 와 함께 검산식 ( b × □ + □ = a ) 또는 ( □ × □ + □ = □ ) 를 함께 푼다
  G.divcheck = function (rng, p) {
    var b = ri(rng, 3, 9), q = ri(rng, 2, 9), r = ri(rng, 1, b - 1), a = b * q + r;
    var t = rng() < 0.5 ? 1 : 2;
    var top = E(a + ' ÷ ' + b + ' = □ ⋯ □');
    var B1 = '<span class="blank qblank"></span>';
    var sol = a + ' ÷ ' + b + ' = ' + q + ' ⋯ ' + r + ' → 검산 ' + b + ' × ' + q + ' + ' + r + ' = ' + a;
    if (t === 1) {
      var h = '<span class="qline divcheck"><span class="qtext">' + top + '</span>' +
        '<span class="qtext divchk">검산식 ( ' + b + ' × ' + B1 + ' + ' + B1 + ' = ' + a + ' )</span></span>';
      var ans = M.A_custom(function (str) {
        var ps = String(str).split(',').map(function (x) { x = x.trim(); return x === '' ? null : Number(x); });
        if (ps.length !== 4 || ps.some(function (x) { return x === null || !isFinite(x); })) return false;
        return ps[0] === q && ps[1] === r && ps[2] === q && ps[3] === r;
      }, [q, r, q, r].join(', '), '');
      ans.ui = { kind: 'boxes', n: 4, max: [2, 2, 2, 2], need: [0, 1, 2, 3], join: 'comma' };
      ans.parts = [String(q), String(r), String(q), String(r)];
      return P(h, ans, sol);
    }
    var h2 = '<span class="qline divcheck"><span class="qtext">' + top + '</span>' +
      '<span class="qtext divchk">검산식 ( ' + B1 + ' × ' + B1 + ' + ' + B1 + ' = ' + B1 + ' )</span></span>';
    var ans2 = M.A_custom(function (str) {
      var ps = String(str).split(',').map(function (x) { x = x.trim(); return x === '' ? null : Number(x); });
      if (ps.length !== 6 || ps.some(function (x) { return x === null || !isFinite(x); })) return false;
      if (ps[0] !== q || ps[1] !== r) return false;
      if (ps[4] !== r || ps[5] !== a) return false;
      return (ps[2] === b && ps[3] === q) || (ps[2] === q && ps[3] === b);
    }, [q, r, b, q, r, a].join(', '), '');
    ans2.ui = { kind: 'boxes', n: 6, max: [2, 2, 2, 2, 2, 3], need: [0, 1, 2, 3, 4, 5], join: 'comma' };
    ans2.parts = [String(q), String(r), String(b), String(q), String(r), String(a)];
    return P(h2, ans2, sol);
  };
  // 곱셈과 나눗셈의 관계 — 위 카드(주어진 식) → ↓ → 두 줄 식(6칸) 채우기 (v3.5 화살표 2단 틀)
  G.muldivrel = function (rng, p) {
    return retry(rng, function () {
      var a = ri(rng, 2, 9), b = ri(rng, 2, 9);
      if (a === b) return null;
      var s = a * b;
      if (p.dir === 'div') {
        var facts = [[s, a, b], [s, b, a]];
        var html = M.arrowFig(a + ' × ' + b + ' = ' + s, ['□ ÷ □ = □', '□ ÷ □ = □'], true);
        var ans = M.A_custom(relRowsCheck(facts), facts[0].join(', ') + ', ' + facts[1].join(', '), '');
        ans.ui = { kind: 'boxes', max: [2, 1, 1, 2, 1, 1], need: [0, 1, 2, 3, 4, 5], join: 'comma' };
        ans.parts = [String(s), String(a), String(b), String(s), String(b), String(a)];
        return P(html, ans, a + ' × ' + b + ' = ' + s + ' → ' + s + ' ÷ ' + a + ' = ' + b + ', ' + s + ' ÷ ' + b + ' = ' + a);
      }
      var f2 = [[a, b, s], [b, a, s]];
      var html2 = M.arrowFig(s + ' ÷ ' + a + ' = ' + b, ['□ × □ = □', '□ × □ = □'], true);
      var ans2 = M.A_custom(relRowsCheck(f2), f2[0].join(', ') + ', ' + f2[1].join(', '), '');
      ans2.ui = { kind: 'boxes', max: [1, 1, 2, 1, 1, 2], need: [0, 1, 2, 3, 4, 5], join: 'comma' };
      ans2.parts = [String(a), String(b), String(s), String(b), String(a), String(s)];
      return P(html2, ans2, s + ' ÷ ' + a + ' = ' + b + ' → ' + a + ' × ' + b + ' = ' + s + ', ' + b + ' × ' + a + ' = ' + s);
    });
  };
  // 나눗셈을 곱셈으로 나타내기 (식 자체를 답으로) — v3.8: 두·세 자리 수까지 포함, 숫자패드 × 기호 + 분수 □/□ 입력
  G.divtomul = function (rng, p) {
    return retry(rng, function () {
      var b, a;
      var tb = rng();
      if (tb < 0.6) b = ri(rng, 2, 9); else if (tb < 0.92) b = ri(rng, 11, 49); else b = ri(rng, 51, 99);
      var ta = rng();
      if (ta < 0.22) a = ri(rng, 2, 9);
      else if (ta < 0.72) a = ri(rng, 11, 99);
      else a = ri(rng, 101, 199);
      if (a === b) return null;
      if (a * 10 > 1999) return null;
      var ansStr = a + ' × 1/' + b;
      var check = function (s) {
        var m = String(s).replace(/\s+/g, '').match(/^(\d+)×(?:1\/(\d+)|(\d+)\/(\d+))$/);
        if (!m) return false;
        if (+m[1] !== a) return false;
        if (m[2]) return +m[2] === b;
        return (+m[3]) * b === (+m[4]);
      };
      var ansObj = A_custom(check, ansStr, '');
      ansObj.ui = { kind: 'mulfrac' };
      return P(E(a + ' ÷ ' + b + ' = □'), ansObj, a + ' ÷ ' + b + ' = ' + ansStr, 'expr');
    });
  };

  global.GENS3 = G;
})(typeof window !== 'undefined' ? window : globalThis);
