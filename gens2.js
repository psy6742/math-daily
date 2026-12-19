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
    if (r6.n > 999 || r6.d > 999) return null; // 입력 칸 3자리 이하
    var ans6 = A_num(r6, frac(r6));
    ans6.ui = undefined; // v3.8: 답 칸은 fracflex(빈칸 1칸 → 분수/대분수 버튼)로 통일 — driver.applyAnsUI가 fmul에 붙인다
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
  // v3.8: 정수 스케일 → 문자열 (부동소수점 오차 없이, 소수 자리에 소수점 없는 정수 금지 규칙을 지킨다)
  function decFromScaled(scaled, places) { // 소수점을 반드시 포함 (끝 0은 정리, 소수부가 비면 .0)
    var neg = scaled < 0; var s = String(Math.abs(Math.round(scaled)));
    if (places <= 0) return (neg ? '-' : '') + s;
    while (s.length <= places) s = '0' + s;
    var ip = s.slice(0, s.length - places), fp = s.slice(s.length - places).replace(/0+$/, '');
    return (neg ? '-' : '') + ip + '.' + (fp || '0');
  }
  function numFromScaled(scaled, places) { // 소수점이 필요할 때만 (정수면 정수로)
    var neg = scaled < 0; var s = String(Math.abs(Math.round(scaled)));
    if (places <= 0) return (neg ? '-' : '') + s;
    while (s.length <= places) s = '0' + s;
    var ip = s.slice(0, s.length - places), fp = s.slice(s.length - places).replace(/0+$/, '');
    return (neg ? '-' : '') + ip + (fp ? '.' + fp : '');
  }
  // 소수 ÷ 자연수 (6-1 3단원) — v3.8 차시별 규칙
  //   m1: 나누는 수 한 자리(2~9) · m2: 나누는 수 십의 자리(11~99) · m3: 몫이 소수 두 자리(피제수 정수부 십의 자리까지, 예: 64.65)
  //   m4: 몫의 자연수가 0 (한·두 자리 자연수로 나누기: 16)7.68, 82)63.14) · m5: 소수 끝자리 아래 0을 내림(26)84.5)
  //   m6: 몫의 소수 첫째 자리가 0 (2)18.08, 51)54.57, 5)0.17) · nat: 자연수 ÷ 자연수 — 이름에 '자연수'가 있으니 두 수 모두 자연수만
  G.decdivnat = function (rng, p) {
    var mode = p.mode;
    return retry(rng, function () {
      var b, aStr, qStr, isNat = (mode === 'nat');
      if (mode === 'm1') {
        b = ri(rng, 2, 9); var q10 = ri(rng, 11, 99);
        if (q10 % 10 === 0) return null;
        var a10 = q10 * b;
        if (a10 % 10 === 0 || a10 >= 1000) return null;
        aStr = decFromScaled(a10, 1); qStr = decFromScaled(q10, 1);
      } else if (mode === 'm2') {
        b = ri(rng, 11, 99); var q10b = ri(rng, 1, 99);
        if (q10b % 10 === 0) return null;
        var a10b = q10b * b;
        if (a10b % 10 === 0 || a10b >= 1000) return null;
        aStr = decFromScaled(a10b, 1); qStr = decFromScaled(q10b, 1);
      } else if (mode === 'm3') {
        b = ri(rng, 2, 9); var q100 = ri(rng, 101, 9999);
        if (q100 % 10 === 0) return null;
        var a100 = q100 * b;
        if (a100 % 100 === 0 || a100 >= 10000) return null;
        aStr = decFromScaled(a100, 2); qStr = decFromScaled(q100, 2);
      } else if (mode === 'm4') {
        var two = rng() < 0.58;
        b = two ? ri(rng, 11, 99) : ri(rng, 2, 9);
        var q100b = (rng() < 0.38) ? ri(rng, 1, 9) * 10 : ri(rng, 1, 99);
        var a100b = q100b * b;
        if (a100b % 100 === 0 || a100b >= 10000) return null;
        aStr = decFromScaled(a100b, 2); qStr = decFromScaled(q100b, 2);
      } else if (mode === 'm5') {
        var t5 = rng();
        b = t5 < 0.34 ? ri(rng, 3, 9) : ri(rng, 11, 99);
        var q100c = ri(rng, 101, 999);
        if (q100c % 10 === 0) return null;
        var a100c = q100c * b;
        if (a100c % 10 !== 0 || a100c % 100 === 0 || a100c >= 10000) return null;
        aStr = decFromScaled(a100c, 2); qStr = decFromScaled(q100c, 2);
      } else if (mode === 'm6') {
        b = rng() < 0.4 ? ri(rng, 2, 9) : ri(rng, 11, 99);
        var w6 = ri(rng, 0, 9), h6 = ri(rng, 0, 9), t6 = ri(rng, 0, 9);
        if (h6 === 0 && t6 === 0) return null;
        var q1000 = w6 * 1000 + h6 * 10 + t6; // 소수 첫째 자리(백분의 일 자리)가 0
        if (q1000 < 10) return null;
        var a1000 = q1000 * b;
        if (a1000 % 1000 === 0 || a1000 >= 100000 || a1000 < 50) return null;
        aStr = decFromScaled(a1000, 3); qStr = decFromScaled(q1000, 3);
      } else {
        b = pick(rng, [2, 4, 5, 8, 10, 20, 25, 40, 50, 2, 4, 5, 8]);
        var aNat = rng() < 0.25 ? ri(rng, 101, 999) : ri(rng, 11, 99);
        if (aNat % b === 0) return null;
        var qn = aNat * 1000 / b;
        if (qn % 1 !== 0) return null;
        aStr = String(aNat); qStr = decFromScaled(qn, 3);
        if (aStr.indexOf('.') >= 0 || qStr.indexOf('.') < 0) return null;
      }
      if (!isNat && (aStr.indexOf('.') < 0 || qStr.indexOf('.') < 0)) return null;
      if (!isNat && /[.][0]$/.test(aStr)) return null;
      if (!isNat && /[.][0]$/.test(qStr)) return null;
      if (Number(aStr) <= 0 || Number(aStr) >= 1000) return null;
      var html = p.form === 'v' ? M.longDiv(aStr, b) : E(aStr + ' ÷ ' + b + ' = □');
      var ans = A_num(M.parseNum(qStr), qStr);
      if (p.form === 'v') ans.ui = { kind: 'vdiv', rem: false };
      return P(html, ans, aStr + ' ÷ ' + b + ' = ' + qStr);
    });
  };
  // 자연수 ÷ 자연수 (몫을 반올림하여 첫째/둘째 자리까지) — v3.8: 표 안의 두 칸에 각각 입력
  G.decdivround = function (rng, p) {
    return retry(rng, function () {
      var a = ri(rng, 10, 99), b = ri(rng, 3, 9);
      if (a % b === 0) return null;
      var qv = a / b;
      var t1 = Math.abs((qv * 10) % 1 - 0.5), t2 = Math.abs((qv * 100) % 1 - 0.5);
      if (t1 < 1e-6 || t2 < 1e-6) return null; // 딱 .5 경계는 반올림이 모호해 피한다
      var q1 = (Math.round(qv * 10 + 1e-9) / 10).toFixed(1);
      var q2 = (Math.round(qv * 100 + 1e-9) / 100).toFixed(2);
      var ansHtml = q1 + ', ' + q2;
      var ans = A_series([M.parseNum(q1), M.parseNum(q2)], ansHtml, true, '');
      ans.ui = { kind: 'boxes', n: 2, max: [5, 5], need: [0, 1], join: 'comma' };
      ans.parts = [q1, q2];
      var html = tableHTML(['문제', '소수 첫째 자리까지', '소수 둘째 자리까지'], [[a + ' ÷ ' + b, BL, BL]], 'roundtab');
      return P(html, ans, a + ' ÷ ' + b + ' = ' + qv.toFixed(4) + ' → ' + q1 + ', ' + q2);
    });
  };
  // 소수의 나눗셈에서 나머지 구하기 — v3.8: 나누는 수도 나누어지는 수도 반드시 소수
  G.decdivrem = function (rng, p) {
    return retry(rng, function () {
      var b10 = ri(rng, 11, 89); if (b10 % 10 === 0) return null; // 1.1~8.9 (소수 한 자리)
      var q = ri(rng, 2, 12);
      var r100 = ri(rng, 1, b10 * 10 - 1); // 나머지 < 나누는 수, 소수 두 자리까지
      var a100 = q * b10 * 10 + r100;
      if (a100 % 100 === 0 || a100 < 10) return null; // 나누어지는 수는 소수(정수 금지)
      var aStr = decFromScaled(a100, 2), bStr = decFromScaled(b10, 1), rs = decFromScaled(r100, 2);
      if (aStr.indexOf('.') < 0 || bStr.indexOf('.') < 0) return null;
      if (/[.][0]$/.test(aStr)) return null;
      var html = p.form === 'v' ? M.longDiv(aStr, bStr) : E(aStr + ' ÷ ' + bStr + ' = □');
      var ansr = A_rem(F(q), M.parseNum(rs), q + ' ⋯ ' + rs);
      if (p.form === 'v') ansr.ui = { kind: 'vdiv', rem: true };
      return P(html, ansr, aStr + ' ÷ ' + bStr + ' = ' + q + ' ⋯ ' + rs);
    });
  };
  // 소수 ÷ 소수 — v3.8: 자릿수 규칙·소수점 있는 수만
  G.decdivdec = function (rng, p) {
    var t = p.pat;
    return retry(rng, function () {
      var aStr, bStr, qStr, ansq;
      if (t === 'd1d1') { // 소수 한 자리 ÷ 소수 한 자리
        var b10 = ri(rng, 11, 89); if (b10 % 10 === 0) return null;
        var q = ri(rng, 2, 9); var a10 = b10 * q;
        if (a10 % 10 === 0) return null;
        aStr = decFromScaled(a10, 1); bStr = decFromScaled(b10, 1); qStr = String(q);
      } else if (t === 'd2d2') { // 소수 두 자리 ÷ 소수 두 자리
        var b100 = ri(rng, 101, 899); if (b100 % 10 === 0) return null;
        var q2 = ri(rng, 2, 9); var a100 = b100 * q2;
        if (a100 % 10 === 0 || a100 >= 10000) return null; // 피제수도 소수 두 자리
        aStr = decFromScaled(a100, 2); bStr = decFromScaled(b100, 2); qStr = String(q2);
      } else if (t === 'diff') { // 자릿수가 다른 두 소수 — 반드시 서로 다른 자릿수 (0.8 ) 5.36, 3.5 ) 2.205)
        var b10d = ri(rng, 11, 99); if (b10d % 10 === 0) return null;
        var q100 = ri(rng, 20, 999); // 0.20~9.99
        var a1000 = b10d * q100; // 천분의 일 자리까지
        if (a1000 % 100 === 0 || a1000 >= 100000) return null; // 피제수 소수 둘째 자리 이하 → 나누는 수(한 자리)와 자릿수가 다름
        aStr = decFromScaled(a1000, 3); bStr = decFromScaled(b10d, 1); qStr = decFromScaled(q100, 2);
        if (decPlace(aStr) === decPlace(bStr)) return null;
      } else if (t === 'natdec') { // 자연수 ÷ 소수 — 피제수는 자연수만, 나누는 수는 소수
        var b100n = pick(rng, [50, 150, 250, 40, 120, 240, 20, 80, 160, 25, 125, 450, 75, 15, 35, 65, 30, 90, 60]);
        if (b100n % 100 === 0) return null;
        var qn = ri(rng, 2, 9);
        var a100n = qn * b100n; if (a100n % 100 !== 0) return null;
        var aNat = a100n / 100; if (aNat <= 0 || aNat >= 100) return null;
        aStr = String(aNat); bStr = decFromScaled(b100n, 2); qStr = String(qn);
        if (aStr.indexOf('.') >= 0 || bStr.indexOf('.') < 0) return null;
      } else {
        var b10x = ri(rng, 11, 99); if (b10x % 10 === 0) return null;
        var qx = ri(rng, 2, 8); var a10x = b10x * qx;
        if (a10x % 10 === 0) return null;
        aStr = decFromScaled(a10x, 1); bStr = decFromScaled(b10x, 1); qStr = String(qx);
      }
      var html = p.form === 'v' ? M.longDiv(aStr, bStr) : E(aStr + ' ÷ ' + bStr + ' = □');
      ansq = A_num(M.parseNum(qStr), qStr);
      if (p.form === 'v') ansq.ui = { kind: 'vdiv', rem: false };
      return P(html, ansq, aStr + ' ÷ ' + bStr + ' = ' + qStr);
    });
  };
  // 몫을 반올림하여 소수 둘째 자리까지 — v3.8: 잠수네 수준(42.195 ÷ 2.5, 73.96 ÷ 9.5, 62.49 ÷ 7.28)까지 상향
  G.decquotround = function (rng, p) {
    return retry(rng, function () {
      var ap = pick(rng, [1, 2, 3, 2, 3, 1]), aScaled, places = ap;
      if (ap === 1) aScaled = ri(rng, 2, 999);
      else if (ap === 2) aScaled = ri(rng, 10, 9999);
      else aScaled = ri(rng, 100, 99999);
      if (aScaled % 10 === 0) return null;
      var aStr = decFromScaled(aScaled, places);
      var bp = rng() < 0.55 ? 1 : 2, bScaled;
      if (bp === 1) bScaled = ri(rng, 5, 162); else bScaled = ri(rng, 15, 1620);
      if (bp === 1 && bScaled % 10 === 0) return null;
      if (bp === 2 && (bScaled % 10 === 0 || bScaled % 100 === 0)) return null;
      var bStr = bp === 1 ? decFromScaled(bScaled, 1) : decFromScaled(bScaled, 2);
      if (bStr.indexOf('.') < 0) return null;
      var a = Number(aStr), b = Number(bStr);
      if (!(b > 0.05) || b > 16.5) return null;
      var qv = a / b;
      if (!(qv > 0.05) || qv >= 100) return null;
      var t2 = Math.abs((qv * 100) % 1 - 0.5), t3 = (qv * 100) % 1;
      if (Math.abs(t3) < 1e-6) return null; // 이미 소수 둘째 자리까지 떨어지는 수
      if (t2 < 1e-5) return null; // 반올림 경계 .5
      var q2 = (Math.round(qv * 100 + 1e-9) / 100).toFixed(2);
      return P(E(aStr + ' ÷ ' + bStr + ' = □'), A_num(M.parseNum(q2), q2), aStr + ' ÷ ' + bStr + ' = ' + qv.toFixed(4) + ' → ' + q2);
    });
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
  // 가장 간단한 자연수의 비로 나타내기 — v3.8: 자연수 비 + 소수·분수(대분수)·소수 혼합 비
  G.ratioSimplest = function (rng, p) {
    return retry(rng, function () {
      var t1, t2, f1, f2;
      function randProper() {
        var d = ri(rng, 2, 9), n = ri(rng, 1, d - 1);
        if (gcd(n, d) !== 1) return null;
        return { tok: n + '/' + d, f: F(n, d) };
      }
      function randMixed() {
        var d = ri(rng, 2, 9), n = ri(rng, 1, d - 1), w = ri(rng, 1, 4);
        if (gcd(n, d) !== 1) return null;
        return { tok: w + '_' + n + '/' + d, f: F(w * d + n, d) };
      }
      function randDec() {
        var s100 = pick(rng, [25, 50, 75, 20, 40, 60, 80, 15, 35, 65, 85, 5, 125, 150, 175, 225, 250, 45, 90]);
        var v = F(s100, 100), ds = M.fToDec(v);
        if (!ds || ds.indexOf('.') < 0) return null;
        return { tok: ds, f: v };
      }
      function randMixAny() { return rng() < 0.5 ? randProper() : randMixed(); }
      var kind = rng();
      if (kind < 0.24) { // 자연수 : 자연수
        var g = ri(rng, 2, 12), a = ri(rng, 2, 18), b = ri(rng, 2, 18);
        if (gcd(a, b) !== 1 || a === b) return null;
        t1 = String(a * g); t2 = String(b * g); f1 = F(a * g); f2 = F(b * g);
      } else if (kind < 0.47) { // 소수 : 소수 (16.2 : 25.2, 0.63 : 0.9)
        var a2 = ri(rng, 2, 14), b2 = ri(rng, 2, 14);
        if (gcd(a2, b2) !== 1 || a2 === b2) return null;
        var s100b = pick(rng, [5, 6, 7, 8, 9, 12, 15, 18, 24, 25, 35, 36, 45, 48, 60, 75, 90, 125, 135, 150, 175, 225, 250]);
        var x100 = a2 * s100b, y100 = b2 * s100b;
        if (x100 % 100 === 0 || y100 % 100 === 0) return null; // 둘 다 소수(소수점 있음)
        if (x100 >= 10000 || y100 >= 10000) return null;
        t1 = decFromScaled(x100, 2); t2 = decFromScaled(y100, 2); f1 = F(a2); f2 = F(b2);
      } else {
        var A = null, B = null, tries = 0;
        var cats = ri(rng, 1, 5);
        while (tries++ < 40) {
          var x, y;
          if (cats === 1) { x = randMixAny(); y = randMixAny(); }        // 분수·대분수 : 분수·대분수
          else if (cats === 2) { x = randMixAny(); y = randDec(); }       // 분수·대분수 : 소수
          else if (cats === 3) { x = randDec(); y = randDec(); }          // 소수 : 소수
          else if (cats === 4) { x = randMixed(); y = randMixed(); }      // 대분수 : 대분수
          else { x = randDec(); y = randMixAny(); }                      // 소수 : 분수·대분수
          if (!x || !y) continue;
          if (x.tok === y.tok || (x.f.n === y.f.n && x.f.d === y.f.d)) continue;
          A = x; B = y; break;
        }
        if (!A || !B) return null;
        t1 = A.tok; t2 = B.tok; f1 = A.f; f2 = B.f;
      }
      var num = f1.n * f2.d, den = f1.d * f2.n;
      if (!num || !den || num < 0 || den <= 0) return null;
      var gg = gcd(num, den); num /= gg; den /= gg;
      if (num === den || num > 200 || den > 200 || num < 1 || den < 1) return null;
      var expr = t1 + ' : ' + t2 + ' = □';
      return P(E(expr), { k: 'ratio2', items: [F(num), F(den)], html: num + ' : ' + den }, t1 + ' : ' + t2 + ' = ' + num + ' : ' + den);
    });
  };
  G.ratioRate = function (rng, p) { // 비교하는 양, 기준량, 비율(분수), 비율(소수) — v3.8: 표 안 4칸 입력, 문장 3종
    return retry(rng, function () {
      var q0 = pick(rng, [2, 4, 5, 8, 10, 20, 25, 40, 50]);
      var p0 = ri(rng, 1, Math.min(q0 * 2 - 1, 99));
      if (gcd(p0, q0) !== 1 || p0 === q0) return null;
      var kmin = Math.max(1, Math.ceil(4 / Math.min(p0, q0)));
      var kmax = Math.floor(99 / Math.max(p0, q0));
      if (kmax < kmin) return null;
      var k = ri(rng, kmin, kmax);
      var x = p0 * k, y = q0 * k;
      if (x < 4 || y < 4 || x > 99 || y > 99 || x === y) return null;
      var f = F(p0, q0), dec = M.fToDec(f);
      if (!dec || dec.indexOf('.') < 0 || dec.length > 6) return null;
      var t = ri(rng, 1, 3), sentence;
      if (t === 1) sentence = x + '와 ' + y + '의 비';
      else if (t === 2) sentence = y + '에 대한 ' + x + '의 비';
      else sentence = x + ' 대 ' + y;
      var frCell = '<span class="qfr"><span class="blank ansblank"></span><i class="qfbar"></i><span class="blank ansblank"></span></span>';
      var html = tableHTML(['문장', '비교하는 양', '기준량', '비율 (분수)', '비율 (소수)'], [[esc(sentence), BL, BL, frCell, BL]], 'ratiotab ratio4');
      var parts = [String(x), String(y), String(p0), String(q0), dec];
      var ans = M.A_custom(function (s) {
        var ps = String(s).split(',').map(function (t) { return t.trim(); });
        if (ps.length !== 5) return false;
        if (!/^\d+$/.test(ps[0]) || !/^\d+$/.test(ps[1])) return false;
        if (+ps[0] !== x || +ps[1] !== y) return false;
        if (!/^\d+$/.test(ps[2]) || !/^\d+$/.test(ps[3])) return false;
        var den = +ps[3]; if (!den) return false;
        var ff = F(+ps[2], den);
        if (ff.n !== f.n || ff.d !== f.d) return false;
        var dv = M.parseNum(ps[4]); if (!dv) return false;
        return dv.n * f.d === f.n * dv.d;
      }, parts.join(', '), '');
      ans.ui = { kind: 'boxes', n: 5, max: [2, 2, 2, 2, 6], need: [0, 1, 2, 3, 4], join: 'comma' };
      ans.parts = parts;
      return P(html, ans, sentence + ' → 비교하는 양 ' + x + ', 기준량 ' + y + ', 비율 ' + p0 + '/' + q0 + ' = ' + dec);
    });
  };
  // 분수·소수를 백분율로 — v3.8: 문제 옆 % 고정 제거, 숫자패드 % 버튼으로 %까지 입력(없으면 오답), 대분수·분모 세 자리 상향
  G.percent = function (rng, p) {
    return retry(rng, function () {
      var expr, pctScaled, pl;
      if (p.from === 'frac') {
        var dens = [4, 5, 8, 10, 20, 25, 40, 50, 100, 125, 200, 250, 500, 250, 40, 20, 25];
        var d = pick(rng, dens);
        var mixed = rng() < 0.42;
        var w = mixed ? ri(rng, 1, 2) : 0;
        var n = ri(rng, 1, d - 1);
        if (gcd(n, d) !== 1) return null;
        expr = mixed ? (w + '_' + n + '/' + d) : (n + '/' + d);
        var val10 = (w * d + n) * 1000 / d; // 백분율 × 10
        if (Math.abs(val10 - Math.round(val10)) > 1e-6) return null;
        pctScaled = Math.round(val10); pl = 1;
        if (pctScaled <= 0 || pctScaled > 3000) return null;
      } else {
        var pool = [0.05, 0.12, 0.25, 0.4, 0.75, 0.9, 0.35, 1.2, 2.5, 0.64, 0.08, 1.5, 0.125, 0.035, 1.045, 0.375, 0.065, 0.82, 1.25, 0.06, 2.04, 0.45, 0.18, 0.33, 1.04, 0.875, 0.005, 0.015];
        var dv = pick(rng, pool);
        var v100 = dv * 100 * 100;
        if (Math.abs(v100 - Math.round(v100)) > 1e-6) return null;
        pctScaled = Math.round(v100); pl = 2;
        var dvStr = numFromScaled(Math.round(dv * 1000), 3);
        if (dvStr.indexOf('.') < 0) return null;
        expr = dvStr;
      }
      var pctStr = numFromScaled(pctScaled, pl);
      var wantVal = F(pctScaled, Math.pow(10, pl)); // 입력하는 수는 백분율 값 자체 (예: 155%)
      var ans = M.A_custom(function (s) {
        if (!/%$/.test(s)) return false;
        var body = s.slice(0, -1).trim();
        if (!/^\d+(?:\.\d+)?$/.test(body)) return false;
        var f = M.parseNum(body); if (!f) return false;
        return f.n * wantVal.d === wantVal.n * f.d;
      }, pctStr + '%', '');
      ans.ui = { kind: 'pct' };
      var sol = expr.replace('_', ' ') + ' = ' + pctStr + '%';
      return P(E(expr + ' = □'), ans, sol);
    });
  };
  G.percentTable = function (rng, p) { // 백분율 → 분수, 소수 — v3.8: 100% 초과·소수점 이하 백분율, 표 안 칸 입력
    return retry(rng, function () {
      var over = rng() < 0.45;
      var tenths, tries = 0;
      if (rng() < 0.5) { // 정수 백분율
        var v = over ? ri(rng, 101, 300) : ri(rng, 5, 95);
        tenths = v * 10;
      } else { // 소수 한 자리 백분율 (12.5%, 35.2%, 37.5%)
        var lo = over ? 1001 : 11, hi = over ? 3000 : 995;
        do { tenths = ri(rng, lo, hi); } while (tenths % 10 === 0 && ++tries < 60);
        if (tenths % 10 === 0) return null;
      }
      if (tenths <= 0 || tenths > 3000) return null;
      var pctStr = numFromScaled(tenths, 1);
      var f = F(tenths, 1000);
      if (f.n > 999 || f.d > 999) return null; // 분자·분모가 세 자리 이하인 잠수네 수준만
      var decStr = numFromScaled(tenths, 3);
      if (decStr.indexOf('.') < 0) return null; // 100%·200%처럼 소수가 정수로 떨어지는 값은 피한다
      var frCell = '<span class="qfr"><span class="blank ansblank"></span><i class="qfbar"></i><span class="blank ansblank"></span></span>';
      var html = tableHTML(['백분율', '분수', '소수'], [[pctStr + ' %', frCell, BL]], 'ratiotab ptab');
      var parts = [String(f.n), String(f.d), decStr];
      var ans = M.A_custom(function (s) {
        var ps = String(s).split(',').map(function (x) { return x.trim(); });
        if (ps.length !== 3) return false;
        if (!/^\d+$/.test(ps[0]) || !/^\d+$/.test(ps[1])) return false;
        var den = +ps[1]; if (!den) return false;
        var ff = F(+ps[0], den);
        if (ff.n !== f.n || ff.d !== f.d) return false;
        var dv = M.parseNum(ps[2]); if (!dv) return false;
        return dv.n * f.d === f.n * dv.d;
      }, parts.join(', '), '');
      ans.ui = { kind: 'boxes', n: 3, max: [3, 3, 6], need: [0, 1, 2], join: 'comma' };
      ans.parts = parts;
      return P(html, ans, pctStr + '% → ' + f.n + '/' + f.d + ', ' + decStr);
    });
  };
  G.proportion = function (rng, p) { // 비례식에서 □ — v3.8: 네모가 등호 앞쪽(왼쪽 항)에도 골고루
    return retry(rng, function () {
      var a = ri(rng, 2, 12), b = ri(rng, 2, 12);
      if (a === b || gcd(a, b) !== 1) return null;
      var k = pick(rng, [2, 3, 4, 5, 6, 8, 10, 4, 5, 6, 12, 15, 20, 2, 3, 25]);
      var c = a * k, d = b * k;
      if (c > 300 || d > 300) return null;
      var t = ri(rng, 1, 4), q, ans;
      if (t === 1) { q = a + ' : ' + b + ' = □ : ' + d; ans = c; }
      else if (t === 2) { q = a + ' : ' + b + ' = ' + c + ' : □'; ans = d; }
      else if (t === 3) { q = '□ : ' + d + ' = ' + a + ' : ' + b; ans = c; }
      else { q = c + ' : □ = ' + a + ' : ' + b; ans = d; }
      return intP(E(q), ans, q.replace('□', String(ans)) + ' (외항의 곱 = 내항의 곱)');
    });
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
