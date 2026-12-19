/* 일일 연산 챌린지 v3 — 분수·소수·혼합계산·약수배수·비 생성기 */
(function (global) {
  'use strict';
  var M = global.MD3, G = global.GENS3;
  var ri = M.ri, pick = M.pick, F = M.F, BL = M.BL, E = M.E, esc = M.esc, frac = M.frac;
  var A_num = M.A_num, A_series = M.A_series, A_sym = M.A_sym, A_rem = M.A_rem, P = M.P, numP = M.numP, intP = M.intP;
  var gcd = M.gcd, lcm = M.lcm, between = M.between, parseSpec = M.parseSpec, tableHTML = M.tableHTML;
  function retry(rng, fn, n) { n = n || 900; for (var i = 0; i < n; i++) { var r = fn(); if (r !== null && r !== undefined && r !== false) return r; } throw new Error('retry'); }
  function decPlace(s) { var p = String(s).split('.'); return p[1] ? p[1].length : 0; }
  function fAdd(a, b) { return F(a.n * b.d + b.n * a.d, a.d * b.d); }
  function fSub(a, b) { return F(a.n * b.d - b.n * a.d, a.d * b.d); }
  function fMul(a, b) { return F(a.n * b.n, a.d * b.d); }
  function fDiv(a, b) { return F(a.n * b.d, a.d * b.n); }
  function fVal(a) { return a.n / a.d; }
  function fS(a) { return a.d === 1 ? String(a.n) : a.n + '/' + a.d; }
  function fMix(a) { // 대분수 문자열
    if (a.d === 1) return String(a.n);
    if (a.n < a.d) return fS(a);
    return Math.floor(a.n / a.d) + '_' + (a.n % a.d) + '/' + a.d;
  }
  function randDen(rng, max) { return ri(rng, 2, max || 12); }
  function proper(rng, d) { return F(ri(rng, 1, d - 1), d); }
  function mixed(rng, d) { var w = ri(rng, 1, 4), n = ri(rng, 1, d - 1); return F(w * d + n, d); }
  function fracHTML(f, style) {
    if (style === 'improper') return f.d === 1 ? String(f.n) : '<span class="fr"><span class="fn">' + f.n + '</span><span class="fd">' + f.d + '</span></span>';
    return frac(f);
  }

  // ============ 분수 ============
  // 진분수끼리 덧셈·뺄셈 (분모 같음)
  G.faddsame = function (rng, p) {
    var d = randDen(rng, p.maxDen || 12);
    var op = p.op || '+';
    if (op === '+') {
      var n1 = ri(rng, p.res === 'improper' ? d - 3 : 1, d - 1); if (n1 < 1) return null;
      var n2 = ri(rng, 1, d - 1);
      var sum = fAdd(F(n1, d), F(n2, d));
      if (p.res === 'proper' && sum.n >= sum.d) return null;
      if (p.res === 'improper' && sum.n < sum.d) return null;
      if (p.res === 'improper' && sum.d === 1) return null;
      return P(E(n1 + '/' + d + ' + ' + n2 + '/' + d + ' = □'), A_num(sum, frac(sum)), n1 + '/' + d + ' + ' + n2 + '/' + d + ' = ' + fMix(sum));
    }
    var n3 = ri(rng, 2, d - 1), n4 = ri(rng, 1, n3 - 1);
    var diff = fSub(F(n3, d), F(n4, d));
    return P(E(n3 + '/' + d + ' − ' + n4 + '/' + d + ' = □'), A_num(diff, frac(diff)), n3 + '/' + d + ' − ' + n4 + '/' + d + ' = ' + fMix(diff));
  };
  // 대분수 덧셈·뺄셈 (받아올림/받아내림 여부) — v3.7: unlike면 분모가 서로 다른 대분수
  G.fmixed = function (rng, p) {
    var d = randDen(rng, p.maxDen || 12);
    var op = p.op || '+';
    if (p.unlike) {
      var dA = ri(rng, 2, p.maxDen || 9), dB = ri(rng, 2, p.maxDen || 9);
      if (dA === dB) return null;
      if (op === '+') {
        var u1 = ri(rng, 1, 4), x1 = ri(rng, 1, dA - 1), u2 = ri(rng, 1, 3), x2 = ri(rng, 1, dB - 1);
        var carryU = (x1 * dB + x2 * dA) >= dA * dB;
        if (p.carry !== undefined && carryU !== !!p.carry) return null;
        var A1 = F(u1 * dA + x1, dA), B1 = F(u2 * dB + x2, dB), S1 = fAdd(A1, B1);
        return P(E(u1 + '_' + x1 + '/' + dA + ' + ' + u2 + '_' + x2 + '/' + dB + ' = □'), A_num(S1, frac(S1)), fMix(A1) + ' + ' + fMix(B1) + ' = ' + fMix(S1));
      }
      var U1 = ri(rng, 2, 7), Y1 = ri(rng, 1, dA - 1), U2 = ri(rng, 1, U1 - 1), Y2 = ri(rng, 1, dB - 1);
      var borrowU = (Y1 * dB) < (Y2 * dA);
      if (p.borrow !== undefined && borrowU !== !!p.borrow) return null;
      var A2 = F(U1 * dA + Y1, dA), B2 = F(U2 * dB + Y2, dB), S2 = fSub(A2, B2);
      return P(E(U1 + '_' + Y1 + '/' + dA + ' − ' + U2 + '_' + Y2 + '/' + dB + ' = □'), A_num(S2, frac(S2)), fMix(A2) + ' − ' + fMix(B2) + ' = ' + fMix(S2));
    }
    if (op === '+') {
      var w1 = ri(rng, 1, 4), n1 = ri(rng, 1, d - 1), w2 = ri(rng, 1, 3), n2 = ri(rng, 1, d - 1);
      var carry = (n1 + n2) >= d;
      if (p.carry !== undefined && carry !== !!p.carry) return null;
      var a = F(w1 * d + n1, d), b = F(w2 * d + n2, d), s = fAdd(a, b);
      return P(E(w1 + '_' + n1 + '/' + d + ' + ' + w2 + '_' + n2 + '/' + d + ' = □'), A_num(s, frac(s)), fMix(a) + ' + ' + fMix(b) + ' = ' + fMix(s));
    }
    var W1 = ri(rng, 2, 6), N1 = ri(rng, 1, d - 1), W2 = ri(rng, 1, W1 - 1), N2 = ri(rng, 1, d - 1);
    var borrow = N1 < N2;
    if (p.borrow !== undefined && borrow !== !!p.borrow) return null;
    var a2 = F(W1 * d + N1, d), b2 = F(W2 * d + N2, d), s2 = fSub(a2, b2);
    return P(E(W1 + '_' + N1 + '/' + d + ' − ' + W2 + '_' + N2 + '/' + d + ' = □'), A_num(s2, frac(s2)), fMix(a2) + ' − ' + fMix(b2) + ' = ' + fMix(s2));
  };
  // 대분수와 진분수의 덧셈·뺄셈 / 자연수 - 대분수
  G.fmixedSimple = function (rng, p) {
    var d = randDen(rng, p.maxDen || 10);
    if (p.mode === 'natsub') { // 자연수 − 대분수
      var w = ri(rng, 1, 5), n = ri(rng, 1, d - 1), nat = w + ri(rng, 1, 3);
      var a = F(nat), b = F(w * d + n, d), s = fSub(a, b);
      return P(E(nat + ' − ' + w + '_' + n + '/' + d + ' = □'), A_num(s, frac(s)), nat + ' − ' + fMix(b) + ' = ' + fMix(s));
    }
    var w2 = ri(rng, 1, 5), n2 = ri(rng, 1, d - 1), n1 = ri(rng, 1, d - 1);
    var A = F(w2 * d + n2, d), B = F(n1, d);
    if (p.op === '−') {
      if (n2 < n1) { var t = n2; n2 = n1; n1 = t; A = F(w2 * d + n2, d); B = F(n1, d); }
      var s2 = fSub(A, B);
      return P(E(w2 + '_' + n2 + '/' + d + ' − ' + n1 + '/' + d + ' = □'), A_num(s2, frac(s2)), fMix(A) + ' − ' + fMix(B) + ' = ' + fMix(s2));
    }
    var s3 = fAdd(A, B);
    return P(E(w2 + '_' + n2 + '/' + d + ' + ' + n1 + '/' + d + ' = □'), A_num(s3, frac(s3)), fMix(A) + ' + ' + fMix(B) + ' = ' + fMix(s3));
  };
  // 분모가 다른 분수의 덧셈·뺄셈 (5학년)
  G.faddunlike = function (rng, p) {
    var d1 = randDen(rng, 9), d2 = randDen(rng, 9);
    if (d1 === d2) return null;
    if (gcd(d1, d2) === 1 && rng() < 0.5) return null;
    var n1 = ri(rng, 1, d1 - 1), n2 = ri(rng, 1, d2 - 1);
    var A = F(n1, d1), B = F(n2, d2);
    var res = p.op === '−' ? fSub(A, B) : fAdd(A, B);
    if (res.n <= 0) return null;
    return P(E(n1 + '/' + d1 + ' ' + (p.op === '−' ? '−' : '+') + ' ' + n2 + '/' + d2 + ' = □'), A_num(res, frac(res)), n1 + '/' + d1 + (p.op === '−' ? ' − ' : ' + ') + n2 + '/' + d2 + ' = ' + fMix(res));
  };
  // 가분수 ↔ 대분수 (v3.7: toImproper는 가분수 모양 n/d 그대로 답 칸에 보여 준다)
  G.improper = function (rng, p) {
    var d = ri(rng, 2, 9), w = ri(rng, 1, 5), n = ri(rng, 1, d - 1);
    if (gcd(n, d) !== 1) return null; // 문제의 분수를 약분 없이 그대로 보여 주기 위해
    if (p.mode === 'toMixed') {
      var imp = F(w * d + n, d);
      var mHtml = frac(imp);
      return P(E((w * d + n) + '/' + d + ' = □'), A_num(imp, mHtml), (w * d + n) + '/' + d + ' = ' + w + ' ' + n + '/' + d);
    }
    if (p.mode === 'toImproper') {
      var N = w * d + n;
      var imp2 = F(N, d);
      var frHtml = '<span class="fr"><span class="fn">' + N + '</span><span class="fd">' + d + '</span></span>';
      return P(E(w + '_' + n + '/' + d + ' = □'), A_num(imp2, frHtml), w + ' ' + n + '/' + d + ' = ' + N + '/' + d);
    }
    return null;
  };
  // 약분하여 기약분수로
  G.reduce = function (rng, p) {
    var d = ri(rng, 4, 20), g = ri(rng, 2, 5), n = ri(rng, 1, d - 1);
    var num = n * g, den = d * g;
    if (num >= den) return null;
    var res = F(num, den);
    if (res.d === den) return null;
    return P(E(num + '/' + den + ' = □'), A_num(res, frac(res)), num + '/' + den + ' → ' + res.n + '/' + res.d + ' (약분 ' + g + ')');
  };
  // 크기가 같은 분수 3개 만들기 (중복 없이 크기만 같으면 정답)
  G.equalfrac = function (rng, p) {
    var d = ri(rng, 2, 9), n = ri(rng, 1, d - 1), k = ri(rng, 2, 4);
    var base = F(n, d);
    var ks = [];
    while (ks.length < 3) { var kk = ri(rng, 2, 6); if (ks.indexOf(kk) < 0 && kk !== k) ks.push(kk); }
    var target = ks[0];
    var html = '<span class="qline"><span class="qtext">' + n + '/' + d + '와 크기가 같은 분수를 ' + target + '배 해서 만들면</span>' + BL + '</span>';
    return P(E(n + '/' + d + ' = □/' + (d * target)), A_num(base, frac(base)), n + '/' + d + ' = ' + (n * target) + '/' + (d * target));
  };
  // 통분 (두 분모의 최소공배수를 공통분모로) — 분수선 그어진 입력 칸 2개
  G.lcmfrac = function (rng, p) {
    var d1 = ri(rng, 2, 9), d2 = ri(rng, 2, 9);
    if (d1 === d2) return null;
    var n1 = ri(rng, 1, d1 - 1), n2 = ri(rng, 1, d2 - 1);
    var L = lcm(d1, d2);
    if (L > 60) return null;
    var a2 = F(n1 * (L / d1), L), b2 = F(n2 * (L / d2), L);
    var wantA = n1 * (L / d1), wantB = n2 * (L / d2);
    var slot = M.fracSlot();
    function rawFr(nn, dd) { return '<span class="fr"><span class="fn">' + nn + '</span><span class="fd">' + dd + '</span></span>'; }
    // v3.7: 3/5, 13/16 → □/□, □/□ 디자인 (폰·인쇄·아이 모드 공통)
    var html = '<span class="lcmq"><span class="lcmf">' + rawFr(n1, d1) + '</span><span class="lcmc">,</span><span class="lcmf">' + rawFr(n2, d2) + '</span><span class="lcma">→</span>' + slot + '<span class="lcmc">,</span>' + slot + '</span>';
    var checkL = function (str) {
      var ps = String(str).split(',').map(function (x) { return x.trim(); }).filter(function (x) { return x.length; });
      if (ps.length !== 2) return false;
      var want = [wantA, wantB];
      for (var i = 0; i < 2; i++) {
        var m = ps[i].match(/^(\d+)\s*\/\s*(\d+)$/);
        if (!m) return false;
        if (+m[2] !== L || +m[1] !== want[i]) return false;
      }
      return true;
    };
    var ans = M.A_custom(checkL, wantA + '/' + L + ', ' + wantB + '/' + L, '');
    ans.ui = { kind: 'fracs', n: 2 };
    ans.parts = ['<span class="fr"><span class="fn">' + wantA + '</span><span class="fd">' + L + '</span></span>', '<span class="fr"><span class="fn">' + wantB + '</span><span class="fd">' + L + '</span></span>'];
    return P(html, ans, n1 + '/' + d1 + ' = ' + wantA + '/' + L + ', ' + n2 + '/' + d2 + ' = ' + wantB + '/' + L);
  };
  // 분수의 크기 비교 (부등호)
  G.fcompare = function (rng, p) {
    if (p.unit) { // 단위분수 크기 비교
      var d1 = ri(rng, 2, 9), d2 = ri(rng, 2, 9);
      if (d1 === d2) return null;
      var s = F(1, d1).n / F(1, d1).d > F(1, d2).n / F(1, d2).d ? '>' : '<';
      return P(E('1/' + d1 + ' □ 1/' + d2), A_sym(s), '1/' + d1 + ' ' + s + ' 1/' + d2);
    }
    if (p.sameDen) {
      var d = ri(rng, 3, 12);
      if (p.mixed && rng() < 0.5) { // v3.7: 대분수끼리의 크기 비교를 섞는다
        var mw1 = ri(rng, 1, 9), mn1 = ri(rng, 1, d - 1), mw2 = ri(rng, 1, 9), mn2 = ri(rng, 1, d - 1);
        var mv1 = mw1 * d + mn1, mv2 = mw2 * d + mn2;
        if (mv1 === mv2) return null;
        var ms = mv1 > mv2 ? '>' : '<';
        return P(E(mw1 + '_' + mn1 + '/' + d + ' □ ' + mw2 + '_' + mn2 + '/' + d), A_sym(ms), mw1 + ' ' + mn1 + '/' + d + ' ' + ms + ' ' + mw2 + ' ' + mn2 + '/' + d);
      }
      var a = ri(rng, 1, d - 1), b = ri(rng, 1, d - 1);
      if (a === b) return null;
      return P(E(a + '/' + d + ' □ ' + b + '/' + d), A_sym(a > b ? '>' : '<'), a + '/' + d + ' ' + (a > b ? '>' : '<') + ' ' + b + '/' + d);
    }
    var dd1 = ri(rng, 2, 9), dd2 = ri(rng, 2, 9);
    if (dd1 === dd2) return null;
    var nn1 = ri(rng, 1, dd1 - 1), nn2 = ri(rng, 1, dd2 - 1);
    var v1 = nn1 / dd1, v2 = nn2 / dd2;
    if (Math.abs(v1 - v2) < 0.02) return null;
    return P(E(nn1 + '/' + dd1 + ' □ ' + nn2 + '/' + dd2), A_sym(v1 > v2 ? '>' : '<'), nn1 + '/' + dd1 + ' ' + (v1 > v2 ? '>' : '<') + ' ' + nn2 + '/' + dd2);
  };
  // 단위분수의 개수
  G.unitfracCount = function (rng, p) {
    var d = ri(rng, 3, 9), n = ri(rng, 2, d - 1);
    return intP(E(n + '/' + d + '은 1/' + d + '이 □개'), n, n + '/' + d + '은 1/' + d + '이 ' + n + '개');
  };
  // 분수만큼 구하기
  G.fracof = function (rng, p) {
    var d = ri(rng, 2, 5), n = ri(rng, 1, d - 1), base = d * ri(rng, 2, 12);
    return intP(E(base + '의 ' + n + '/' + d + ' = □'), base / d * n, base + ' ÷ ' + d + ' × ' + n + ' = ' + (base / d * n));
  };
  // 분수 ↔ 소수 (3-1 6단원): 분모가 10인 분수(1/10~9/10)와 소수 첫째 자리(0.1~0.9)만, 양방향 랜덤
  G.fractodec = function (rng, p) {
    var n = ri(rng, 1, 9);
    var f = F(n, 10);
    if (rng() < 0.5) { // 분수 → 소수
      var dec = '0.' + n;
      return P(E(n + '/10 = □'), A_num(f, dec), n + '/10 = ' + dec);
    }
    // 소수 → 분수 (약분하지 않은 n/10 모양 그대로 표시)
    var frHtml = '<span class="fr"><span class="fn">' + n + '</span><span class="fd">10</span></span>';
    return P(E('0.' + n + ' = □'), A_num(f, frHtml), '0.' + n + ' = ' + n + '/10');
  };
  // 분수의 곱셈 (v3.7: 자연수 두 자리·약분되는 세 자리 수까지, 유형 제목 순서 엄수, 세 분수의 곱셈은 대분수 섞음)
  function fracNatFactor(rng, d) { // 자연수 배수: 가끔 한 자리, 주로 두 자리, 약분되는 세 자리 수 포함
    var t = rng();
    if (d && t < 0.28) {
      var m = ri(rng, Math.ceil(101 / d), Math.floor(999 / d));
      if (m * d >= 100) return d * m;
    }
    if (t < 0.82) return ri(rng, 11, 99);
    return ri(rng, 2, 9);
  }
  G.fmul = function (rng, p) {
    var t = p.pat;
    if (t === 'nat' || t === 'natfirst') { // 진분수 × 자연수 / 자연수 × 진분수 (순서 고정)
      var d = ri(rng, 2, 12), n = ri(rng, 1, d - 1), k = fracNatFactor(rng, d);
      var r = fMul(F(n, d), F(k));
      var expr = t === 'nat' ? (n + '/' + d + ' × ' + k) : (k + ' × ' + n + '/' + d);
      return P(E(expr + ' = □'), A_num(r, frac(r)), expr + ' = ' + fMix(r));
    }
    if (t === 'mixednat' || t === 'mixednatfirst') { // 대분수 × 자연수 / 자연수 × 대분수 (순서 고정)
      var d2 = ri(rng, 2, 9), w = ri(rng, 1, 3), n2 = ri(rng, 1, d2 - 1), k2 = fracNatFactor(rng, d2);
      var a = F(w * d2 + n2, d2), r2 = fMul(a, F(k2));
      var expr2 = t === 'mixednat' ? (w + '_' + n2 + '/' + d2 + ' × ' + k2) : (k2 + ' × ' + w + '_' + n2 + '/' + d2);
      return P(E(expr2 + ' = □'), A_num(r2, frac(r2)), fMix(a) + ' × ' + k2 + ' = ' + fMix(r2));
    }
    if (t === 'unit') {
      var dd1 = ri(rng, 2, 9), dd2 = ri(rng, 2, 9); if (dd1 === dd2) return null;
      var r3 = fMul(F(1, dd1), F(1, dd2));
      return P(E('1/' + dd1 + ' × 1/' + dd2 + ' = □'), A_num(r3, frac(r3)), '1/' + dd1 + ' × 1/' + dd2 + ' = ' + frac(r3));
    }
    if (t === 'proper') {
      var q1 = ri(rng, 2, 9), p1 = ri(rng, 1, q1 - 1), q2 = ri(rng, 2, 9), p2 = ri(rng, 1, q2 - 1);
      var r4 = fMul(F(p1, q1), F(p2, q2));
      return P(E(p1 + '/' + q1 + ' × ' + p2 + '/' + q2 + ' = □'), A_num(r4, frac(r4)), p1 + '/' + q1 + ' × ' + p2 + '/' + q2 + ' = ' + frac(r4));
    }
    if (t === 'mixedmixed') {
      var e1 = ri(rng, 2, 6), u1 = ri(rng, 1, e1 - 1), e2 = ri(rng, 2, 6), u2 = ri(rng, 1, e2 - 1);
      var A = F(ri(rng, 1, 3) * e1 + u1, e1), B = F(ri(rng, 1, 2) * e2 + u2, e2);
      var r5 = fMul(A, B);
      return P(E(fMix(A) + ' × ' + fMix(B) + ' = □'), A_num(r5, frac(r5)), fMix(A) + ' × ' + fMix(B) + ' = ' + fMix(r5));
    }
    // 세 분수의 곱셈 (v3.7): 진분수 + 간간이 대분수, 답은 항상 대분수 칸(자연수 칸은 비워도 통과)
    function factorTok(mustProper) {
      var isMixed = !mustProper && rng() < 0.24;
      if (isMixed) {
        var fd = ri(rng, 2, 9), fw = ri(rng, 1, 3), fn = ri(rng, 1, fd - 1);
        return { tok: fw + '_' + fn + '/' + fd, f: F(fw * fd + fn, fd) };
      }
      var pd = ri(rng, 2, 9), pn = ri(rng, 1, pd - 1);
      return { tok: pn + '/' + pd, f: F(pn, pd) };
    }
    // 세 문제 중 하나는 무조건 진분수만, 나머지는 대분수가 섞일 수 있게 해 10문제 안에 대분수가 골고루 섞이도록 한다
    var forceProper = rng() < 0.35;
    var f1 = factorTok(forceProper), f2 = factorTok(forceProper), f3 = factorTok(forceProper);
    var r6 = fMul(fMul(f1.f, f2.f), f3.f);
    var ans6 = A_num(r6, frac(r6));
    ans6.ui = { kind: 'mixed' }; // 답 자리는 힌트 없이 항상 대분수 칸(□ □/□)
    return P(E(f1.tok + ' × ' + f2.tok + ' × ' + f3.tok + ' = □'), ans6, f1.tok + ' × ' + f2.tok + ' × ' + f3.tok + ' = ' + fMix(r6));
  };
  // 분수의 나눗셈
  G.fdiv = function (rng, p) {
    var t = p.pat;
    if (t === 'natdivfrac') { // 분수 ÷ 자연수
      var d = ri(rng, 2, 9), n = ri(rng, 1, d - 1), k = ri(rng, 2, 6);
      var r = fDiv(F(n, d), F(k));
      return P(E(n + '/' + d + ' ÷ ' + k + ' = □'), A_num(r, frac(r)), n + '/' + d + ' ÷ ' + k + ' = ' + n + '/' + d + ' × 1/' + k + ' = ' + frac(r));
    }
    if (t === 'natdivunit') { // 자연수 ÷ 단위분수
      var k2 = ri(rng, 2, 8), d2 = ri(rng, 2, 9);
      var r2 = fDiv(F(k2), F(1, d2));
      return P(E(k2 + ' ÷ 1/' + d2 + ' = □'), A_num(r2, frac(r2)), k2 + ' ÷ 1/' + d2 + ' = ' + k2 + ' × ' + d2 + ' = ' + r2.n);
    }
    if (t === 'natdivfrac') { // 자연수 ÷ 분수
      var k3 = ri(rng, 2, 8), d3 = ri(rng, 2, 9), n3 = ri(rng, 2, d3 - 1);
      var r3 = fDiv(F(k3), F(n3, d3));
      return P(E(k3 + ' ÷ ' + n3 + '/' + d3 + ' = □'), A_num(r3, frac(r3)), k3 + ' ÷ ' + n3 + '/' + d3 + ' = ' + k3 + ' × ' + d3 + '/' + n3 + ' = ' + fMix(r3));
    }
    if (t === 'samden') { // 분모가 같은 진분수끼리
      var d4 = ri(rng, 2, 9), n4 = ri(rng, 2, d4 - 1), m4 = ri(rng, 1, n4 - 1);
      var r4 = fDiv(F(n4, d4), F(m4, d4));
      return P(E(n4 + '/' + d4 + ' ÷ ' + m4 + '/' + d4 + ' = □'), A_num(r4, frac(r4)), n4 + '/' + d4 + ' ÷ ' + m4 + '/' + d4 + ' = ' + n4 + ' ÷ ' + m4 + ' = ' + frac(r4));
    }
    if (t === 'samdenunit') { // 나누는 수가 단위분수
      var d5 = ri(rng, 2, 9), n5 = ri(rng, 2, d5 - 1);
      var r5 = fDiv(F(n5, d5), F(1, d5));
      return P(E(n5 + '/' + d5 + ' ÷ 1/' + d5 + ' = □'), A_num(r5, frac(r5)), n5 + '/' + d5 + ' ÷ 1/' + d5 + ' = ' + n5);
    }
    if (t === 'difden') { // 분모가 다른 진분수끼리
      var a1 = ri(rng, 2, 9), b1 = ri(rng, 1, a1 - 1), a2 = ri(rng, 2, 9), b2 = ri(rng, 1, a2 - 1);
      if (a1 === a2) return null;
      var r6 = fDiv(F(b1, a1), F(b2, a2));
      return P(E(b1 + '/' + a1 + ' ÷ ' + b2 + '/' + a2 + ' = □'), A_num(r6, frac(r6)), b1 + '/' + a1 + ' ÷ ' + b2 + '/' + a2 + ' = ' + b1 + '/' + a1 + ' × ' + a2 + '/' + b2 + ' = ' + fMix(r6));
    }
    if (t === 'mixed') {
      var d6 = ri(rng, 2, 9), w6 = ri(rng, 1, 3), n6 = ri(rng, 1, d6 - 1), d7 = ri(rng, 2, 9), n7 = ri(rng, 1, d7 - 1), w7 = ri(rng, 1, 2);
      var X = F(w6 * d6 + n6, d6), Y = F(w7 * d7 + n7, d7);
      var r7 = fDiv(X, Y);
      return P(E(fMix(X) + ' ÷ ' + fMix(Y) + ' = □'), A_num(r7, frac(r7)), fMix(X) + ' ÷ ' + fMix(Y) + ' = ' + fMix(X) + ' × ' + fMix(F(Y.d, Y.n)) + ' = ' + fMix(r7));
    }
    return null;
  };

  // ============ 소수 ============
  function decStr(v, places) { return v.toFixed(places); }
  // 소수의 덧셈·뺄셈 (자릿수·세로/가로)
  G.decaddsub = function (rng, p) {
    var pl = p.places || 1;
    var maxv = Math.pow(10, pl + 1);
    var a = ri(rng, 11, maxv - 1) / Math.pow(10, pl), b = ri(rng, 11, maxv - 1) / Math.pow(10, pl);
    var op = p.op || '+';
    if (p.nat && rng() < 0.5) a = ri(rng, 1, 9) + a;
    if (p.natB && rng() < 0.5) b = ri(rng, 1, 9) + b;
    a = Number(a.toFixed(pl)); b = Number(b.toFixed(pl));
    if (p.carry && op === '+' && Math.floor(a) === Math.floor(a + b)) return null;
    if (op === '-' && a <= b) { var t = a; a = b + 0.1; b = t; a = Number(a.toFixed(pl)); }
    var r = op === '+' ? a + b : a - b;
    r = Number(r.toFixed(pl));
    if (r <= 0) return null;
    if (Math.abs(a * 10 - Math.round(a * 10)) < 1e-9 && pl === 1 && rng() < 0.6) return null;
    var rS = String(Number(r.toFixed(pl)));
    var fa = M.parseNum(decStr(a, pl)), fb = M.parseNum(decStr(b, pl));
    if (p.form === 'v') return P(M.vArith(decStr(a, pl), decStr(b, pl), op === '+' ? '+' : '−', rS.length), A_num(M.parseNum(rS), rS), decStr(a, pl) + ' ' + op + ' ' + decStr(b, pl) + ' = ' + rS);
    return P(E(decStr(a, pl) + ' ' + op + ' ' + decStr(b, pl) + ' = □'), A_num(M.parseNum(rS), rS), decStr(a, pl) + ' ' + op + ' ' + decStr(b, pl) + ' = ' + rS);
  };
  // 소수 알아보기 / 소수 사이의 관계
  G.decBasic = function (rng, p) {
    if (p.mode === 'read') { // 소수로 나타내기 (분수 → 소수)
      var pl = ri(rng, 1, 2), n = ri(rng, 1, 9), d = Math.pow(10, pl);
      var f = F(n, d);
      return P(E(n + '/' + d + ' = □'), A_num(f, M.fToDec(f)), n + '/' + d + ' = ' + M.fToDec(f));
    }
    if (p.mode === 'rel') { // 소수 사이의 관계 (1/10 배)
      var base = ri(rng, 1, 9) / 10;
      var v = Number((base / 10).toFixed(2));
      return P(E(decStr(base, 1) + '의 1/10 = □'), A_num(M.parseNum(decStr(v, 2)), decStr(v, 2)), decStr(base, 1) + ' ÷ 10 = ' + decStr(v, 2));
    }
    // 소수의 크기 비교
    if (p.places === 1) { // 3-1 6단원: 소수 첫째 자리까지만 (1.1~14.9)
      var x1 = ri(rng, 11, 149) / 10, y1 = ri(rng, 11, 149) / 10;
      if (Math.abs(x1 - y1) < 1e-9) return null;
      return P(E(decStr(x1, 1) + ' □ ' + decStr(y1, 1)), A_sym(x1 > y1 ? '>' : '<'), decStr(x1, 1) + ' ' + (x1 > y1 ? '>' : '<') + ' ' + decStr(y1, 1));
    }
    var pl2 = ri(rng, 1, 3);
    var x = Number((ri(rng, 1, 999) / Math.pow(10, pl2)).toFixed(pl2));
    var y = Number((ri(rng, 1, 999) / Math.pow(10, pl2)).toFixed(pl2));
    if (Math.abs(x - y) < 1e-9) return null;
    return P(E(decStr(x, pl2) + ' □ ' + decStr(y, pl2)), A_sym(x > y ? '>' : '<'), decStr(x, pl2) + ' ' + (x > y ? '>' : '<') + ' ' + decStr(y, pl2));
  };
  // 소수의 곱셈 (v3.7: 소수 두 자리 수·두~세 자리 자연수 포함, 소수 자리에 정수가 나오지 않도록 보장)
  function decRandNat(rng) { // 자연수: 한 자리·두 자리·세 자리 골고루 (두 자리 중심)
    var t = rng();
    if (t < 0.42) return ri(rng, 2, 9);
    if (t < 0.85) return ri(rng, 11, 99);
    return ri(rng, 101, 999);
  }
  function decRandStr(rng, ge1) { // 소수 문자열(소수부는 0이 아님) — 1~2자리
    var pl = rng() < 0.58 ? 1 : 2;
    var frac;
    if (pl === 1) frac = String(ri(rng, 1, 9));
    else frac = String(ri(rng, 0, 9)) + String(ri(rng, 1, 9)); // 01~99, 끝자리 0 금지
    var ip = ge1 ? String(ri(rng, 1, 9)) : '0';
    return ip + '.' + frac;
  }
  function decNum(s) { return M.parseNum(s); }
  G.decmul = function (rng, p) {
    var t = p.pat;
    var a, b; // 문자열로 생성해 소수점 이하 자리를 보존
    if (t === 'lt1nat') { a = decRandStr(rng, false); b = String(decRandNat(rng)); }
    else if (t === 'ge1nat') { a = decRandStr(rng, true); b = String(decRandNat(rng)); }
    else if (t === 'natlt1') { a = String(decRandNat(rng)); b = decRandStr(rng, false); }
    else if (t === 'natge1') { a = String(decRandNat(rng)); b = decRandStr(rng, true); }
    else if (t === 'lt1lt1') { a = decRandStr(rng, false); b = decRandStr(rng, false); }
    else if (t === 'ge1ge1') { a = decRandStr(rng, true); b = decRandStr(rng, true); }
    else { a = decRandStr(rng, true); b = String(ri(rng, 2, 9)); }
    var pa = decPlace(a), pb = decPlace(b);
    var prod = Number(a) * Number(b);
    var rStr = prod.toFixed(pa + pb);
    if (rStr.indexOf('.') >= 0) rStr = rStr.replace(/0+$/, '').replace(/\.$/, '');
    if (!/\d/.test(rStr)) return null;
    if (p.form === 'v' && rStr.replace('.', '').length > 5) return null; // 세로셈 5칸에 들어가는 답만
    if (p.form === 'v') {
      return P(vMulD(a, b, rStr.length, 1), A_num(M.parseNum(rStr), rStr), a + ' × ' + b + ' = ' + rStr);
    }
    return P(E(a + ' × ' + b + ' = □'), A_num(M.parseNum(rStr), rStr), a + ' × ' + b + ' = ' + rStr);
  };
  function vMulD(a, b, resLen, lines) {
    var w = Math.max(a.length, b.length) + 1;
    var isDec = String(a).indexOf('.') >= 0 || String(b).indexOf('.') >= 0;
    function vc(s) { var o = ''; for (var i = 0; i < s.length; i++) o += s[i] === ' ' ? '<span class="vc"></span>' : (s[i] === '.' ? '<span class="vc dot">.</span>' : '<span class="vc">' + s[i] + '</span>'); return o; }
    function pad(s, n) { while (s.length < n) s = ' ' + s; return s; }
    var rows = '<div class="vr">' + vc(pad(a, w)) + '</div><div class="vr"><span class="vc op">×</span>' + vc(pad(b, w - 1)) + '</div><div class="vline"></div>';
    for (var i = 0; i < (lines || 1); i++) rows += '<div class="vr res"><span class="vc op"></span><span class="blank vblank" style="min-width:calc(' + resLen + ' * 1.28em)"></span></div>';
    return '<span class="vert' + (isDec ? ' decvert' : '') + '">' + rows + '</span>';
  }
  // 곱의 소수점의 위치
  G.decpoint = function (rng, p) {
    var aStr = decRandStr(rng, true), k = pick(rng, [10, 100, 1000]);
    var r = Number((Number(aStr) * k).toFixed(2));
    var rStr = String(r);
    return P(E(aStr + ' × ' + k + ' = □'), A_num(M.parseNum(rStr), rStr), aStr + ' × ' + k + ' = ' + rStr);
  };
  // 소수 ÷ 자연수 (6-1 3단원)
  G.decdivnat = function (rng, p) {
    var mode = p.mode;
    var a, b, q, pl;
    if (mode === 'm1') { pl = 1; b = ri(rng, 2, 9); q = ri(rng, 11, 99) / 10; a = q * b; }
    else if (mode === 'm2') { pl = 1; b = ri(rng, 2, 9); q = ri(rng, 11, 99) / 10; a = q * b; }
    else if (mode === 'm3') { pl = 2; b = ri(rng, 2, 9); q = ri(rng, 11, 99) / 100; a = q * b; }
    else if (mode === 'm4') { pl = 2; b = ri(rng, 2, 9); q = ri(rng, 101, 999) / 1000; a = q * b; } // 몫의 자연수 0
    else if (mode === 'm5') { b = ri(rng, 2, 8); q = Number((ri(rng, 11, 99) / 10).toFixed(2)); a = Number((q * b).toFixed(2)); pl = 1; }
    else if (mode === 'm6') { pl = 2; b = ri(rng, 2, 9); q = Number((ri(rng, 101, 199) / 1000).toFixed(3)); a = Number((q * b).toFixed(2)); } // 몫의 소수 첫째자리 0
    else { b = ri(rng, 3, 9); q = Number((ri(rng, 11, 99) / 10).toFixed(1)); a = b * q; pl = 1; } // 자연수÷자연수(몫이 소수)
    a = Number(a.toFixed(2)); q = Number(q.toFixed(3));
    if (!isFinite(a) || a <= 0) return null;
    var aStr = (mode === 'm3' || mode === 'm4' || mode === 'm6') ? a.toFixed(2) : String(a);
    var qStr = String(q);
    var isNat = mode === 'nat';
    var html = p.form === 'v' ? M.longDiv((isNat ? String(a) : aStr), b) : E((isNat ? String(a) : aStr) + ' ÷ ' + b + ' = □');
    var ans = A_num(M.parseNum(qStr), qStr);
    if (p.form === 'v') ans.ui = { kind: 'vdiv', rem: false };
    return P(html, ans, (isNat ? a : aStr) + ' ÷ ' + b + ' = ' + qStr);
  };
  // 자연수 ÷ 자연수 (몫을 반올림하여 첫째/둘째 자리까지) — 표 두 칸
  G.decdivround = function (rng, p) {
    var a = ri(rng, 10, 99), b = ri(rng, 3, 9);
    if (a % b === 0) return null;
    var q1 = (a / b).toFixed(1), q2 = (a / b).toFixed(2);
    var html = tableHTML(['문제', '소수 첫째 자리까지', '소수 둘째 자리까지'], [[a + ' ÷ ' + b, '', '']], 'roundtab') +
      '<span class="qline"><span class="qtext">반올림한 몫을 차례로</span></span>' + BL;
    var ansHtml = q1 + ', ' + q2;
    var series = [M.parseNum(q1), M.parseNum(q2)];
    return P(html, A_series(series, ansHtml, true, ''), a + ' ÷ ' + b + ' = ' + (a / b).toFixed(4) + ' → ' + q1 + ', ' + q2);
  };
  // 소수의 나눗셈에서 나머지 구하기
  G.decdivrem = function (rng, p) {
    var b = ri(rng, 11, 89) / 10;
    var q = ri(rng, 2, 9);
    var r = ri(rng, 1, 9) / 10;
    var a = Number((b * q + r).toFixed(1));
    var qs = String(q), rs = r.toFixed(1);
    var html = p.form === 'v' ? M.longDiv(String(a), String(b)) : E(a + ' ÷ ' + b + ' = □');
    var ansr = A_rem(F(q), M.parseNum(rs), q + ' ⋯ ' + rs);
    if (p.form === 'v') ansr.ui = { kind: 'vdiv', rem: true };
    return P(html, ansr, a + ' ÷ ' + b + ' = ' + q + ' ⋯ ' + rs);
  };
  // 소수 ÷ 소수
  G.decdivdec = function (rng, p) {
    var t = p.pat;
    var b, q, a;
    if (t === 'd1d1') { b = ri(rng, 11, 89) / 10; q = ri(rng, 2, 9); }
    else if (t === 'd2d2') { b = ri(rng, 101, 899) / 100; q = ri(rng, 2, 9); }
    else if (t === 'diff') { b = pick(rng, [1.5, 2.5, 0.5, 1.2, 2.4, 3.6, 0.25, 1.25]); q = ri(rng, 2, 8); }
    else if (t === 'natdec') { b = pick(rng, [0.5, 1.5, 2.5, 0.4, 1.2, 2.4]); q = ri(rng, 2, 9); a = q * b; }
    else { b = ri(rng, 11, 99) / 10; q = ri(rng, 2, 8); }
    a = Number((b * q).toFixed(2));
    var aStr = String(a), bStr = String(b);
    var pa = decPlace(aStr), pb = decPlace(bStr);
    if (pa > pb) aStr = a.toFixed(pb < 1 ? pa : Math.max(pa, pb));
    var html = p.form === 'v' ? M.longDiv(aStr, bStr) : E(aStr + ' ÷ ' + bStr + ' = □');
    var ansq = A_num(F(q), String(q));
    if (p.form === 'v') ansq.ui = { kind: 'vdiv', rem: false };
    return P(html, ansq, aStr + ' ÷ ' + bStr + ' = ' + q);
  };
  // 몫을 반올림하여 소수 둘째 자리까지
  G.decquotround = function (rng, p) {
    var a = pick(rng, [3.7, 5.2, 8.1, 4.9, 7.3, 2.6]), b = pick(rng, [1.3, 1.7, 2.3, 0.9, 1.1]);
    var q = (a / b).toFixed(2);
    return P(E(a + ' ÷ ' + b + ' = □'), A_num(M.parseNum(q), q), a + ' ÷ ' + b + ' = ' + (a / b).toFixed(4) + ' → ' + q);
  };

  // ============ 혼합계산 (5-1 1단원) ============
  function evalExprSafe(s) {
    var tk = String(s).replace(/\{/g, '(').replace(/\}/g, ')').match(/\d+|[+\-×÷()]/g);
    if (!tk) return null;
    var i = 0, bad = false;
    function peek() { return tk[i]; }
    function expr() {
      var v = term();
      while (peek() === '+' || peek() === '-') { var op = tk[i++], r = term(); if (v === null || r === null) return null; v = op === '+' ? v + r : v - r; if (v < 0 || v !== Math.round(v)) { bad = true; return null; } }
      return v;
    }
    function term() {
      var v = factor();
      while (peek() === '×' || peek() === '÷') { var op = tk[i++], r = factor(); if (v === null || r === null) return null; if (op === '×') v = v * r; else { if (r === 0) { bad = true; return null; } v = v / r; } if (v < 0 || v !== Math.round(v)) { bad = true; return null; } }
      return v;
    }
    function factor() {
      var t = tk[i++];
      if (t === '(') { var v = expr(); if (tk[i++] !== ')') return null; return v; }
      if (t === undefined) return null;
      return Number(t);
    }
    var v = expr();
    if (bad || v === null || i !== tk.length) return null;
    return v;
  }
  G.mixed = function (rng, p) {
    var patt = p.patt; // 예: '+-', '-+', '×÷', '+-×', '+-÷', '(+-)×', '(+-)', '{...}'
    return retry(rng, function () {
      var nums = [], ops = [];
      var n = patt.replace(/[(){}]/g, '').length + 1;
      for (var i = 0; i < n; i++) {
        var big = p.big ? ri(rng, 11, 40) : ri(rng, 2, 9);
        nums.push(big);
      }
      var clean = patt.replace(/[(){}]/g, '');
      for (var j = 0; j < clean.length; j++) ops.push(clean[j]);
      // 큰 수끼리 곱해지지 않게 조정
      var exprArr = [];
      exprArr.push(String(nums[0]));
      for (var k = 0; k < ops.length; k++) {
        var opv = ops[k];
        if (opv === '×' || opv === '÷') nums[k + 1] = ri(rng, 2, 9);
        exprArr.push(opv); exprArr.push(String(nums[k + 1]));
      }
      var plain = exprArr.join(' ');
      var withParen;
      if (patt.indexOf('{') >= 0) {
        withParen = '({' + plain.split(' ').slice(0, 3).join(' ') + '} ' + plain.split(' ').slice(3).join(' ') + ')';
      } else if (patt.indexOf('(') >= 0) {
        withParen = '(' + plain.split(' ').slice(0, 3).join(' ') + ') ' + plain.split(' ').slice(3).join(' ');
      } else withParen = plain;
      var vPlain = evalExprSafe(plain), vParen = evalExprSafe(withParen);
      if (vPlain === null || vParen === null) return null;
      var target = patt.indexOf('(') >= 0 || patt.indexOf('{') >= 0 ? vParen : vPlain;
      if (target <= 0 || target > 2000) return null;
      var show = patt.indexOf('(') >= 0 || patt.indexOf('{') >= 0 ? withParen : plain;
      return P(E(show + ' = □'), A_num(F(target), String(target)), show + ' = ' + target);
    });
  };

  // ============ 약수·배수 ============
  G.divisors = function (rng, p) {
    var n = pick(rng, [12, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 45, 48, 54, 56, 60, 63, 64, 72, 80, 84, 90, 96, 100]);
    var ds = M.divisors(n);
    var ansHtml = ds.join(', ');
    return P('<span class="qline"><span class="qtext">' + n + '의 약수를 작은 수부터 모두 쓰세요</span></span>' + BL,
      A_series(ds.map(function (x) { return F(x); }), ansHtml, true, ''), n + '의 약수: ' + ansHtml);
  };
  G.multiples = function (rng, p) {
    var n = ri(rng, 3, 19);
    var arr = [n, n * 2, n * 3];
    var ansHtml = arr.join(', ');
    return P('<span class="qline"><span class="qtext">' + n + '의 배수를 가장 작은 수부터 3개 쓰세요</span></span>' + BL,
      A_series(arr.map(function (x) { return F(x); }), ansHtml, true, ''), n + '의 배수: ' + ansHtml);
  };
  G.commonDiv = function (rng, p) {
    var r = retry(rng, function () {
      var g = ri(rng, 2, 9), a = g * ri(rng, 2, 9), b = g * ri(rng, 2, 9);
      if (a === b) return null;
      var ds = M.divisors(a).filter(function (x) { return b % x === 0; });
      if (ds.length < 3) return null;
      return [a, b, ds];
    });
    var ansHtml = r[2].join(', ');
    return P('<span class="qline"><span class="qtext">' + r[0] + ', ' + r[1] + '의 공약수를 작은 수부터 모두 쓰세요</span></span>' + BL,
      A_series(r[2].map(function (x) { return F(x); }), ansHtml, true, ''), r[0] + ', ' + r[1] + '의 공약수: ' + ansHtml);
  };
  G.commonMul = function (rng, p) {
    var a = ri(rng, 3, 12), b = ri(rng, 3, 12);
    if (a === b) return null;
    var L = lcm(a, b), arr = [L, L * 2, L * 3];
    var ansHtml = arr.join(', ');
    return P('<span class="qline"><span class="qtext">' + a + ', ' + b + '의 공배수를 가장 작은 수부터 3개 쓰세요</span></span>' + BL,
      A_series(arr.map(function (x) { return F(x); }), ansHtml, true, ''), a + ', ' + b + '의 공배수: ' + ansHtml);
  };
  G.ladder = function (rng, p) {
    var r = retry(rng, function () {
      var g = ri(rng, 2, 9), a = g * ri(rng, 2, 7), b = g * ri(rng, 2, 7);
      if (gcd(a, b) !== g) return null;
      if (a === b) return null;
      return [a, b, g];
    });
    var mode = p.mode;
    var val = mode === 'gcd' ? r[2] : lcm(r[0], r[1]);
    // v3.7: 사다리 격자 대신 거꾸로 나눗셈 ) a  b + 아래 가로선 + → [ ]
    var html = M.backdivHTML(r[0], r[1]);
    return P(html, A_num(F(val), String(val)), r[0] + ', ' + r[1] + ' → ' + (mode === 'gcd' ? '최대공약수 ' : '최소공배수 ') + val);
  };

  // ============ 어림하기 (5-2 1단원) — v3.7: 세~다섯 자리 수 골고루, 만 단위까지 ============
  G.round = function (rng, p) {
    var place = p.place || 10;
    var mode = p.mode;
    var digits = pick(rng, [3, 4, 5]); // 세 자리·네 자리·다섯 자리 골고루
    var lo = Math.pow(10, digits - 1), hi = Math.pow(10, digits) - 1;
    if (digits === 3 && place === 1000 && mode !== 'up') digits = pick(rng, [4, 5]); // 버림·반올림으로 0이 되지 않게
    var n = ri(rng, Math.pow(10, digits - 1), Math.pow(10, digits) - 1);
    var v;
    if (mode === 'up') v = Math.ceil(n / place) * place;
    else if (mode === 'down') v = Math.floor(n / place) * place;
    else v = Math.round(n / place) * place;
    if (v === n || v <= 0) return null;
    return P(E(n + ' → □'), A_num(F(v), String(v)), n + ' → ' + v);
  };

  // ============ 비와 비율 (6학년) ============
  G.ratioWrite = function (rng, p) {
    var a = ri(rng, 2, 40), b = ri(rng, 2, 50);
    var t = ri(rng, 1, 3);
    var qt, ans;
    if (t === 1) { qt = a + '에 대한 ' + b + '의 비'; ans = [b, a]; }
    else if (t === 2) { qt = a + '와 ' + b + '의 비'; ans = [a, b]; }
    else { qt = a + '의 ' + b + '에 대한 비'; ans = [b, a]; }
    return P('<span class="qline"><span class="qtext">' + qt + '</span></span>' + BL,
      { k: 'ratio2', items: [F(ans[0]), F(ans[1])], html: ans[0] + ' : ' + ans[1] }, ans[0] + ' : ' + ans[1]);
  };
  G.ratioSimplest = function (rng, p) {
    var g = ri(rng, 2, 12), a = ri(rng, 2, 18), b = ri(rng, 2, 18);
    if (gcd(a, b) !== 1) return null;
    if (a === b) return null;
    return P('<span class="qline"><span class="qtext">' + (a * g) + ' : ' + (b * g) + '</span></span>' + BL,
      { k: 'ratio2', items: [F(a), F(b)], html: a + ' : ' + b }, (a * g) + ' : ' + (b * g) + ' ÷ ' + g + ' = ' + a + ' : ' + b);
  };
  G.ratioRate = function (rng, p) { // 비교하는 양, 기준량, 비율(분수), 비율(소수)
    var base = pick(rng, [2, 4, 5, 8, 10, 20, 25, 40, 50]);
    var comp = ri(rng, 1, base - 1);
    var mul = ri(rng, 2, 6);
    var A = base * mul, B = comp * mul;
    var f = F(comp, base), dec = M.fToDec(f);
    if (!dec) return null;
    var html = tableHTML(['비교하는 양', '기준량', '비율(분수)', '비율(소수)'], [[String(B), String(A), '', '']], 'ratiotab') +
      '<span class="qline"><span class="qtext">비율을 분수와 소수로</span></span>' + BL;
    var series = [f, M.parseNum(dec)];
    return P(html, A_series(series, frac(f) + ', ' + dec, true, ''), B + ' 대 ' + A + ' → ' + frac(f) + ', ' + dec);
  };
  G.percent = function (rng, p) {
    if (p.from === 'frac') {
      var den = pick(rng, [2, 4, 5, 10, 20, 25, 50, 100, 8, 40]), num = ri(rng, 1, den - 1);
      var val = num / den * 100;
      var vs = Number(val.toFixed(1));
      return P(E(num + '/' + den + ' = □ %'), A_num(M.parseNum(String(vs)), String(vs)), num + '/' + den + ' × 100 = ' + vs + '%');
    }
    var dv = pick(rng, [0.05, 0.12, 0.25, 0.4, 0.75, 0.9, 0.35, 1.2, 2.5, 0.64, 0.08, 1.5]);
    return P(E(String(dv) + ' = □ %'), A_num(F(Math.round(dv * 100)), String(Math.round(dv * 100))), dv + ' × 100 = ' + Math.round(dv * 100) + '%');
  };
  G.percentTable = function (rng, p) { // 백분율 → 분수, 소수
    var pct = pick(rng, [5, 12, 25, 40, 75, 90, 150, 264, 8, 64, 35, 120]);
    var f = F(pct, 100), dec = M.fToDec(f) || String(pct / 100);
    var html = tableHTML(['백분율', '분수', '소수'], [[pct + '%', '', '']], 'ratiotab') +
      '<span class="qline"><span class="qtext">분수(기약분수)와 소수로</span></span>' + BL;
    return P(html, A_series([f, M.parseNum(String(dec))], frac(f) + ', ' + dec, true, ''), pct + '% → ' + frac(f) + ', ' + dec);
  };
  G.proportion = function (rng, p) { // 비례식에서 □
    var a = ri(rng, 2, 9), b = ri(rng, 2, 9), k = ri(rng, 2, 6);
    var c = a * k, d = b * k;
    var t = ri(rng, 1, 2);
    if (t === 1) return intP(E(a + ' : ' + b + ' = □ : ' + d), c, a + ' : ' + b + ' = ' + c + ' : ' + d);
    return intP(E(a + ' : ' + b + ' = ' + c + ' : □'), d, a + ' : ' + b + ' = ' + c + ' : ' + d);
  };
  G.propShare = function (rng, p) {
    var r = retry(rng, function () {
      var a = ri(rng, 2, 9), b = ri(rng, 2, 9);
      if (gcd(a, b) !== 1) return null;
      var k = ri(rng, 3, 15);
      return [k * (a + b), a, b, k * a, k * b];
    });
    var eul = (function (n) { var d = Math.abs(n) % 10; if (d === 0) return '을'; return [undefined, '을', '를', '을', '를', '를', '을', '을', '을', '를'][d]; })(r[0]);
    var html = '<span class="qline multi"><span class="qtext">' + r[0] + eul + ' ' + r[1] + ' : ' + r[2] + '로 비례배분</span><span class="hintline" style="font-size:.72em">비의 순서대로 두 수를 쓰세요</span></span>' + BL;
    return P(html, A_series([F(r[3]), F(r[4])], r[3] + ', ' + r[4], true, ''), r[0] + ' × ' + r[1] + '/' + (r[1] + r[2]) + ' = ' + r[3] + ', ' + r[0] + ' × ' + r[2] + '/' + (r[1] + r[2]) + ' = ' + r[4]);
  };

  // ============ 5-2 분수와 소수 크기 비교 (v3.7: 대분수·분모 세 자리·소수 셋째 자리까지) ============
  G.fracDecCompare = function (rng, p) {
    var type = rng(); // 0.45 진분수, 0.35 대분수, 0.2 분모가 큰 진분수
    var f, fHtml;
    if (type < 0.38) {
      var d = pick(rng, [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16, 19, 20, 25, 40, 50]);
      var n = ri(rng, 1, d - 1);
      f = F(n, d);
      fHtml = '<span class="fr"><span class="fn">' + n + '</span><span class="fd">' + d + '</span></span>';
    } else if (type < 0.72) {
      var d2 = pick(rng, [4, 5, 6, 8, 9, 10, 12, 15, 20, 25, 50, 100, 250]);
      var n2 = ri(rng, 1, d2 - 1), w = ri(rng, 1, 3);
      f = F(w * d2 + n2, d2);
      fHtml = '<span class="mx"><span class="mi">' + w + '</span><span class="fr"><span class="fn">' + n2 + '</span><span class="fd">' + d2 + '</span></span></span>';
    } else {
      var d3 = pick(rng, [11, 12, 13, 15, 16, 19, 20, 25, 40, 50, 100, 125, 250]);
      var n3 = ri(rng, 1, d3 - 1);
      f = F(n3, d3);
      fHtml = '<span class="fr"><span class="fn">' + n3 + '</span><span class="fd">' + d3 + '</span></span>';
    }
    // 소수: 소수 1~3자리, 1 이상도 섞는다
    var pl = ri(rng, 1, 3);
    var ge1 = rng() < 0.45;
    var ip = ge1 ? ri(rng, 1, 3) : 0;
    var fracInt = pl === 1 ? ri(rng, 1, 9) : (pl === 2 ? ri(rng, 1, 99) : ri(rng, 1, 999));
    var decStr = String(ip) + '.' + String(fracInt).padStart(pl, '0');
    var other = M.parseNum(decStr);
    if (!other) return null;
    var cmp = f.n * other.d - other.n * f.d;
    if (cmp === 0) return null;
    var sym = cmp > 0 ? '>' : '<';
    if (rng() < 0.5) {
      return P('<span class="eq fdcmp">' + fHtml + ' <span class="blank qblank"></span> ' + decStr + '</span>', A_sym(sym), nst(f) + ' ' + sym + ' ' + decStr);
    }
    var sym2 = sym === '>' ? '<' : '>';
    return P('<span class="eq fdcmp">' + decStr + ' <span class="blank qblank"></span> ' + fHtml + '</span>', A_sym(sym2), decStr + ' ' + sym2 + ' ' + nst(f));
  };
  function nst(f) { return f.d === 1 ? String(f.n) : (f.n < f.d ? f.n + '/' + f.d : Math.floor(f.n / f.d) + ' ' + (f.n % f.d) + '/' + f.d); }

  global.GENS3 = G;
})(typeof window !== 'undefined' ? window : globalThis);
