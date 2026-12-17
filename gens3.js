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
      var k4 = ri(rng, 2, 8), d4 = ri(rng, 2, 9);
      var r4 = F(k4 * d4);
      return P(E(k4 + ' ÷ 1/' + d4 + ' = □'), A_num(r4, String(r4.n)), k4 + ' ÷ 1/' + d4 + ' = ' + k4 + ' × ' + d4 + ' = ' + r4.n);
    }
    if (t === 'natbyfrac') {
      var k5 = ri(rng, 2, 8), d5 = ri(rng, 2, 9), n5 = ri(rng, 2, d5 - 1);
      var r5 = fDiv(F(k5), F(n5, d5));
      return P(E(k5 + ' ÷ ' + n5 + '/' + d5 + ' = □'), A_num(r5, frac(r5)), k5 + ' ÷ ' + n5 + '/' + d5 + ' = ' + k5 + ' × ' + d5 + '/' + n5 + ' = ' + fMix(r5));
    }
    if (t === 'samdenunit') {
      var d6 = ri(rng, 2, 9), n6 = ri(rng, 2, d6 - 1);
      var r6 = F(n6);
      return P(E(n6 + '/' + d6 + ' ÷ 1/' + d6 + ' = □'), A_num(r6, String(n6)), n6 + '/' + d6 + ' ÷ 1/' + d6 + ' = ' + n6 + '/' + d6 + ' × ' + d6 + ' = ' + n6);
    }
    if (t === 'samden') {
      var d7 = ri(rng, 2, 9), n7 = ri(rng, 2, d7 - 1), m7 = ri(rng, 1, n7 - 1);
      var r7 = fDiv(F(n7, d7), F(m7, d7));
      return P(E(n7 + '/' + d7 + ' ÷ ' + m7 + '/' + d7 + ' = □'), A_num(r7, frac(r7)), n7 + '/' + d7 + ' ÷ ' + m7 + '/' + d7 + ' = ' + n7 + ' ÷ ' + m7 + ' = ' + frac(r7));
    }
    if (t === 'difden') {
      return retry(rng, function () {
        var a1 = ri(rng, 2, 9), b1 = ri(rng, 1, a1 - 1), a2 = ri(rng, 2, 9), b2 = ri(rng, 1, a2 - 1);
        if (a1 === a2 || b1 === a2 && false) return null;
        var r8 = fDiv(F(b1, a1), F(b2, a2));
        return P(E(b1 + '/' + a1 + ' ÷ ' + b2 + '/' + a2 + ' = □'), A_num(r8, frac(r8)), b1 + '/' + a1 + ' ÷ ' + b2 + '/' + a2 + ' = ' + b1 + '/' + a1 + ' × ' + a2 + '/' + b2 + ' = ' + fMix(r8));
      });
    }
    // mixed
    var d9 = ri(rng, 2, 9), w9 = ri(rng, 1, 3), n9 = ri(rng, 1, d9 - 1), d10 = ri(rng, 2, 9), n10 = ri(rng, 1, d10 - 1), w10 = ri(rng, 1, 2);
    var Aa = F(w9 * d9 + n9, d9), Bb = F(w10 * d10 + n10, d10), r9 = fDiv(Aa, Bb);
    return P(E(fMix(Aa) + ' ÷ ' + fMix(Bb) + ' = □'), A_num(r9, frac(r9)), fMix(Aa) + ' ÷ ' + fMix(Bb) + ' = ' + frac(Aa) + ' × ' + frac(F(Bb.d, Bb.n)) + ' = ' + fMix(r9));
  };

  // 나눗셈 기초 (똑같이 묶어 덜어내기) — 덜어내는 식 → 18 ÷ □ = □
  G.divShare = function (rng, p) {
    return retry(rng, function () {
      var b = ri(rng, 2, 9), q = ri(rng, 2, 8), a = b * q;
      if (a > 81) return null;
      var sub = String(a);
      for (var i = 0; i < q; i++) sub += ' - ' + b;
      sub += ' = 0';
      var ans = A_series([F(b), F(q)], b + ', ' + q, true, '');
      ans.ui = { kind: 'boxes', max: [2, 2], need: [0, 1], join: 'comma' };
      ans.parts = [String(b), String(q)];
      var html = E(sub + '  →  ' + a + ' ÷ □ = □');
      return P(html, ans, sub + ' → ' + a + ' ÷ ' + b + ' = ' + q);
    });
  };

  // 소수 알아보기 (0.1이 몇 개)
  var baseDecBasic = G.decBasic;
  G.decBasic = function (rng, p) {
    if (p.mode === 'rel') {
      var base = ri(rng, 1, 9) / 10, t = ri(rng, 1, 3);
      if (t === 1) {
        var v1 = Number((base / 10).toFixed(2));
        return P(E(M.fToDec(M.parseNum(String(base))) + '의 1/10 = □'), A_num(M.parseNum(String(v1)), String(v1)), base + ' ÷ 10 = ' + v1);
      }
      if (t === 2) {
        var v2 = Number((base * 10).toFixed(1));
        return P(E(M.fToDec(M.parseNum(String(base))) + '의 10배 = □'), A_num(M.parseNum(String(v2)), String(v2)), base + ' × 10 = ' + v2);
      }
      var pl = ri(rng, 1, 2), n2 = ri(rng, 1, 9) * Math.pow(10, -pl);
      return P(E(M.fToDec(M.parseNum(String(n2))) + '의 10배 = □'), A_num(M.parseNum(String(Number((n2 * 10).toFixed(pl)))), String(Number((n2 * 10).toFixed(pl)))), n2 + ' × 10');
    }
    if (p.mode === 'readCount') {
      var pl = ri(rng, 1, 2), cnt = ri(rng, 1, 9), unit = Math.pow(10, -pl);
      var v = Number((cnt * unit).toFixed(pl));
      return P(E('0.' + (pl === 1 ? '1' : '01') + '이 ' + cnt + '개인 수 = □'), A_num(M.parseNum(String(v)), String(v)), '0.' + (pl === 1 ? '1' : '01') + ' × ' + cnt + ' = ' + v);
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

  // ---- 단위 합·차 (가로/세로 — 단위까지 답해야 하는 문제: 아이가 단위 버튼으로 단위를 고른다) ----
  G.unitsum = function (rng, p) {
    var kind = p.kind, op = p.op || '+', form = p.form || 'h';
    var opS = op === '+' ? '+' : '−';
    var ans, html, sol;
    if (kind === 'length') {
      // 6m 50cm + 3m 10cm 꼴 (받아올림·받아내림 없음)
      return retry(rng, function () {
        var am = ri(rng, 1, 6), bm = ri(rng, 1, 3), ac, bc;
        if (op === '+') {
          ac = ri(rng, 11, 88); bc = ri(rng, 11, 88);
          if (ac + bc > 99) return null;
        } else {
          if (am <= bm) return null;
          ac = ri(rng, 21, 98); bc = ri(rng, 11, ac);
        }
        var total = op === '+' ? (am * 100 + ac) + (bm * 100 + bc) : (am * 100 + ac) - (bm * 100 + bc);
        var rm = Math.floor(total / 100), rc = total % 100;
        var aStr = am + 'm ' + ac + 'cm', bStr = bm + 'm ' + bc + 'cm';
        var ansHtml = rm + 'm' + (rc ? ' ' + rc + 'cm' : '');
        var body = form === 'v'
          ? '<span class="uvert"><span class="ur">' + aStr + '</span><span class="ur"><b>' + opS + '</b> ' + bStr + '</span><i class="uline"></i><span class="ur ans">' + BL + '</span></span>'
          : E(aStr + ' ' + opS + ' ' + bStr + ' = □');
        var ans = M.A_unit(total, ['m', 'cm'], { 'm': 100, 'cm': 1 }, ansHtml);
        return P(body, ans, aStr + ' ' + opS + ' ' + bStr + ' = ' + ansHtml);
      });
    }
    var baseMain = kind === 'vol' ? 1000 : kind === 'mass' ? 1000 : 60;
    var unitMain = kind === 'vol' ? 'L' : kind === 'mass' ? 'kg' : '시간';
    var unitSub = kind === 'vol' ? 'mL' : kind === 'mass' ? 'g' : '분';
    var factors = {}; factors[unitMain] = baseMain; factors[unitSub] = 1;
    return retry(rng, function () {
      var a1, b1;
      if (kind === 'time') { a1 = ri(rng, 1, 4) * 60 + ri(rng, 1, 11) * 5; b1 = ri(rng, 1, 3) * 60 + ri(rng, 1, 11) * 5; }
      else {
        var main1 = kind === 'vol' ? ri(rng, 1, 5) : ri(rng, 1, 4);
        var main2 = kind === 'vol' ? ri(rng, 1, 3) : ri(rng, 1, 2);
        var sub1 = ri(rng, 1, 5) * 100, sub2 = ri(rng, 1, 4) * 100;
        a1 = main1 * 1000 + sub1; b1 = main2 * 1000 + sub2;
      }
      if (op === '-' && a1 <= b1) return null;
      var tot = op === '+' ? a1 + b1 : a1 - b1;
      var main = Math.floor(tot / baseMain), sub = tot % baseMain;
      var aStr = fmtU(a1, baseMain, unitMain, unitSub), bStr = fmtU(b1, baseMain, unitMain, unitSub);
      var ansHtml = main + unitMain + (sub ? ' ' + sub + unitSub : '');
      var body;
      if (form === 'v') {
        body = '<span class="uvert"><span class="ur">' + aStr + '</span><span class="ur"><b>' + opS + '</b> ' + bStr + '</span><i class="uline"></i><span class="ur ans">' + BL + '</span></span>';
      } else {
        body = E(aStr + ' ' + opS + ' ' + bStr + ' = □');
      }
      var ans = M.A_unit(tot, [unitMain, unitSub], factors, ansHtml);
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
    if (k === 'cmmmix') return baseConv(rng, { kind: rng() < 0.5 ? 'mmcm' : 'cmmm' });
    if (k === 'mkmmix') {
      if (rng() < 0.5) { var km = ri(rng, 2, 9); return P(E(km + ' km = □ m'), A_num(F(km * 1000), String(km * 1000)), km + ' km = ' + (km * 1000) + ' m'); }
      var m = ri(rng, 2, 9) * 1000; return P(E(m + ' m = □ km'), A_num(F(m / 1000), String(m / 1000)), m + ' m = ' + (m / 1000) + ' km');
    }
    if (k === 'mlLmix') {
      if (rng() < 0.5) { var L = ri(rng, 2, 9); return P(E(L + ' L = □ mL'), A_num(F(L * 1000), String(L * 1000)), L + ' L = ' + (L * 1000) + ' mL'); }
      var ml = ri(rng, 2, 9) * 1000; return P(E(ml + ' mL = □ L'), A_num(F(ml / 1000), String(ml / 1000)), ml + ' mL = ' + (ml / 1000) + ' L');
    }
    if (k === 'gkgmix') {
      if (rng() < 0.5) { var kg = ri(rng, 2, 9); return P(E(kg + ' kg = □ g'), A_num(F(kg * 1000), String(kg * 1000)), kg + ' kg = ' + (kg * 1000) + ' g'); }
      var g = ri(rng, 2, 9) * 1000; return P(E(g + ' g = □ kg'), A_num(F(g / 1000), String(g / 1000)), g + ' g = ' + (g / 1000) + ' kg');
    }
    if (k === 'timeMix') return baseConv(rng, { kind: rng() < 0.5 ? 'minsec' : 'minsec2' });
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

  global.GENS3 = G;
})(typeof window !== 'undefined' ? window : globalThis);
