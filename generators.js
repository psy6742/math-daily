/* 일일 연산 챌린지 — 문제 생성기 (1~6학년 269개 유형)
   모든 문제는 문제지 번호(시드)로부터 결정적으로 재현된다. 개인정보 0건. */
(function (global) {
  'use strict';

  // ---------- 시드 / 난수 ----------
  function hashStr(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function makeRng(seedStr) { return mulberry32(hashStr(String(seedStr))); }
  function ri(rng, a, b) { return a + Math.floor(rng() * (b - a + 1)); }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function shuffle(rng, arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function lcm(a, b) { return a / gcd(a, b) * b; }
  function divisors(n) { var r = []; for (var i = 1; i * i <= n; i++) { if (n % i === 0) { r.push(i); if (i * i !== n) r.push(n / i); } } return r.sort(function (a, b) { return a - b; }); }
  function primesOf(n) { var r = []; for (var p = 2; p * p <= n; p++) { while (n % p === 0) { r.push(p); n /= p; } } if (n > 1) r.push(n); return r; }

  // ---------- 유리수 ----------
  function F(n, d) { if (d === undefined) d = 1; if (d < 0) { n = -n; d = -d; } var g = gcd(n, d); return { n: n / g, d: d / g }; }
  function fAdd(a, b) { return F(a.n * b.d + b.n * a.d, a.d * b.d); }
  function fSub(a, b) { return F(a.n * b.d - b.n * a.d, a.d * b.d); }
  function fMul(a, b) { return F(a.n * b.n, a.d * b.d); }
  function fDiv(a, b) { return F(a.n * b.d, a.d * b.n); }
  function fVal(a) { return a.n / a.d; }
  function fStr(a) { return a.d === 1 ? String(a.n) : a.n + '/' + a.d; }
  function fToDec(a) {
    var d = a.d, k = 0;
    while (d % 2 === 0) { d /= 2; k++; }
    while (d % 5 === 0) { d /= 5; k++; }
    // now d must be 1 for terminating; k overcounted for 2&5 mix — compute exact
    d = a.d; var c2 = 0, c5 = 0;
    while (d % 2 === 0) { d /= 2; c2++; }
    while (d % 5 === 0) { d /= 5; c5++; }
    if (d !== 1) return null;
    var p = Math.max(c2, c5);
    var N = a.n * Math.pow(10, p) / a.d;
    if (!Number.isInteger(N)) return null;
    var neg = N < 0; N = Math.abs(N);
    var s = String(N);
    if (p > 0) {
      while (s.length <= p) s = '0' + s;
      var ip = s.slice(0, s.length - p), fp = s.slice(s.length - p).replace(/0+$/, '');
      s = fp ? ip + '.' + fp : ip;
    }
    return (neg ? '-' : '') + s;
  }
  function parseDec(s) {
    var neg = s[0] === '-'; if (neg) s = s.slice(1);
    var p = s.split('.'), ip = p[0] || '0', fp = p[1] || '';
    var d = Math.pow(10, fp.length), n = parseInt(ip + fp, 10) || 0;
    return F(neg ? -n : n, d);
  }
  function parseNum(raw) {
    if (raw === null || raw === undefined) return null;
    var s = String(raw).trim().replace(/\s+/g, ' ').replace(/[，]/g, ',').replace(/과/g, ' ').replace(/＋/g, '+');
    if (!s) return null;
    s = s.replace(/\s+/g, ' ').trim();
    var m = s.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
    if (m) { if (+m[3] === 0) return null; return fAdd(F(+m[1]), F(+m[2], +m[3])); }
    m = s.match(/^(\d+)\s*\/\s*(\d+)$/);
    if (m) { if (+m[2] === 0) return null; return F(+m[1], +m[2]); }
    m = s.match(/^(\d+)\s*\/\s*(\d+)\s*\/\s*(\d+)$/);
    if (m) return null;
    if (/^\d+(?:\.\d+)?$/.test(s)) return parseDec(s);
    if (/^\.\d+$/.test(s)) return parseDec('0' + s);
    return null;
  }
  function sameVal(a, b) { return a && b && a.n === b.n && a.d === b.d; }

  // ---------- HTML 조각 ----------
  var BL = '<span class="blank"></span>';
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function fr(n, d) { return '<span class="fr"><span class="fn">' + n + '</span><span class="fd">' + d + '</span></span>'; }
  function mix(w, n, d) { return '<span class="mx"><span class="mi">' + w + '</span>' + fr(n, d) + '</span>'; }

  // 식 문자열 → HTML. 숫자/분수("3/4")/대분수("2_3/4")/소수, 연산자 × ÷ + -, 괄호, □(빈칸)
  var TOKRE = /\d+_\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?|[×÷+\-(){}□=⋯<>:]|,/g;
  function renderExpr(expr) {
    var out = '', m, last = 0, s = String(expr);
    TOKRE.lastIndex = 0;
    while ((m = TOKRE.exec(s))) {
      if (m.index > last) out += esc(s.slice(last, m.index));
      last = m.index + m[0].length;
      var t = m[0];
      if (t === '□') out += BL;
      else if (/^\d+_\d+\/\d+$/.test(t)) { var p = t.split('_'); var q = p[1].split('/'); out += mix(p[0], q[0], q[1]); }
      else if (/^\d+\/\d+$/.test(t)) { var q2 = t.split('/'); out += fr(q2[0], q2[1]); }
      else if (t === '-') out += '<span class="op">−</span>';
      else if (t === '*') out += '<span class="op">×</span>';
      else if (t === '+') out += '<span class="op">+</span>';
      else if (t === '×') out += '<span class="op">×</span>';
      else if (t === '÷') out += '<span class="op">÷</span>';
      else if (t === '=') out += '<span class="op">=</span>';
      else if (t === '(') out += '<span class="pr">(</span>';
      else if (t === ')') out += '<span class="pr">)</span>';
      else if (t === '{') out += '<span class="pr">{</span>';
      else if (t === '}') out += '<span class="pr">}</span>';
      else if (t === '<' || t === '>') out += '<span class="op">' + t + '</span>';
      else out += esc(t);
    }
    if (last < s.length) out += esc(s.slice(last));
    return out;
  }
  function E(s) { if (typeof s === 'string' && s.indexOf('<span') === 0) return '<span class="eq">' + s + '</span>'; return '<span class="eq">' + renderExpr(s) + '</span>'; }

  // ---------- 식 평가 (유리수, 정수 중간결과 검사) ----------
  function tokenizeNumExpr(s) {
    var re = /\d+_\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?|[+\-×÷()]/g, m, out = [], last = 0;
    s = String(s).replace(/\{/g, '(').replace(/\}/g, ')').replace(/\*/g, '×');
    while ((m = re.exec(s))) {
      if (m.index > last && s.slice(last, m.index).trim()) return null;
      last = m.index + m[0].length;
      out.push(m[0]);
    }
    if (last < s.length && s.slice(last).trim()) return null;
    return out;
  }
  function numAtomVal(t) {
    if (/^\d+_\d+\/\d+$/.test(t)) { var p = t.split('_'), q = p[1].split('/'); return fAdd(F(+p[0]), F(+q[0], +q[1])); }
    if (/^\d+\/\d+$/.test(t)) { var r = t.split('/'); return F(+r[0], +r[1]); }
    if (/^\d+(\.\d+)?$/.test(t)) return parseDec(t);
    return null;
  }
  // strict: 모든 연산 결과가 0 이상 정수여야 함(초등 혼합계산). 반환: 정수 또는 null
  function evalIntExpr(s, strict) {
    var tk = tokenizeNumExpr(s); if (!tk) return null;
    var i = 0, bad = false;
    function peek() { return tk[i]; }
    function expr() {
      var v = term();
      while (peek() === '+' || peek() === '-') { var op = tk[i++]; var r = term(); if (v === null || r === null) return null; v = op === '+' ? fAdd(v, r) : fSub(v, r); if (strict && (v.d !== 1 || v.n < 0)) { bad = true; return null; } }
      return v;
    }
    function term() {
      var v = factor();
      while (peek() === '×' || peek() === '÷') { var op = tk[i++]; var r = factor(); if (v === null || r === null) return null; if (op === '×') v = fMul(v, r); else { if (r.n === 0) { bad = true; return null; } v = fDiv(v, r); } if (strict && (v.d !== 1 || v.n < 0)) { bad = true; return null; } }
      return v;
    }
    function factor() {
      var t = tk[i++];
      if (t === '(') { var v = expr(); if (tk[i++] !== ')') return null; return v; }
      if (t === '-') { var u = factor(); return u === null ? null : F(-u.n, u.d); }
      if (t === undefined) return null;
      return numAtomVal(t);
    }
    var v = expr(); if (bad || v === null || i !== tk.length || v.d !== 1) return null; return v.n;
  }
  // 단순 eval (음수/분수 허용) — 반환 유리수 또는 null
  function evalFracExpr(s) {
    var tk = tokenizeNumExpr(s); if (!tk) return null;
    var i = 0;
    function peek() { return tk[i]; }
    function expr() { var v = term(); while (peek() === '+' || peek() === '-') { var op = tk[i++]; var r = term(); if (!v || !r) return null; v = op === '+' ? fAdd(v, r) : fSub(v, r); } return v; }
    function term() { var v = factor(); while (peek() === '×' || peek() === '÷') { var op = tk[i++]; var r = factor(); if (!v || !r) return null; if (op === '×') v = fMul(v, r); else { if (r.n === 0) return null; v = fDiv(v, r); } } return v; }
    function factor() { var t = tk[i++]; if (t === '(') { var v = expr(); if (tk[i++] !== ')') return null; return v; } if (t === '-') { var u = factor(); return u ? F(-u.n, u.d) : null; } if (t === undefined) return null; return numAtomVal(t); }
    var v = expr(); if (!v || i !== tk.length) return null; return v;
  }

  // ---------- 답안 객체 ----------
  // k:'num'   v: 유리수 문자열('17','3/7','11/2' 또는 소수), f: {n,d}
  // k:'rem'   q:{n,d}, r:{n,d}
  // k:'sym'   v:'<'|'>'|'='
  // k:'list'  items:[{n,d}..]  (순서 무관)
  // k:'ratio' items:[{n,d}..]  (순서 중요)
  // k:'time'  h, m
  // k:'custom' check(str)->bool, hint
  function A_num(f, html, hint) { return { k: 'num', f: F(f.n, f.d), html: html, hint: hint }; }
  function A_rem(q, r, html) { return { k: 'rem', q: F(q.n, q.d), r: F(r.n, r.d), html: html }; }
  function A_sym(v) { return { k: 'sym', v: v, html: v }; }
  function A_list(items, html, ordered) { return { k: 'list', items: items.map(function (x) { return F(x.n, x.d); }), ordered: !!ordered, html: html }; }
  function A_ratio(items, html) { return { k: 'ratio', items: items.map(function (x) { return F(x.n, x.d); }), html: html }; }
  function A_time(h, m) { return { k: 'time', h: h, m: m, html: h + '시 ' + (m ? ' ' + m + '분' : '') }; }

  function dispFrac(f) { // 대분수/정수/진분수 자동
    if (f.d === 1) return String(f.n);
    if (Math.abs(f.n) < f.d) return (f.n < 0 ? '-' : '') + fr(Math.abs(f.n), f.d);
    var w = Math.floor(Math.abs(f.n) / f.d), r = Math.abs(f.n) % f.d;
    return (f.n < 0 ? '-' : '') + mix(w, r, f.d);
  }
  function dispImproper(f) { return f.d === 1 ? String(f.n) : (f.n < 0 ? '-' : '') + fr(Math.abs(f.n), f.d); }
  function dispDec(f) { var s = fToDec(f); return s === null ? dispFrac(f) : s; }
  function P(html, ans, sol) { return { html: html, ans: ans, sol: sol || '' }; }
  function numP(html, f, disp, sol) { var d = disp === 'dec' ? dispDec(f) : disp === 'improper' ? dispImproper(f) : dispFrac(f); return P(html, A_num(f, d), sol); }
  function conj(k) { return k; }

  // 시험용/앱용: 빈칸에 정답 넣기
  function withAnswer(html, ansHtml) {
    return html.replace(/<span class="blank[^>]*><\/span>/, '<span class="ans">' + ansHtml + '</span>');
  }

  // ---------- 세로셈 / 나눗셈틀 / 시계 ----------
  function padLeft(s, n) { while (s.length < n) s = ' ' + s; return s; }
  function padRight(s, n) { while (s.length < n) s = s + ' '; return s; }
  function vChars(s) {
    var o = '';
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (c === ' ') o += '<span class="vc"></span>';
      else if (c === '.') o += '<span class="vc dot">.</span>';
      else o += '<span class="vc">' + c + '</span>';
    }
    return o;
  }
  function vArith(a, b, op, resultLen) {
    a = String(a); b = String(b);
    var ap = a.split('.'), bp = b.split('.');
    var d = Math.max((ap[1] || '').length, (bp[1] || '').length);
    if (d > 0) { a = padRight(ap[0] + '.' + (ap[1] || ''), ap[0].length + 1 + d); b = padRight(bp[0] + '.' + (bp[1] || ''), bp[0].length + 1 + d); }
    var w = Math.max(a.length, b.length) + 1;
    var arow = '<div class="vr">' + vChars(padLeft(a, w)) + '</div>';
    var brow = '<div class="vr"><span class="vc op">' + op + '</span>' + vChars(padLeft(b, w - 1)) + '</div>';
    var rl = resultLen || w;
    var res = '<div class="vr res"><span class="vc op"></span><span class="blank vblank" style="min-width:calc(' + rl + ' * 1.28em)"></span></div>';
    return '<span class="vert">' + arow + brow + '<div class="vline"></div>' + res + '</span>';
  }
  /* 세로 나눗셈: 글자 ')' 대신 SVG 한 붓으로 윗선 + 곡선을 이어 그린다.
     자리(나누는 수·나뉘는 수·몫)는 모두 1.16em 칸으로 고정해 흔들리지 않게 정렬. */
  var LD_CW = 1.02;    // 한 자리 칸 너비(em) — CSS .ldiv .vc 와 같아야 함
  var LD_CURVE = 0.40; // 나눗셈 기호 곡선이 차지하는 너비(em) — CSS .ldiv .lvd 의 padding-left 와 같아야 함
  var LD_OVER = 0.06;  // 윗선이 오른쪽으로 조금 더 나가는 길이(em)
  var LD_H = 1.15;     // 아래 줄 높이(em)
  var LD_SW = 0.1;     // 선 굵기(칸 단위, 폰트 크기에 따라 같이 커짐)
  function longDiv(dividend, divisor) {
    var dv = String(dividend), ds = String(divisor);
    var nV = dv.length, nD = ds.length;
    var W = LD_CURVE + nV * LD_CW + LD_OVER;
    // 한 붓: 오른쪽 끝 → 왼쪽 윗선 → 아래로 휘는 곡선(교과서 나눗셈 기호)
    var d = 'M' + (W - 0.02).toFixed(3) + ' 0.06 H0.05 C0.33 0.32 0.42 0.76 0.10 1.09';
    var dds = '', cells = '';
    for (var i = 0; i < nD; i++) dds += '<span class="vc">' + ds[i] + '</span>';
    for (var j = 0; j < nV; j++) cells += '<span class="vc">' + dv[j] + '</span>';
    var qw = LD_CW; // 몫 자리: 오른쪽(일의 자리)에 맞춰 두고, 두 자리 답이면 왼쪽으로 늘어남
    return '<span class="ldiv">' +
      '<span class="lq"><span class="blank" style="min-width:' + qw.toFixed(2) + 'em"></span></span>' +
      '<span class="lbot"><span class="ld">' + dds + '</span>' +
      '<span class="lbrk">' +
      '<svg class="lbrsvg" style="width:' + W.toFixed(3) + 'em;height:' + LD_H.toFixed(2) + 'em" viewBox="0 0 ' + W.toFixed(3) + ' ' + LD_H.toFixed(2) + '" aria-hidden="true">' +
      '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + LD_SW + '" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '<span class="lvd">' + cells + '</span></span></span></span>';
  }
  function clockSvg(h, m) {
    var cx = 60, cy = 60, r = 54;
    var s = '<svg class="clock" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">';
    s += '<circle cx="60" cy="60" r="54" fill="#fff" stroke="#2B4067" stroke-width="3"/>';
    for (var i = 1; i <= 12; i++) {
      var a = i * Math.PI / 6, r1 = 46, r2 = 50;
      s += '<line x1="' + (cx + r1 * Math.sin(a)).toFixed(1) + '" y1="' + (cy - r1 * Math.cos(a)).toFixed(1) + '" x2="' + (cx + r2 * Math.sin(a)).toFixed(1) + '" y2="' + (cy - r2 * Math.cos(a)).toFixed(1) + '" stroke="#2B4067" stroke-width="2"/>';
      s += '<text x="' + (cx + 38 * Math.sin(a)).toFixed(1) + '" y="' + (cy - 38 * Math.cos(a) + 4).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#2B4067">' + i + '</text>';
    }
    var ha = ((h % 12) + m / 60) * Math.PI / 6, ma = m * Math.PI / 30;
    s += '<line x1="60" y1="60" x2="' + (60 + 26 * Math.sin(ha)).toFixed(1) + '" y2="' + (60 - 26 * Math.cos(ha)).toFixed(1) + '" stroke="#1C2D4B" stroke-width="5" stroke-linecap="round"/>';
    s += '<line x1="60" y1="60" x2="' + (60 + 40 * Math.sin(ma)).toFixed(1) + '" y2="' + (60 - 40 * Math.cos(ma)).toFixed(1) + '" stroke="#D9564F" stroke-width="3" stroke-linecap="round"/>';
    s += '<circle cx="60" cy="60" r="4" fill="#1C2D4B"/></svg>';
    return s;
  }
  function diagSplit(top, l, r) {
    function c(x) { return '<span class="dcell">' + x + '</span>'; }
    return '<span class="diag"><span class="dtop">' + top + '</span><span class="drow">' + c(l) + c(r) + '</span></span>';
  }
  function diagCombine(l, r, bottom) {
    function c(x) { return '<span class="dcell">' + x + '</span>'; }
    return '<span class="diag comb"><span class="drow">' + c(l) + c(r) + '</span><span class="dtop">' + bottom + '</span></span>';
  }
  function relArrow(given, derived) {
    return '<span class="rel"><span class="given">' + renderExpr(given) + '</span><span class="arr">➜</span><span class="derived">' + renderExpr(derived) + '</span></span>';
  }

  var GENS = {};
  // 각 생성기는 function(rng) → 문제 객체 {html, ans, sol} 반환 (html 안에 .blank 정확히 1개)

  function retry(rng, fn, n) { n = n || 400; for (var i = 0; i < n; i++) { var r = fn(); if (r !== null && r !== undefined) return r; } throw new Error('gen retry overflow'); }
  function Pn(html, n, sol) { return numP(html, F(n), 'mixed', sol); }
  function Pnum(html, n, sol) { return Pn(html, n, sol); }
  function digits(s) { return String(s).replace('.', '').length; }
  function vertAns(a, b, op, res, sol) { return numP(vArith(a, b, op, String(res).length), F(res), 'mixed', sol); }
  function horizAns(a, b, op, res, sol) { return numP(E(a + ' ' + op + ' ' + b + ' = □'), F(res), 'mixed', sol); }

  // ================= 1학년 1학기 =================
  GENS[5] = function (rng) { // 두 수로 가르기(한 자리 수)
    var n = ri(rng, 2, 9), x = ri(rng, 1, n - 1), y = n - x;
    var html;
    if (rng() < 0.5) { html = diagSplit(n, BL, y); return Pn(html, x, n + ' = ' + x + ' + ' + y); }
    html = diagSplit(n, x, BL); return Pn(html, y, n + ' = ' + x + ' + ' + y);
  };
  GENS[4] = function (rng) { // 두 수를 모으기(한 자리 수)
    var x = ri(rng, 1, 8), y = ri(rng, 1, 9 - x), s = x + y;
    var w = ri(rng, 1, 3);
    if (w === 1) return Pn(diagCombine(BL, y, s), x, x + ' + ' + y + ' = ' + s);
    if (w === 2) return Pn(diagCombine(x, BL, s), y, x + ' + ' + y + ' = ' + s);
    return Pn(diagCombine(x, y, BL), s, x + ' + ' + y + ' = ' + s);
  };
  GENS[6] = function (rng) { // 몇 + 몇 (합이 9 이하)
    var a = ri(rng, 1, 8), b = ri(rng, 1, 9 - a);
    return Pn(E(a + ' + ' + b + ' = □'), a + b, a + ' + ' + b + ' = ' + (a + b));
  };
  GENS[7] = function (rng) { // 몇 - 몇 (차가 9 이하)
    var a = ri(rng, 2, 9), b = ri(rng, 0, a);
    return Pn(E(a + ' - ' + b + ' = □'), a - b, a + ' − ' + b + ' = ' + (a - b));
  };
  GENS[8] = function (rng) { // 덧셈 → 뺄셈 관계
    var a = ri(rng, 1, 8), b = ri(rng, 1, 9 - a), c = a + b;
    if (rng() < 0.5) return Pn(E(relArrow(a + ' + ' + b + ' = ' + c, c + ' - ' + b + ' = □')), a, c + ' − ' + b + ' = ' + a);
    return Pn(E(relArrow(a + ' + ' + b + ' = ' + c, c + ' - ' + a + ' = □')), b, c + ' − ' + a + ' = ' + b);
  };
  GENS[9] = function (rng) { // 뺄셈 → 덧셈 관계
    var a = ri(rng, 2, 9), b = ri(rng, 1, a), c = a - b;
    return retry(rng, function () {
      if (rng() < 0.5) return Pn(E(relArrow(a + ' - ' + b + ' = ' + c, c + ' + ' + b + ' = □')), a, c + ' + ' + b + ' = ' + a);
      return Pn(E(relArrow(a + ' - ' + b + ' = ' + c, b + ' + ' + c + ' = □')), a, b + ' + ' + c + ' = ' + a);
    });
  };
  GENS[10] = function (rng) { // 한 자리 수 덧셈/뺄셈에서 □ 안의 수 찾기
    return retry(rng, function () {
      var kind = ri(rng, 1, 4), a, b, c;
      if (kind === 1) { a = ri(rng, 1, 8); b = ri(rng, 1, 9 - a); c = a + b; return Pn(E('□ + ' + b + ' = ' + c), a, c + ' − ' + b + ' = ' + a); }
      if (kind === 2) { a = ri(rng, 1, 8); b = ri(rng, 1, 9 - a); c = a + b; return Pn(E(a + ' + □ = ' + c), b, c + ' − ' + a + ' = ' + b); }
      if (kind === 3) { a = ri(rng, 2, 9); b = ri(rng, 1, a); c = a - b; return Pn(E('□ - ' + b + ' = ' + c), a, c + ' + ' + b + ' = ' + a); }
      a = ri(rng, 2, 9); b = ri(rng, 1, a); c = a - b; return Pn(E(a + ' - □ = ' + c), b, a + ' − ' + c + ' = ' + b);
    });
  };
  // --- 1학년 2학기 ---
  GENS[19] = function (rng) { // 몇십 + 몇 (받아올림 없음) A 세로셈
    var a = 10 * ri(rng, 1, 9), b = ri(rng, 1, 9), s = a + b;
    return vertAns(a, b, '+', s, a + ' + ' + b + ' = ' + s);
  };
  GENS[18] = function (rng) {
    var a = 10 * ri(rng, 1, 9), b = ri(rng, 1, 9), s = a + b;
    return horizAns(a, b, '+', s, a + ' + ' + b + ' = ' + s);
  };
  GENS[21] = function (rng) {
    var t = ri(rng, 1, 9), u = ri(rng, 1, 9), b = ri(rng, 1, 9 - u), a = 10 * t + u, s = a + b;
    return vertAns(a, b, '+', s, a + ' + ' + b + ' = ' + s);
  };
  GENS[20] = function (rng) {
    var t = ri(rng, 1, 9), u = ri(rng, 1, 9), b = ri(rng, 1, 9 - u), a = 10 * t + u, s = a + b;
    return horizAns(a, b, '+', s, a + ' + ' + b + ' = ' + s);
  };
  GENS[23] = function (rng) {
    var ta = ri(rng, 1, 8), tb = ri(rng, 1, 9 - ta), a = 10 * ta, b = 10 * tb, s = a + b;
    return vertAns(a, b, '+', s, a + ' + ' + b + ' = ' + s);
  };
  GENS[22] = function (rng) {
    var ta = ri(rng, 1, 8), tb = ri(rng, 1, 9 - ta), a = 10 * ta, b = 10 * tb, s = a + b;
    return horizAns(a, b, '+', s, a + ' + ' + b + ' = ' + s);
  };
  GENS[25] = function (rng) {
    var ta = ri(rng, 1, 8), tb = ri(rng, 1, 9 - ta), ua = ri(rng, 1, 9), ub = ri(rng, 0, 9 - ua);
    var a = 10 * ta + ua, b = 10 * tb + ub, s = a + b;
    return vertAns(a, b, '+', s, a + ' + ' + b + ' = ' + s);
  };
  GENS[24] = function (rng) {
    var ta = ri(rng, 1, 8), tb = ri(rng, 1, 9 - ta), ua = ri(rng, 1, 9), ub = ri(rng, 0, 9 - ua);
    var a = 10 * ta + ua, b = 10 * tb + ub, s = a + b;
    return horizAns(a, b, '+', s, a + ' + ' + b + ' = ' + s);
  };
  GENS[29] = function (rng) {
    var ta = ri(rng, 2, 9), tb = ri(rng, 1, ta - 1), a = 10 * ta, b = 10 * tb, s = a - b;
    return vertAns(a, b, '-', s, a + ' − ' + b + ' = ' + s);
  };
  GENS[28] = function (rng) {
    var ta = ri(rng, 2, 9), tb = ri(rng, 1, ta - 1), a = 10 * ta, b = 10 * tb, s = a - b;
    return horizAns(a, b, '-', s, a + ' − ' + b + ' = ' + s);
  };
  GENS[27] = function (rng) {
    var t = ri(rng, 1, 9), u = ri(rng, 1, 9), b = ri(rng, 1, u), a = 10 * t + u, s = a - b;
    return vertAns(a, b, '-', s, a + ' − ' + b + ' = ' + s);
  };
  GENS[26] = function (rng) {
    var t = ri(rng, 1, 9), u = ri(rng, 1, 9), b = ri(rng, 1, u), a = 10 * t + u, s = a - b;
    return horizAns(a, b, '-', s, a + ' − ' + b + ' = ' + s);
  };
  GENS[31] = function (rng) {
    var r = retry(rng, function () {
      var a = ri(rng, 21, 99), b = ri(rng, 11, a - 1);
      var at = Math.floor(a / 10), au = a % 10, bt = Math.floor(b / 10), bu = b % 10;
      if (au >= bu && at > bt) return [a, b];
      if (au >= bu && at === bt && au > bu) return [a, b];
      return null;
    });
    var a = r[0], b = r[1], s = a - b;
    return vertAns(a, b, '-', s, a + ' − ' + b + ' = ' + s);
  };
  GENS[30] = function (rng) {
    var r = retry(rng, function () {
      var a = ri(rng, 21, 99), b = ri(rng, 11, a - 1);
      var at = Math.floor(a / 10), au = a % 10, bt = Math.floor(b / 10), bu = b % 10;
      if (au >= bu && (at > bt || (at === bt && au > bu))) return [a, b];
      return null;
    });
    var a = r[0], b = r[1], s = a - b;
    return horizAns(a, b, '-', s, a + ' − ' + b + ' = ' + s);
  };
  GENS[32] = function (rng) { // 두 자리 수 덧셈과 뺄셈의 관계
    var a = ri(rng, 11, 49), b = ri(rng, 11, 99 - a), c = a + b;
    if (rng() < 0.5) return Pn(E(relArrow(a + ' + ' + b + ' = ' + c, c + ' - ' + b + ' = □')), a, c + ' − ' + b + ' = ' + a);
    return Pn(E(relArrow(a + ' + ' + b + ' = ' + c, c + ' - ' + a + ' = □')), b, c + ' − ' + a + ' = ' + b);
  };
  GENS[33] = function (rng) { // 두 자리 수 뺄셈과 덧셈의 관계
    var r = retry(rng, function () { var a = ri(rng, 21, 99), b = ri(rng, 11, a - 10); if (a - b >= 10) return [a, b]; return null; });
    var a = r[0], b = r[1], c = a - b;
    if (rng() < 0.5) return Pn(E(relArrow(a + ' - ' + b + ' = ' + c, c + ' + ' + b + ' = □')), a, c + ' + ' + b + ' = ' + a);
    return Pn(E(relArrow(a + ' - ' + b + ' = ' + c, b + ' + ' + c + ' = □')), a, b + ' + ' + c + ' = ' + a);
  };
  GENS[15] = function (rng) { // 몇 + 몇 + 몇 (합이 9 이하)
    var a = ri(rng, 1, 5), b = ri(rng, 1, 8 - a), c = ri(rng, 1, 9 - a - b);
    return Pn(E(a + ' + ' + b + ' + ' + c + ' = □'), a + b + c, a + ' + ' + b + ' + ' + c + ' = ' + (a + b + c));
  };
  GENS[16] = function (rng) { // 몇 - 몇 - 몇 (차가 9 이하)
    var a = ri(rng, 4, 9), b = ri(rng, 1, a - 2), c = ri(rng, 1, a - b);
    return Pn(E(a + ' - ' + b + ' - ' + c + ' = □'), a - b - c, a + ' − ' + b + ' − ' + c + ' = ' + (a - b - c));
  };
  GENS[17] = function (rng) { // 몇 + 몇 - 몇 / 몇 - 몇 + 몇 (한 자리 수)
    var x = ri(rng, 2, 8), y, z, expr, ans;
    if (rng() < 0.5) {
      y = ri(rng, 1, 9 - x); if (x + y < 1) y = 1; z = ri(rng, 1, x + y); expr = x + ' + ' + y + ' - ' + z; ans = x + y - z;
    } else {
      y = ri(rng, 1, x - 1); z = ri(rng, 1, 9 - (x - y)); expr = x + ' - ' + y + ' + ' + z; ans = x - y + z;
    }
    return Pn(E(expr + ' = □'), ans, expr.replace(/-/g, '−') + ' = ' + ans);
  };
  GENS[11] = function (rng) { // 10을 두 수로 가르기
    var x = ri(rng, 1, 9), y = 10 - x;
    if (rng() < 0.5) return Pn(diagSplit(10, BL, y), x, '10 = ' + x + ' + ' + y);
    return Pn(diagSplit(10, x, BL), y, '10 = ' + x + ' + ' + y);
  };
  GENS[12] = function (rng) { // 10이 되도록 두 수를 모으기
    var x = ri(rng, 1, 9), y = 10 - x;
    if (rng() < 0.5) return Pn(diagCombine(BL, x, 10), y, x + ' + ' + y + ' = 10');
    return Pn(diagCombine(x, BL, 10), y, x + ' + ' + y + ' = 10');
  };
  GENS[13] = function (rng) { // 10이 되는 더하기
    var x = ri(rng, 1, 9), y = 10 - x;
    if (x === 10) return null;
    if (rng() < 0.5) return Pn(E(x + ' + □ = 10'), y, x + ' + ' + y + ' = 10');
    return Pn(E('□ + ' + x + ' = 10'), y, y + ' + ' + x + ' = 10');
  };
  GENS[14] = function (rng) { // 10에서 빼기
    var x = ri(rng, 1, 9), y = 10 - x;
    if (rng() < 0.5) return Pn(E('10 - ' + x + ' = □'), y, '10 − ' + x + ' = ' + y);
    return Pn(E('10 - □ = ' + y), x, '10 − ' + x + ' = ' + y);
  };
  GENS[34] = function (rng) { // 두 수의 합이 10이 되는 세 수의 덧셈 A
    var a = ri(rng, 1, 9), b = 10 - a, c = ri(rng, 1, 9);
    var arr = shuffle(rng, [a, b, c]), s = a + b + c;
    return Pn(E(arr[0] + ' + ' + arr[1] + ' + ' + arr[2] + ' = □'), s, a + ' + ' + b + ' = 10, 10 + ' + c + ' = ' + s);
  };
  GENS[35] = function (rng) { // 합이 10이 되는 두 수를 O로 묶고 합 구하기
    var a = ri(rng, 1, 9), b = 10 - a, c = ri(rng, 1, 9);
    var arr = shuffle(rng, [a, b, c]), s = a + b + c;
    return Pn(E(arr[0] + ' + ' + arr[1] + ' + ' + arr[2] + ' = □'), s, a + ' + ' + b + ' = 10, 10 + ' + c + ' = ' + s);
  };
  GENS[277] = function (rng) { // 시계에서 몇 시
    var h = ri(rng, 1, 12);
    var html = '<span class="clock-wrap">' + clockSvg(h, 0) + '<span class="clabel">' + BL + '시</span></span>';
    return P(html, A_num(F(h), String(h)), '짧은바늘이 가리키는 수는 ' + h + ', 긴바늘은 12 → ' + h + '시');
  };
  GENS[278] = function (rng) { // 시계에서 몇 시 30분
    var h = ri(rng, 1, 12);
    var html = '<span class="clock-wrap">' + clockSvg(h, 30) + '<span class="clabel">' + BL + '<small>몇 시 몇 분</small></span></span>';
    return P(html, A_time(h, 30), '짧은바늘은 ' + h + ' 다음 ' + (h % 12 + 1) + ' 사이, 긴바늘은 6 → ' + h + '시 30분');
  };
  GENS[37] = function (rng) { // 몇 + 몇 (받아올림 있음) A
    var a = ri(rng, 2, 9), b = ri(rng, 10 - a, 9), s = a + b;
    return vertAns(a, b, '+', s, a + ' + ' + b + ' = ' + s);
  };
  GENS[36] = function (rng) {
    var a = ri(rng, 2, 9), b = ri(rng, 10 - a, 9), s = a + b;
    return horizAns(a, b, '+', s, a + ' + ' + b + ' = ' + s);
  };
  GENS[43] = function (rng) { // 몇 + 몇 + 몇 (받아올림 있음)
    var a = ri(rng, 2, 9), b = ri(rng, 10 - a, 9), c = ri(rng, 1, 9), s = a + b + c;
    return Pn(E(a + ' + ' + b + ' + ' + c + ' = □'), s, a + ' + ' + b + ' = ' + (a + b) + ', ' + (a + b) + ' + ' + c + ' = ' + s);
  };
  GENS[39] = function (rng) { // 십몇 - 몇 (받아내림 있음) A
    var a = ri(rng, 11, 18), b = ri(rng, (a % 10) + 1, 9), s = a - b;
    return vertAns(a, b, '-', s, a + ' − ' + b + ' = ' + s);
  };
  GENS[38] = function (rng) {
    var a = ri(rng, 11, 18), b = ri(rng, (a % 10) + 1, 9), s = a - b;
    return horizAns(a, b, '-', s, a + ' − ' + b + ' = ' + s);
  };
  GENS[44] = function (rng) { // 십몇 - 몇 - 몇
    return retry(rng, function () {
      var a = ri(rng, 12, 18), b = ri(rng, 1, 9), c = ri(rng, 1, 9);
      if (a - b < 0 || a - b - c < 0 || a - b - c > 9) return null;
      var borrow = (b > a % 10) || (c > (a - b) % 10);
      if (!borrow) return null;
      return Pn(E(a + ' - ' + b + ' - ' + c + ' = □'), a - b - c, a + ' − ' + b + ' = ' + (a - b) + ', ' + (a - b) + ' − ' + c + ' = ' + (a - b - c));
    });
  };
  GENS[42] = function (rng) { // 몇 + 몇 / 십몇 - 몇 A (세로셈)
    var r = rng();
    if (r < 0.5) { var a = ri(rng, 2, 9), b = ri(rng, 10 - a, 9), s = a + b; return vertAns(a, b, '+', s, a + ' + ' + b + ' = ' + s); }
    var x = ri(rng, 11, 18), y = ri(rng, (x % 10) + 1, 9), d = x - y;
    return vertAns(x, y, '-', d, x + ' − ' + y + ' = ' + d);
  };
  GENS[41] = function (rng) { // 몇 + 몇 / 십몇 - 몇 B (가로셈)
    var r = rng();
    if (r < 0.5) { var a = ri(rng, 2, 9), b = ri(rng, 10 - a, 9), s = a + b; return horizAns(a, b, '+', s, a + ' + ' + b + ' = ' + s); }
    var x = ri(rng, 11, 18), y = ri(rng, (x % 10) + 1, 9), d = x - y;
    return horizAns(x, y, '-', d, x + ' − ' + y + ' = ' + d);
  };

  // ================= 2학년 =================
  GENS[45] = function (rng) { // 몇십 몇 + 몇 (받아올림 있음) A
    var t = ri(rng, 1, 9), u = ri(rng, 1, 9), b = ri(rng, 10 - u, 9), a = 10 * t + u, s = a + b;
    return vertAns(a, b, '+', s, a + ' + ' + b + ' = ' + s);
  };
  GENS[46] = function (rng) {
    var t = ri(rng, 1, 9), u = ri(rng, 1, 9), b = ri(rng, 10 - u, 9), a = 10 * t + u, s = a + b;
    return horizAns(a, b, '+', s, a + ' + ' + b + ' = ' + s);
  };
  function g55(rng) {
    return retry(rng, function () {
      var t1 = ri(rng, 1, 8), t2 = ri(rng, 1, 8), u1 = ri(rng, 1, 9), u2 = ri(rng, 1, 9);
      var c1 = (u1 + u2 >= 10) ? 1 : 0, c2 = (t1 + t2 + c1 >= 10) ? 1 : 0;
      if (c1 + c2 !== 1) return null;
      return [10 * t1 + u1, 10 * t2 + u2];
    });
  }
  GENS[55] = function (rng) { var r = g55(rng), a = r[0], b = r[1], s = a + b; return vertAns(a, b, '+', s, a + ' + ' + b + ' = ' + s); };
  GENS[56] = function (rng) { var r = g55(rng), a = r[0], b = r[1], s = a + b; return horizAns(a, b, '+', s, a + ' + ' + b + ' = ' + s); };
  GENS[57] = function (rng) {
    var r = retry(rng, function () {
      var t1 = ri(rng, 2, 8), t2 = ri(rng, 2, 8), u1 = ri(rng, 2, 9), u2 = ri(rng, 2, 9);
      if (u1 + u2 < 10 || t1 + t2 + 1 < 10) return null; return [10 * t1 + u1, 10 * t2 + u2];
    }), a = r[0], b = r[1], s = a + b;
    return vertAns(a, b, '+', s, a + ' + ' + b + ' = ' + s + ' (일의 자리와 십의 자리에서 두 번 받아올림)');
  };
  GENS[58] = function (rng) {
    var r = retry(rng, function () {
      var t1 = ri(rng, 2, 8), t2 = ri(rng, 2, 8), u1 = ri(rng, 2, 9), u2 = ri(rng, 2, 9);
      if (u1 + u2 < 10 || t1 + t2 + 1 < 10) return null; return [10 * t1 + u1, 10 * t2 + u2];
    }), a = r[0], b = r[1], s = a + b;
    return horizAns(a, b, '+', s, a + ' + ' + b + ' = ' + s + ' (두 번 받아올림)');
  };
  GENS[47] = function (rng) { // 몇십 몇 - 몇 (받아내림 있음) A
    var r = retry(rng, function () { var t = ri(rng, 1, 9), u = ri(rng, 0, 8), b = ri(rng, u + 1, 9); return [10 * t + u, b]; });
    var a = r[0], b = r[1], s = a - b;
    return vertAns(a, b, '-', s, a + ' − ' + b + ' = ' + s + ' (일의 자리에서 받아내림)');
  };
  GENS[48] = function (rng) {
    var r = retry(rng, function () { var t = ri(rng, 1, 9), u = ri(rng, 0, 8), b = ri(rng, u + 1, 9); return [10 * t + u, b]; });
    var a = r[0], b = r[1], s = a - b;
    return horizAns(a, b, '-', s, a + ' − ' + b + ' = ' + s + ' (일의 자리에서 받아내림)');
  };
  function g59(rng) {
    return retry(rng, function () {
      var a = ri(rng, 21, 99), b = ri(rng, 11, a - 1);
      var ua = a % 10, ub = b % 10;
      if (ua >= ub) return null;
      if (a - b <= 0) return null;
      return [a, b];
    });
  }
  GENS[59] = function (rng) { var r = g59(rng), a = r[0], b = r[1], s = a - b; return vertAns(a, b, '-', s, a + ' − ' + b + ' = ' + s + ' (일의 자리에서 받아내림)'); };
  GENS[60] = function (rng) { var r = g59(rng), a = r[0], b = r[1], s = a - b; return horizAns(a, b, '-', s, a + ' − ' + b + ' = ' + s + ' (일의 자리에서 받아내림)'); };
  function g49(rng) {
    return retry(rng, function () {
      var a = ri(rng, 11, 98), u = a % 10;
      if (rng() < 0.5) { var b = ri(rng, 10 - u, 9); return [a, b, '+']; }
      if (u === 0) return null;
      var c = ri(rng, 1, u); return [a, c, '-'];
    });
  }
  GENS[49] = function (rng) { var r = g49(rng), a = r[0], b = r[1], op = r[2], s = op === '+' ? a + b : a - b; return vertAns(a, b, op, s, a + ' ' + (op === '+' ? '+' : '−') + ' ' + b + ' = ' + s); };
  GENS[50] = function (rng) { var r = g49(rng), a = r[0], b = r[1], op = r[2], s = op === '+' ? a + b : a - b; return horizAns(a, b, op, s, a + ' ' + (op === '+' ? '+' : '−') + ' ' + b + ' = ' + s); };
  function g61(rng) {
    return retry(rng, function () {
      var a = ri(rng, 12, 89), b = ri(rng, 12, 89);
      if (rng() < 0.5) {
        var ua = a % 10, ub = b % 10, ta = Math.floor(a / 10), tb = Math.floor(b / 10);
        if (!(ua + ub >= 10 || ta + tb + 1 >= 10)) return null;
        return [a, b, '+'];
      } else {
        if (a <= b) return null; if (a % 10 >= b % 10) return null;
        return [a, b, '-'];
      }
    });
  }
  GENS[61] = function (rng) { var r = g61(rng), a = r[0], b = r[1], op = r[2], s = op === '+' ? a + b : a - b; return vertAns(a, b, op, s, a + ' ' + (op === '+' ? '+' : '−') + ' ' + b + ' = ' + s); };
  GENS[62] = function (rng) { var r = g61(rng), a = r[0], b = r[1], op = r[2], s = op === '+' ? a + b : a - b; return horizAns(a, b, op, s, a + ' ' + (op === '+' ? '+' : '−') + ' ' + b + ' = ' + s); };
  GENS[51] = function (rng) { // 몇십 몇 + 몇 + 몇 (받아올림 있음)
    return retry(rng, function () {
      var a = ri(rng, 12, 89), b = ri(rng, 1, 9), c = ri(rng, 1, 9);
      var c1 = (a % 10 + b >= 10), c2 = ((a + b) % 10 + c >= 10);
      if (!c1 && !c2) return null;
      var s = a + b + c;
      return Pn(E(a + ' + ' + b + ' + ' + c + ' = □'), s, a + ' + ' + b + ' = ' + (a + b) + ', ' + (a + b) + ' + ' + c + ' = ' + s);
    });
  };
  GENS[52] = function (rng) { // 몇십 몇 - 몇 - 몇 (받아내림 있음)
    return retry(rng, function () {
      var a = ri(rng, 31, 99), b = ri(rng, 1, 9), c = ri(rng, 1, 9);
      if (a - b < 10 || a - b - c < 0) return null;
      var borrow = (b > a % 10) || (c > (a - b) % 10);
      if (!borrow) return null;
      return Pn(E(a + ' - ' + b + ' - ' + c + ' = □'), a - b - c, a + ' − ' + b + ' = ' + (a - b) + ', ' + (a - b) + ' − ' + c + ' = ' + (a - b - c));
    });
  };
  function g53(rng) {
    return retry(rng, function () {
      var a = ri(rng, 21, 98), b = ri(rng, 1, 9), c = ri(rng, 1, 9);
      if (rng() < 0.5) { // a + b - c
        if (a + b > 120) return null;
        var carry = (a % 10 + b >= 10) || ((a + b) % 10 < c);
        if (a + b - c < 0 || !carry) return null;
        return [a, b, c, '+', '-'];
      }
      if (a - b < 0) return null;
      var borrow = (b > a % 10) || ((a - b) % 10 + c >= 10);
      if (!borrow) return null;
      return [a, b, c, '-', '+'];
    });
  }
  GENS[53] = function (rng) { var r = g53(rng), a = r[0], b = r[1], c = r[2], o1 = r[3], o2 = r[4]; var s = o1 === '+' ? a + b - c : a - b + c; return Pn(E(a + ' ' + o1 + ' ' + b + ' ' + o2 + ' ' + c + ' = □'), s, a + ' ' + o1.replace('-', '−') + ' ' + b + ' = ' + (o1 === '+' ? a + b : a - b) + ', 결과 ' + s); };
  GENS[54] = GENS[53];
  GENS[63] = function (rng) { // 몇십 몇 ± 몇십 몇 ± 몇십 몇
    return retry(rng, function () {
      var a = ri(rng, 21, 79), b = ri(rng, 12, 60), c = ri(rng, 12, 60);
      var o1 = rng() < 0.5 ? '+' : '-', o2 = rng() < 0.5 ? '+' : '-';
      var m1 = o1 === '+' ? a + b : a - b; if (m1 < 0) return null;
      var m2 = o2 === '+' ? m1 + c : m1 - c; if (m2 < 0) return null;
      return Pn(E(a + ' ' + o1 + ' ' + b + ' ' + o2 + ' ' + c + ' = □'), m2, a + ' ' + o1.replace('-', '−') + ' ' + b + ' = ' + m1 + ', ' + m1 + ' ' + o2.replace('-', '−') + ' ' + c + ' = ' + m2);
    });
  };
  // --- 2학년 2학기 곱셈구구 ---
  GENS[64] = function (rng) { var a = pick(rng, [2, 5, 3, 4]), b = ri(rng, 1, 9); return Pn(E(a + ' × ' + b + ' = □'), a * b, a + ' × ' + b + ' = ' + a * b); };
  GENS[65] = function (rng) { var a = pick(rng, [6, 7, 8, 9]), b = ri(rng, 1, 9); return Pn(E(a + ' × ' + b + ' = □'), a * b, a + ' × ' + b + ' = ' + a * b); };
  GENS[66] = function (rng) { var a = ri(rng, 0, 9), b = ri(rng, 1, 9); return Pn(E(a + ' × ' + b + ' = □'), a * b, a + ' × ' + b + ' = ' + a * b); };
  GENS[67] = function (rng) { var a = ri(rng, 2, 9), b = ri(rng, 2, 9); return Pn(E(a + ' × □ = ' + (a * b)), b, a + ' × ' + b + ' = ' + (a * b)); };
  GENS[68] = function (rng) { var a = ri(rng, 2, 9), b = ri(rng, 2, 9); return Pn(E('□ × ' + b + ' = ' + (a * b)), a, a + ' × ' + b + ' = ' + (a * b)); };
  GENS[69] = function (rng) { var a = ri(rng, 2, 9), b = ri(rng, 2, 9); if (rng() < 0.5) return Pn(E(a + ' × □ = ' + (a * b)), b, a + ' × ' + b + ' = ' + (a * b)); return Pn(E('□ × ' + b + ' = ' + (a * b)), a, a + ' × ' + b + ' = ' + (a * b)); };

  // ================= 3학년 1학기: 덧셈과 뺄셈 =================
  function addCarries(a, b) { var c = 0, carry = 0; while (a > 0 || b > 0) { var s = (a % 10) + (b % 10) + carry; carry = s >= 10 ? 1 : 0; c += carry; a = Math.floor(a / 10); b = Math.floor(b / 10); } return c; }
  function subBorrows(a, b) { var bo = 0, c = 0; while (a > 0 || b > 0) { var d = (a % 10) - (b % 10) - bo; if (d < 0) { bo = 1; c++; } else bo = 0; a = Math.floor(a / 10); b = Math.floor(b / 10); } return c; }
  function genAdd(rng, loA, hiA, loB, hiB, wantCarry) {
    return retry(rng, function () {
      var a = ri(rng, loA, hiA), b = ri(rng, loB, hiB);
      if (wantCarry !== undefined && addCarries(a, b) !== wantCarry) return null;
      return [a, b];
    });
  }
  function genSub(rng, loA, hiA, loB, hiB, wantBorrow) {
    return retry(rng, function () {
      var a = ri(rng, loA, hiA), b = ri(rng, loB, hiB);
      if (a <= b) return null;
      if (wantBorrow !== undefined && subBorrows(a, b) !== wantBorrow) return null;
      return [a, b];
    });
  }
  function AB(rng, idx, kind) {
    if (kind === 'add0') { var r = genAdd(rng, 100, 899, 100, 899, 0); var s = r[0] + r[1]; return vert ? null : null; }
    return null;
  }
  function vh(rng, op, r, vertical, solPrefix) {
    var a = r[0], b = r[1], s = (op === '+') ? a + b : a - b;
    var sol = a + ' ' + (op === '+' ? '+' : '−') + ' ' + b + ' = ' + s + (solPrefix ? ' ' + solPrefix : '');
    return vertical ? vertAns(a, b, op, s, sol) : horizAns(a, b, op, s, sol);
  }
  GENS[70] = function (rng) { // 몇백 / 몇백 몇십의 덧셈 (받아올림 없음) A
    var r = retry(rng, function () { var h1 = ri(rng, 1, 8), h2 = ri(rng, 1, 9 - h1), t1 = ri(rng, 0, 9), t2 = ri(rng, 0, 9 - t1); if (t1 + t2 === 0 && rng() < 0.5) t1 = ri(rng, 1, 9); return [100 * h1 + 10 * t1, 100 * h2 + 10 * t2]; });
    return vh(rng, '+', r, true);
  };
  GENS[71] = function (rng) { var r = retry(rng, function () { var h1 = ri(rng, 1, 8), h2 = ri(rng, 1, 9 - h1), t1 = ri(rng, 0, 9), t2 = ri(rng, 0, 9 - t1); return [100 * h1 + 10 * t1, 100 * h2 + 10 * t2]; }); return vh(rng, '+', r, false); };
  GENS[72] = function (rng) { var r = genAdd(rng, 111, 888, 111, 888, 0); return vh(rng, '+', r, true); };
  GENS[73] = function (rng) { var r = genAdd(rng, 111, 888, 111, 888, 0); return vh(rng, '+', r, false); };
  GENS[79] = function (rng) { var r = genAdd(rng, 111, 888, 111, 888, 1); return vh(rng, '+', r, true, '(받아올림 1번)'); };
  GENS[80] = function (rng) { var r = genAdd(rng, 111, 888, 111, 888, 1); return vh(rng, '+', r, false, '(받아올림 1번)'); };
  GENS[81] = function (rng) { var r = genAdd(rng, 111, 888, 111, 888, 2); return vh(rng, '+', r, true, '(받아올림 2번)'); };
  GENS[82] = function (rng) { var r = genAdd(rng, 111, 888, 111, 888, 2); return vh(rng, '+', r, false, '(받아올림 2번)'); };
  GENS[91] = function (rng) { var r = genAdd(rng, 111, 888, 111, 888, 3); return vh(rng, '+', r, true, '(받아올림 3번)'); };
  GENS[92] = function (rng) { var r = genAdd(rng, 111, 888, 111, 888, 3); return vh(rng, '+', r, false, '(받아올림 3번)'); };
  GENS[111] = function (rng) { var r = [ri(rng, 1000, 8999), ri(rng, 100, 899)]; return vh(rng, '+', r, true); };
  GENS[112] = function (rng) { var r = [ri(rng, 1000, 8999), ri(rng, 100, 899)]; return vh(rng, '+', r, false); };
  GENS[113] = function (rng) { var r = [ri(rng, 1000, 7999), ri(rng, 1000, 7999)]; return vh(rng, '+', r, true); };
  GENS[114] = function (rng) { var r = [ri(rng, 1000, 7999), ri(rng, 1000, 7999)]; return vh(rng, '+', r, false); };
  GENS[74] = function (rng) { // 몇백 / 몇백 몇십의 뺄셈 (받아내림 없음) A
    var r = retry(rng, function () { var h1 = ri(rng, 2, 9), h2 = ri(rng, 1, h1 - 1), t1 = ri(rng, 0, 9), t2 = ri(rng, 0, t1); return [100 * h1 + 10 * t1, 100 * h2 + 10 * t2]; });
    return vh(rng, '-', r, true);
  };
  GENS[75] = function (rng) { var r = retry(rng, function () { var h1 = ri(rng, 2, 9), h2 = ri(rng, 1, h1 - 1), t1 = ri(rng, 0, 9), t2 = ri(rng, 0, t1); return [100 * h1 + 10 * t1, 100 * h2 + 10 * t2]; }); return vh(rng, '-', r, false); };
  GENS[76] = function (rng) { var r = genSub(rng, 111, 999, 101, 888, 0); return vh(rng, '-', r, true); };
  GENS[77] = function (rng) { var r = genSub(rng, 111, 999, 101, 888, 0); return vh(rng, '-', r, false); };
  GENS[84] = function (rng) { var r = genSub(rng, 111, 999, 111, 888, 1); return vh(rng, '-', r, true, '(받아내림 1번)'); };
  GENS[85] = function (rng) { var r = genSub(rng, 111, 999, 111, 888, 1); return vh(rng, '-', r, false, '(받아내림 1번)'); };
  GENS[86] = function (rng) { var r = genSub(rng, 111, 999, 111, 888, 2); return vh(rng, '-', r, true, '(받아내림 2번)'); };
  GENS[87] = function (rng) { var r = genSub(rng, 111, 999, 111, 888, 2); return vh(rng, '-', r, false, '(받아내림 2번)'); };
  GENS[115] = function (rng) { var r = genSub(rng, 1200, 9999, 100, 899); return vh(rng, '-', r, true); };
  GENS[116] = function (rng) { var r = genSub(rng, 1200, 9999, 100, 899); return vh(rng, '-', r, false); };
  GENS[117] = function (rng) { var r = genSub(rng, 2000, 9999, 1000, 8999); return vh(rng, '-', r, true); };
  GENS[118] = function (rng) { var r = genSub(rng, 2000, 9999, 1000, 8999); return vh(rng, '-', r, false); };
  function mixedAB(rng, lo, hi, vertical) {
    var op = rng() < 0.5 ? '+' : '-';
    var r = op === '+' ? [ri(rng, lo, hi), ri(rng, lo, hi)] : genSub(rng, lo, hi, lo, hi);
    return vh(rng, op, r, vertical);
  }
  GENS[78] = function (rng) { return mixedAB(rng, 111, 888, true); };
  GENS[83] = function (rng) { return mixedAB(rng, 111, 888, false); };
  GENS[119] = function (rng) { return mixedAB(rng, 1111, 8888, true); };
  GENS[120] = function (rng) { return mixedAB(rng, 1111, 8888, false); };
  function threeNum(rng, lo, hi) {
    return retry(rng, function () {
      var a = ri(rng, lo, hi), b = ri(rng, lo, hi), c = ri(rng, lo, hi);
      var o1 = rng() < 0.5 ? '+' : '-', o2 = rng() < 0.5 ? '+' : '-';
      var m1 = o1 === '+' ? a + b : a - b; if (m1 < 0) return null;
      var m2 = o2 === '+' ? m1 + c : m1 - c; if (m2 < 0) return null;
      return Pn(E(a + ' ' + o1 + ' ' + b + ' ' + o2 + ' ' + c + ' = □'), m2, a + ' ' + o1.replace('-', '−') + ' ' + b + ' = ' + m1 + ', ' + m1 + ' ' + o2.replace('-', '−') + ' ' + c + ' = ' + m2);
    });
  }
  GENS[90] = function (rng) { return threeNum(rng, 111, 888); };
  GENS[121] = function (rng) { return threeNum(rng, 1111, 8888); };

  // ================= 3학년: 나눗셈 / 곱셈 =================
  GENS[93] = function (rng) { // 나눗셈의 기초
    var d = ri(rng, 2, 9), q = ri(rng, 2, 9), a = d * q;
    if (rng() < 0.5) return Pn(E(a + ' ÷ ' + d + ' = □'), q, a + '에서 ' + d + '씩 ' + q + '번 빼면 0 → ' + a + ' ÷ ' + d + ' = ' + q);
    return Pn(E(a + ' ÷ □ = ' + q), d, a + ' ÷ ' + d + ' = ' + q);
  };
  GENS[94] = function (rng) { // 곱셈과 나눗셈의 관계
    var a = ri(rng, 2, 9), b = ri(rng, 2, 9), c = a * b;
    if (rng() < 0.5) return Pn(E(relArrow(a + ' × ' + b + ' = ' + c, c + ' ÷ ' + a + ' = □')), b, c + ' ÷ ' + a + ' = ' + b);
    return Pn(E(relArrow(a + ' × ' + b + ' = ' + c, c + ' ÷ ' + b + ' = □')), a, c + ' ÷ ' + b + ' = ' + a);
  };
  GENS[95] = function (rng) { // 나눗셈과 곱셈의 관계
    var b = ri(rng, 2, 9), c = ri(rng, 2, 9), a = b * c;
    if (rng() < 0.5) return Pn(E(relArrow(a + ' ÷ ' + b + ' = ' + c, b + ' × □ = ' + a)), c, b + ' × ' + c + ' = ' + a);
    return Pn(E(relArrow(a + ' ÷ ' + b + ' = ' + c, c + ' × □ = ' + a)), b, c + ' × ' + b + ' = ' + a);
  };
  GENS[96] = function (rng) { // 곱셈구구 내에서의 나눗셈 A (나눗셈틀)
    var r = retry(rng, function () { var d = ri(rng, 2, 9), q = ri(rng, 2, 9), a = d * q; if (a < 10) return null; return [a, d, q]; });
    var a = r[0], d = r[1], q = r[2];
    return Pn('<span class="eq">' + longDiv(a, d) + '</span>', q, a + ' ÷ ' + d + ' = ' + q);
  };
  GENS[97] = function (rng) { var r = retry(rng, function () { var d = ri(rng, 2, 9), q = ri(rng, 2, 9); return [d * q, d, q]; }); return Pn(E(r[0] + ' ÷ ' + r[1] + ' = □'), r[2], r[0] + ' ÷ ' + r[1] + ' = ' + r[2]); };
  GENS[98] = function (rng) { var a = 10 * ri(rng, 2, 9), b = ri(rng, 2, 9), s = a * b; return numP(vArith(a, b, '×', String(s).length), F(s), 'mixed', a + ' × ' + b + ' = ' + s); };
  GENS[99] = function (rng) { var a = 10 * ri(rng, 2, 9), b = ri(rng, 2, 9), s = a * b; return Pn(E(a + ' × ' + b + ' = □'), s, a + ' × ' + b + ' = ' + s); };
  function mulDigits(a, b) { // a(2~4자리) × b(한 자리): 각 자리 곱과 올림
    var res = [], carry = 0, carries = [];
    var s = String(a);
    for (var i = s.length - 1; i >= 0; i--) {
      var p = +s[i] * b + carry; res.unshift(p % 10); carry = Math.floor(p / 10); carries.unshift(carry > 0 ? 1 : 0);
    }
    return { digits: res, carries: carries, carryOut: carry };
  }
  function mulProb(rng, gen, vertical) {
    var r = retry(rng, function () { return gen(rng); }); var a = r[0], b = r[1], s = a * b;
    return vertical ? numP(vArith(a, b, '×', String(s).length), F(s), 'mixed', a + ' × ' + b + ' = ' + s) : Pn(E(a + ' × ' + b + ' = □'), s, a + ' × ' + b + ' = ' + s);
  }
  function g100(rng) { return retry(rng, function () { var t = ri(rng, 1, 4), u = ri(rng, 1, 2), b = ri(rng, 2, 4), a = 10 * t + u, m = mulDigits(a, b); if (m.carries.some(function (x) { return x; })) return null; return [a, b]; }); }
  GENS[100] = function (rng) { return mulProb(rng, g100, true); };
  GENS[101] = function (rng) { return mulProb(rng, g100, false); };
  GENS[102] = function (rng) { return mulProb(rng, function (rr) { return [ri(rr, 12, 49), ri(rr, 2, 9)]; }, true); };
  GENS[103] = function (rng) { return mulProb(rng, function (rr) { return [ri(rr, 12, 49), ri(rr, 2, 9)]; }, false); };
  GENS[104] = function (rng) { return mulProb(rng, function (rr) { return retry(rr, function () { var a = ri(rr, 12, 49), b = ri(rr, 2, 9), u = a % 10; if (u * b < 10) return null; return [a, b]; }); }, true); };
  GENS[105] = function (rng) { return mulProb(rng, function (rr) { return retry(rr, function () { var a = ri(rr, 12, 49), b = ri(rr, 2, 9), u = a % 10; if (u * b < 10) return null; return [a, b]; }); }, false); };
  function g107(rng) { return retry(rng, function () { var a = ri(rng, 22, 89), b = ri(rng, 2, 9), u = a % 10, t = Math.floor(a / 10); if (u * b < 10) return null; if (t * b + Math.floor(u * b / 10) < 10) return null; return [a, b]; }); }
  GENS[107] = function (rng) { return mulProb(rng, g107, true); };
  GENS[108] = function (rng) { return mulProb(rng, g107, false); };
  GENS[109] = function (rng) { return mulProb(rng, function (rr) { return [ri(rr, 12, 89), ri(rr, 2, 9)]; }, true); };
  GENS[110] = function (rng) { return mulProb(rng, function (rr) { return [ri(rr, 12, 89), ri(rr, 2, 9)]; }, false); };
  // --- 3학년 2학기 곱셈 ---
  function g122(rng) { return retry(rng, function () { var h = ri(rng, 1, 3), t = ri(rng, 1, 3), u = ri(rng, 1, 3), b = ri(rng, 2, 4); if (h * b > 9 || t * b > 9 || u * b > 9) return null; return [100 * h + 10 * t + u, b]; }); }
  GENS[122] = function (rng) { return mulProb(rng, g122, true); };
  GENS[123] = function (rng) { return mulProb(rng, g122, true); };
  GENS[124] = function (rng) { return mulProb(rng, g122, false); };
  function g125(rng) { return retry(rng, function () { var a = ri(rng, 112, 989), b = ri(rng, 2, 9), m = mulDigits(a, b); if (!m.carries.some(function (x) { return x; })) return null; return [a, b]; }); }
  GENS[125] = function (rng) { return mulProb(rng, g125, true); };
  GENS[126] = function (rng) { return mulProb(rng, g125, true); };
  GENS[127] = function (rng) { return mulProb(rng, g125, false); };
  GENS[128] = function (rng) { return mulProb(rng, function (rr) { return [10 * ri(rr, 2, 9), 10 * ri(rr, 2, 9)]; }, true); };
  GENS[129] = function (rng) { return mulProb(rng, function (rr) { return [10 * ri(rr, 2, 9), 10 * ri(rr, 2, 9)]; }, false); };
  GENS[130] = function (rng) { return mulProb(rng, function (rr) { return [ri(rr, 12, 99), 10 * ri(rr, 2, 9)]; }, true); };
  GENS[131] = function (rng) { return mulProb(rng, function (rr) { return [ri(rr, 12, 99), 10 * ri(rr, 2, 9)]; }, false); };
  GENS[132] = function (rng) { return mulProb(rng, function (rr) { return [ri(rr, 12, 99), ri(rr, 12, 99)]; }, true); };
  GENS[133] = function (rng) { return mulProb(rng, function (rr) { return [ri(rr, 12, 99), ri(rr, 12, 99)]; }, true); };
  // --- 3학년 2학기 나눗셈 ---
  GENS[134] = function (rng) { // 몇십 ÷ 몇 (내림 없음, 나머지 없음) A
    var r = retry(rng, function () { var d = ri(rng, 2, 9), m = ri(rng, 1, Math.floor(9 / d)), a = 10 * d * m; if (a < 10) return null; return [a, d, 10 * m]; });
    return Pn('<span class="eq">' + longDiv(r[0], r[1]) + '</span>', r[2], r[0] + ' ÷ ' + r[1] + ' = ' + r[2]);
  };
  GENS[135] = function (rng) { var r = retry(rng, function () { var d = ri(rng, 2, 9), m = ri(rng, 1, Math.floor(9 / d)); return [10 * d * m, d, 10 * m]; }); return Pn('<span class="eq">' + longDiv(r[0], r[1]) + '</span>', r[2], r[0] + ' ÷ ' + r[1] + ' = ' + r[2]); };
  GENS[136] = function (rng) { // 몇십 몇 ÷ 몇 (내림 없음, 나머지 없음) A
    var r = retry(rng, function () { var d = ri(rng, 2, 9), q1 = ri(rng, 1, Math.floor(9 / d)), q2 = ri(rng, 0, Math.floor(9 / d)); var t = d * q1, u = d * q2; var a = 10 * t + u; if (a < 10 || q1 === 0) return null; return [a, d, 10 * q1 + q2]; });
    return Pn('<span class="eq">' + longDiv(r[0], r[1]) + '</span>', r[2], r[0] + ' ÷ ' + r[1] + ' = ' + r[2]);
  };
  GENS[137] = GENS[136];
  GENS[142] = function (rng) { // 몇십 몇 ÷ 몇 (내림 있으나 나머지 없음) A
    var r = retry(rng, function () { var d = ri(rng, 2, 9), q = ri(rng, 11, Math.floor(99 / d)); var a = d * q; if (a < 20 || a > 99) return null; if (Math.floor(a / 10) % d === 0) return null; return [a, d, q]; });
    return Pn('<span class="eq">' + longDiv(r[0], r[1]) + '</span>', r[2], r[0] + ' ÷ ' + r[1] + ' = ' + r[2]);
  };
  GENS[143] = GENS[142];
  GENS[144] = function (rng) { // 몇십 몇 ÷ 몇 (내림 있고 나머지도 있음) A
    var r = retry(rng, function () { var a = ri(rng, 21, 99), d = ri(rng, 2, 9), rem = a % d, q = Math.floor(a / d); if (rem === 0 || q < 10) return null; if (Math.floor(a / 10) % d === 0) return null; return [a, d, q, rem]; });
    var ans = A_rem(F(r[2]), F(r[3]), r[2] + ' ⋯ ' + r[3]);
    return P('<span class="eq">' + longDiv(r[0], r[1]) + '</span>', ans, r[0] + ' ÷ ' + r[1] + ' = ' + r[2] + ' ⋯ ' + r[3]);
  };
  GENS[145] = GENS[144];
  GENS[152] = function (rng) { // 몇백 몇십 몇 ÷ 몇 (내림/나머지 있음) A
    var r = retry(rng, function () { var a = ri(rng, 120, 999), d = ri(rng, 2, 9), rem = a % d, q = Math.floor(a / d); if (rem === 0) return null; if (Math.floor(a / 100) < d && Math.floor(a / 100) === 0) return null; return [a, d, q, rem]; });
    var ans = A_rem(F(r[2]), F(r[3]), r[2] + ' ⋯ ' + r[3]);
    return P('<span class="eq">' + longDiv(r[0], r[1]) + '</span>', ans, r[0] + ' ÷ ' + r[1] + ' = ' + r[2] + ' ⋯ ' + r[3]);
  };
  GENS[153] = GENS[152];
  GENS[138] = function (rng) { // 나눗셈의 몫과 나머지 A
    var r = retry(rng, function () { var d = ri(rng, 2, 9), q = ri(rng, 2, 9), rem = ri(rng, 1, d - 1), a = d * q + rem; if (a > 99) return null; return [a, d, q, rem]; });
    return P(E(r[0] + ' ÷ ' + r[1] + ' = □'), A_rem(F(r[2]), F(r[3]), r[2] + ' ⋯ ' + r[3]), r[0] + ' ÷ ' + r[1] + ' = ' + r[2] + ' ⋯ ' + r[3]);
  };
  GENS[139] = function (rng) { // 나눗셈의 몫과 나머지 B (틀)
    var r = retry(rng, function () { var a = ri(rng, 10, 99), d = ri(rng, 2, 9), rem = a % d; if (rem === 0) return null; return [a, d, Math.floor(a / d), rem]; });
    return P('<span class="eq">' + longDiv(r[0], r[1]) + '</span>', A_rem(F(r[2]), F(r[3]), r[2] + ' ⋯ ' + r[3]), r[0] + ' ÷ ' + r[1] + ' = ' + r[2] + ' ⋯ ' + r[3]);
  };
  GENS[140] = function (rng) { // 나눗셈의 몫과 나머지 C
    var r = retry(rng, function () { var a = ri(rng, 10, 99), d = ri(rng, 2, 9), rem = a % d; if (rem === 0) return null; return [a, d, Math.floor(a / d), rem]; });
    return P(E(r[0] + ' ÷ ' + r[1] + ' = □'), A_rem(F(r[2]), F(r[3]), r[2] + ' ⋯ ' + r[3]), r[0] + ' ÷ ' + r[1] + ' = ' + r[2] + ' ⋯ ' + r[3]);
  };
  GENS[141] = function (rng) { // 나눗셈의 검산
    var r = retry(rng, function () { var d = ri(rng, 2, 9), q = ri(rng, 2, 9), rem = ri(rng, 1, d - 1), a = d * q + rem; if (a > 99) return null; return [a, d, q, rem]; });
    var a = r[0], d = r[1], q = r[2], rem = r[3];
    if (rng() < 0.5) return Pn(E(relArrow(a + ' ÷ ' + d + ' = ' + q + ' ⋯ ' + rem, '(검산) ' + d + ' × □ + ' + rem + ' = ' + a)), q, d + ' × ' + q + ' + ' + rem + ' = ' + a);
    return Pn(E(relArrow(a + ' ÷ ' + d + ' = ' + q + ' ⋯ ' + rem, '(검산) ' + d + ' × ' + q + ' + □ = ' + a)), rem, d + ' × ' + q + ' + ' + rem + ' = ' + a);
  };
  // --- 3학년 2학기 분수 ---
  GENS[181] = function (rng) { // 대분수를 가분수로
    var w = ri(rng, 1, 9), d = ri(rng, 3, 9), n = ri(rng, 1, d - 1), f = F(w * d + n, d);
    return numP(E(w + '_' + n + '/' + d + ' = □'), f, 'improper', w + ' ' + n + '/' + d + ' = ' + (w * d + n) + '/' + d);
  };
  GENS[182] = function (rng) { // 가분수를 대분수로
    var w = ri(rng, 1, 9), d = ri(rng, 3, 9), n = ri(rng, 1, d - 1), f = F(w * d + n, d);
    return numP(E((w * d + n) + '/' + d + ' = □'), f, 'mixed', (w * d + n) + ' ÷ ' + d + ' = ' + w + ' ⋯ ' + n + ' → ' + w + ' ' + n + '/' + d);
  };
  GENS[183] = function (rng) { // 분모가 같은 가분수/대분수 크기 비교
    var d = ri(rng, 3, 9), x = ri(rng, 1, 2 * d), y = ri(rng, 1, 2 * d);
    if (x === y && rng() < 0.8) y = x + 1 <= 2 * d ? x + 1 : x - 1;
    var sym = x > y ? '>' : x < y ? '<' : '=';
    var f1 = F(x, d), f2 = F(y, d);
    var h1 = f1.d === 1 ? String(f1.n) : (f1.n < f1.d ? fr(f1.n, f1.d) : mix(Math.floor(f1.n / f1.d), f1.n % f1.d, f1.d));
    var h2 = f2.d === 1 ? String(f2.n) : (f2.n < f2.d ? fr(f2.n, f2.d) : mix(Math.floor(f2.n / f2.d), f2.n % f2.d, f2.d));
    if (f1.n >= f1.d && f1.n % f1.d === 0) h1 = String(f1.n / f1.d);
    if (f2.n >= f2.d && f2.n % f2.d === 0) h2 = String(f2.n / f2.d);
    return P('<span class="eq cmp">' + h1 + BL + h2 + '</span>', A_sym(sym), x + '/' + d + ' ' + sym + ' ' + y + '/' + d);
  };
  GENS[184] = function (rng) { // 분모가 같은 가분수와 대분수 크기 비교
    var d = ri(rng, 3, 9), w = ri(rng, 1, 4), n = ri(rng, 1, d - 1);
    var x = w * d + n, delta = ri(rng, -2, 2), y = Math.max(1, Math.min(6 * d, x + delta));
    if (y === x) y = x + 1;
    var sym = x > y ? '>' : '<';
    var h1 = mix(w, n, d), h2 = fr(y, d);
    if (y % d === 0) h2 = String(y / d);
    return P('<span class="eq cmp">' + h1 + BL + h2 + '</span>', A_sym(sym), w + ' ' + n + '/' + d + ' = ' + x + '/' + d + ' ' + sym + ' ' + y + '/' + d);
  };
  GENS[280] = function (rng) { // 어떤 수의 분수만큼 구하기 (단위분수)
    var d = ri(rng, 2, 6), q = ri(rng, 2, 12), N = d * q;
    return Pn(E(N + '의 1/' + d + '은 □입니다'), q, N + ' ÷ ' + d + ' = ' + q);
  };

  // ================= 4학년 1학기: 곱셈과 나눗셈 =================
  GENS[146] = function (rng) { var a = ri(rng, 21, 98), b = pick(rng, [200, 300, 400, 500, 600, 700, 800, 900, 2000, 3000, 4000, 5000]); var s = a * b; return Pn(E(a + ' × ' + b + ' = □'), s, a + ' × ' + b + ' = ' + s); };
  GENS[147] = function (rng) { var a = 1000 * ri(rng, 2, 9), b = pick(rng, [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 2000, 3000, 4000]); var s = a * b; return Pn(E(a + ' × ' + b + ' = □'), s, a + ' × ' + b + ' = ' + s); };
  GENS[148] = function (rng) { return mulProb(rng, function (rr) { return [ri(rr, 112, 989), ri(rr, 12, 99)]; }, true); };
  GENS[149] = function (rng) { return mulProb(rng, function (rr) { return [ri(rr, 112, 989), ri(rr, 12, 99)]; }, true); };
  GENS[150] = function (rng) { return mulProb(rng, function (rr) { return [ri(rr, 1112, 9899), ri(rr, 12, 99)]; }, true); };
  GENS[151] = function (rng) { return mulProb(rng, function (rr) { return [ri(rr, 1112, 9899), ri(rr, 12, 99)]; }, true); };
  GENS[155] = function (rng) { return mulProb(rng, function (rr) { return [ri(rr, 12, 99), ri(rr, 12, 99)]; }, true); };
  GENS[154] = function (rng) { // 세 수의 곱셈
    var a, b, c;
    if (rng() < 0.5) { a = ri(rng, 112, 989); b = ri(rng, 2, 9); c = ri(rng, 12, 49); } else { a = ri(rng, 12, 99); b = ri(rng, 12, 49); c = ri(rng, 3, 9); }
    var ab = a * b, s = ab * c;
    return Pn(E(a + ' × ' + b + ' × ' + c + ' = □'), s, a + ' × ' + b + ' = ' + ab + ', ' + ab + ' × ' + c + ' = ' + s);
  };
  function divProb(html, a, d, q, rem) {
    if (rem === 0) return Pn(html, q, a + ' ÷ ' + d + ' = ' + q);
    return P(html, A_rem(F(q), F(rem), q + ' ⋯ ' + rem), a + ' ÷ ' + d + ' = ' + q + ' ⋯ ' + rem);
  }
  GENS[156] = function (rng) { var r = retry(rng, function () { var d = 10 * ri(rng, 2, 9), q = ri(rng, 2, 9), a = d * q; if (a > 999) return null; return [a, d, q]; }); return divProb('<span class="eq">' + longDiv(r[0], r[1]) + '</span>', r[0], r[1], r[2], 0); };
  GENS[157] = function (rng) { var r = retry(rng, function () { var d = 10 * ri(rng, 2, 9), q = ri(rng, 2, 9), a = d * q; if (a > 999) return null; return [a, d, q]; }); return divProb('<span class="eq">' + longDiv(r[0], r[1]) + '</span>', r[0], r[1], r[2], 0); };
  GENS[158] = function (rng) { var r = retry(rng, function () { var d = 10 * ri(rng, 2, 9), q = ri(rng, 2, 9), rem = ri(rng, 1, d - 1), a = d * q + rem; if (a > 999) return null; return [a, d, q, rem]; }); return divProb('<span class="eq">' + longDiv(r[0], r[1]) + '</span>', r[0], r[1], r[2], r[3]); };
  GENS[159] = GENS[158];
  GENS[160] = function (rng) { var r = retry(rng, function () { var d = ri(rng, 12, 49), q = ri(rng, 2, 9), a = d * q; if (a > 99) return null; return [a, d, q]; }); return divProb('<span class="eq">' + longDiv(r[0], r[1]) + '</span>', r[0], r[1], r[2], 0); };
  GENS[161] = GENS[160];
  GENS[162] = function (rng) { var r = retry(rng, function () { var d = ri(rng, 12, 29), q = ri(rng, 2, 9), rem = ri(rng, 1, d - 1), a = d * q + rem; if (a > 99) return null; return [a, d, q, rem]; }); return divProb('<span class="eq">' + longDiv(r[0], r[1]) + '</span>', r[0], r[1], r[2], r[3]); };
  GENS[163] = GENS[162];
  GENS[164] = function (rng) { var r = retry(rng, function () { var d = ri(rng, 12, 49), q = ri(rng, 2, 9), a = d * q; if (a < 100 || a > 999) return null; return [a, d, q]; }); return divProb('<span class="eq">' + longDiv(r[0], r[1]) + '</span>', r[0], r[1], r[2], 0); };
  GENS[165] = GENS[164];
  GENS[166] = function (rng) { var r = retry(rng, function () { var d = ri(rng, 12, 49), q = ri(rng, 2, 9), rem = ri(rng, 1, d - 1), a = d * q + rem; if (a < 100 || a > 999) return null; return [a, d, q, rem]; }); return divProb('<span class="eq">' + longDiv(r[0], r[1]) + '</span>', r[0], r[1], r[2], r[3]); };
  GENS[167] = GENS[166];
  GENS[168] = function (rng) { var r = retry(rng, function () { var d = ri(rng, 12, 49), q = ri(rng, 10, Math.floor(999 / d)), rem = ri(rng, 1, d - 1), a = d * q + rem; if (a < 100 || a > 999) return null; return [a, d, q, rem]; }); return divProb('<span class="eq">' + longDiv(r[0], r[1]) + '</span>', r[0], r[1], r[2], r[3]); };
  GENS[169] = GENS[168];

  // ================= 4학년 2학기: 분수 / 소수 =================
  function fracFromEval(expr, rng) { return evalFracExpr(expr); }
  GENS[185] = function (rng) { // 분모가 같은 진분수의 덧셈 (합이 진분수)
    var b = ri(rng, 4, 15), a = ri(rng, 1, b - 2), c = ri(rng, 1, b - 1 - a);
    var expr = a + '/' + b + ' + ' + c + '/' + b, f = F(a + c, b);
    return numP(E(expr + ' = □'), f, 'mixed', a + '/' + b + ' + ' + c + '/' + b + ' = ' + (a + c) + '/' + b);
  };
  GENS[186] = function (rng) { // 분모가 같은 진분수의 덧셈 (합이 가분수)
    var b = ri(rng, 4, 15), a = ri(rng, 1, b - 1), c = ri(rng, b - a, b - 1);
    var expr = a + '/' + b + ' + ' + c + '/' + b, f = F(a + c, b);
    return numP(E(expr + ' = □'), f, 'mixed', a + '/' + b + ' + ' + c + '/' + b + ' = ' + (a + c) + '/' + b + ' = ' + f.n + '/' + f.d);
  };
  GENS[187] = function (rng) { // 대분수 덧셈 (분자 합 < 분모)
    var b = ri(rng, 4, 15), w1 = ri(rng, 1, 5), w2 = ri(rng, 1, 5), n1 = ri(rng, 1, b - 2), n2 = ri(rng, 1, b - 1 - n1);
    var expr = w1 + '_' + n1 + '/' + b + ' + ' + w2 + '_' + n2 + '/' + b, f = F((w1 + w2) * b + n1 + n2, b);
    return numP(E(expr + ' = □'), f, 'mixed', '정수 ' + (w1 + w2) + ', 분수 ' + (n1 + n2) + '/' + b);
  };
  GENS[188] = function (rng) { // 대분수 덧셈 (분자 합 > 분모)
    var b = ri(rng, 4, 15), w1 = ri(rng, 1, 5), w2 = ri(rng, 1, 5), n1 = ri(rng, 2, b - 1), n2 = ri(rng, b - n1 + 1, b - 1);
    var expr = w1 + '_' + n1 + '/' + b + ' + ' + w2 + '_' + n2 + '/' + b, f = F((w1 + w2) * b + n1 + n2, b);
    return numP(E(expr + ' = □'), f, 'mixed', '분수끼리 ' + (n1 + n2) + '/' + b + ' = 1 ' + ((n1 + n2) % b) + '/' + b + ' → ' + f.n + '/' + f.d);
  };
  GENS[189] = function (rng) { // 분모가 같은 진분수 뺄셈
    var b = ri(rng, 4, 15), a = ri(rng, 2, b - 1), c = ri(rng, 1, a - 1);
    var expr = a + '/' + b + ' - ' + c + '/' + b, f = F(a - c, b);
    return numP(E(expr + ' = □'), f, 'mixed', (a - c) + '/' + b);
  };
  GENS[190] = function (rng) { // 자연수 - 진분수
    var b = ri(rng, 3, 12), w = ri(rng, 2, 9), n = ri(rng, 1, b - 1);
    var f = F(w * b - n, b);
    return numP(E(w + ' - ' + n + '/' + b + ' = □'), f, 'mixed', w + ' = ' + (w - 1) + ' ' + b + '/' + b + ' → ' + (w - 1) + ' ' + (b - n) + '/' + b);
  };
  GENS[191] = function (rng) { // 대분수 뺄셈 <1> (받아내림 없음)
    var b = ri(rng, 4, 13), w1 = ri(rng, 2, 6), w2 = ri(rng, 1, w1 - 1), n1 = ri(rng, 1, b - 1), n2 = ri(rng, 0, n1);
    if (n2 === 0) n2 = 1;
    var expr = w1 + '_' + n1 + '/' + b + ' - ' + w2 + '_' + n2 + '/' + b, f = F((w1 - w2) * b + n1 - n2, b);
    return numP(E(expr + ' = □'), f, 'mixed', '정수 ' + (w1 - w2) + ', 분수 ' + (n1 - n2) + '/' + b);
  };
  GENS[192] = function (rng) { // 대분수 뺄셈 <2> (받아내림 있음)
    var b = ri(rng, 4, 13), w1 = ri(rng, 2, 6), w2 = ri(rng, 1, w1 - 1), n1 = ri(rng, 1, b - 2), n2 = ri(rng, n1 + 1, b - 1);
    var expr = w1 + '_' + n1 + '/' + b + ' - ' + w2 + '_' + n2 + '/' + b, f = F((w1 - w2) * b + n1 - n2, b);
    return numP(E(expr + ' = □'), f, 'mixed', w1 + ' ' + n1 + '/' + b + ' = ' + (w1 - 1) + ' ' + (b + n1) + '/' + b + ', ' + (b + n1 - n2) + '/' + b + ' = ' + fStr(f));
  };
  GENS[193] = function (rng) { // 대분수 + 진분수
    var b = ri(rng, 3, 15), w = ri(rng, 1, 6), n1 = ri(rng, 1, b - 1), n2 = ri(rng, 1, b - 1);
    var expr = w + '_' + n1 + '/' + b + ' + ' + n2 + '/' + b, f = F(w * b + n1 + n2, b);
    return numP(E(expr + ' = □'), f, 'mixed', '(' + (n1 + n2) + ')/' + b + ' → ' + fStr(f));
  };
  GENS[194] = function (rng) { // 대분수 - 진분수
    var b = ri(rng, 3, 12), w = ri(rng, 2, 7), n1 = ri(rng, 1, b - 1), n2 = ri(rng, 1, b - 1);
    var expr = w + '_' + n1 + '/' + b + ' - ' + n2 + '/' + b, f = F(w * b + n1 - n2, b);
    return numP(E(expr + ' = □'), f, 'mixed', (w * b + n1 - n2) + '/' + b + ' = ' + fStr(f));
  };
  function decSum(rng, places, lo, hi, op) {
    // lo..hi: 정수 부분 범위. places: 소수 자릿수
    return retry(rng, function () {
      function mk(pl) {
        var ip = ri(rng, lo, hi); if (ip === 0 && rng() < 0.7) ip = 0;
        var max = Math.pow(10, pl) - 1; var fp = ri(rng, pl ? 1 : 0, max);
        var s = String(fp); while (s.length < pl) s = '0' + s;
        return pl ? ip + '.' + s : String(ip);
      }
      var pa = places === 'mix3' ? pick(rng, [1, 2, 3]) : places;
      var pb = places === 'mix3' ? pick(rng, [1, 2, 3]) : places;
      var sa = mk(pa), sb = mk(pb);
      if (pa === 0) sa = String(ri(rng, lo, hi));
      if (pb === 0) sb = String(ri(rng, lo, hi));
      var fa = parseDec(sa), fb = parseDec(sb);
      var fr = op === '+' ? fAdd(fa, fb) : fSub(fa, fb);
      if (fr.n <= 0) return null;
      var rs = fToDec(fr); if (rs === null) return null;
      return [sa, sb, rs, fr];
    });
  }
  function decProb(rng, places, lo, hi, op, vertical) {
    var r = decSum(rng, places, lo, hi, op);
    var sa = r[0], sb = r[1], rs = r[2], fr = r[3];
    var sol = sa + ' ' + (op === '+' ? '+' : '−') + ' ' + sb + ' = ' + rs;
    if (vertical) return numP(vArith(sa, sb, op, rs.length), F(fr.n, fr.d), 'dec', sol);
    return numP(E(sa + ' ' + op + ' ' + sb + ' = □'), F(fr.n, fr.d), 'dec', sol);
  }
  GENS[195] = function (rng) { return decProb(rng, 1, 0, 0, '+', true); };
  GENS[203] = function (rng) { return decProb(rng, 1, 0, 0, '+', false); };
  GENS[196] = function (rng) { return decProb(rng, 2, 0, 0, '+', true); };
  GENS[197] = function (rng) { return decProb(rng, 2, 0, 0, '+', false); };
  GENS[198] = function (rng) { return decProb(rng, 2, 1, 9, '+', true); };
  GENS[199] = function (rng) { return decProb(rng, 2, 1, 9, '+', false); };
  GENS[200] = function (rng) { return decProb(rng, 'mix3', 1, 9, '+', true); };
  GENS[201] = function (rng) { return decProb(rng, 'mix3', 1, 9, '+', false); };
  GENS[202] = function (rng) { return decProb(rng, 1, 1, 9, '-', true); };
  GENS[204] = function (rng) { return decProb(rng, 1, 1, 9, '-', false); };
  GENS[205] = function (rng) { return decProb(rng, 2, 0, 0, '-', true); };
  GENS[206] = function (rng) { return decProb(rng, 2, 0, 0, '-', false); };
  GENS[207] = function (rng) { return decProb(rng, 2, 1, 9, '-', true); };
  GENS[208] = function (rng) { return decProb(rng, 2, 1, 9, '-', false); };
  GENS[209] = function (rng) { return decProb(rng, 'mix3', 1, 9, '-', true); };
  GENS[210] = function (rng) { return decProb(rng, 'mix3', 1, 9, '-', false); };

  // ================= 5학년 1학기: 자연수의 혼합계산 =================
  function mixProb(expr) {
    var v = evalIntExpr(expr, true);
    if (v === null || v < 0) return null;
    return Pn(E(expr + ' = □'), v, expr.replace(/-/g, '−') + ' = ' + v);
  }
  function genMix(rng, tries, builder) { return retry(rng, function () { return builder(rng); }, tries || 500); }
  var OPS_SMALL = [2, 3, 4, 5, 6, 7, 8, 9];
  function chain2(rng, ops, count, minV) {
    var v = ri(rng, 21, 99), parts = [String(v)], used = {};
    count = count || ri(rng, 1, 2);
    for (var n = 0; n < count; n++) {
      var op = pick(rng, ops), x;
      if (op === '+') { x = pick(rng, OPS_SMALL); if (v + x > 999) return null; v += x; }
      else if (op === '-') { x = ri(rng, 2, Math.min(9, v - (minV || 0))); if (x < 1) return null; v -= x; }
      else if (op === '×') { x = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9]); if (v * x > 9999) return null; v *= x; }
      else if (op === '÷') { var ds = OPS_SMALL.filter(function (d) { return v % d === 0; }); if (!ds.length) return null; x = pick(rng, ds); v /= x; }
      parts.push(op, String(x)); used[op] = 1;
    }
    return { expr: parts.join(' '), val: v, used: used };
  }
  GENS[170] = function (rng) { return genMix(rng, 500, function (rr) { var r = chain2(rr, ['+', '-'], 2); if (!r || !(r.used['+'] && r.used['-'])) return null; return mixProb(r.expr); }); };
  GENS[171] = function (rng) { return genMix(rng, 500, function (rr) { var r = chain2(rr, ['×', '÷'], 2, 1); if (!r) return null; var e = rr(); if (e < 0.5) { var x = pick(rr, [2, 3, 4, 5]); if (r.val * x > 9999) return null; r.expr += ' × ' + x; r.val *= x; } else { var ds = OPS_SMALL.filter(function (d) { return r.val % d === 0; }); if (!ds.length) return null; var d = pick(rr, ds); r.expr += ' ÷ ' + d; r.val /= d; } return mixProb(r.expr); }); };
  GENS[172] = function (rng) { return genMix(rng, 700, function (rr) { var r = chain2(rr, ['+', '-', '×', '-', '+'], 2); if (!r || !r.used['×']) return null; return mixProb(r.expr); }); };
  GENS[173] = function (rng) { return genMix(rng, 700, function (rr) { var r = chain2(rr, ['+', '-', '÷'], 2, 1); if (!r || !r.used['÷']) return null; return mixProb(r.expr); }); };
  GENS[174] = function (rng) { return genMix(rng, 900, function (rr) { var r = chain2(rr, ['+', '-', '×', '÷'], 3, 1); if (!r || !r.used['×'] || !r.used['÷']) return null; return mixProb(r.expr); }); };
  GENS[175] = function (rng) { // ( )가 있는 덧셈/뺄셈
    return genMix(rng, 500, function (rr) {
      var A = ri(rr, 40, 300), B = ri(rr, 11, 80), C = ri(rr, 11, 70), D = ri(rr, 11, 60), E = ri(rr, 2, 40), t = ri(rr, 1, 5);
      var ex;
      if (t === 1) { A = B + C + D + ri(rr, 10, 60); ex = A + ' - (' + B + ' + ' + C + ') - (' + D + ' - ' + E + ')'; }
      else if (t === 2) { A = ri(rr, 50, 200); B = D + E + ri(rr, 5, 60); ex = A + ' + ' + B + ' - (' + D + ' - ' + E + ')'; }
      else if (t === 3) { A = B + C + D + E + ri(rr, 5, 50); ex = A + ' - (' + B + ' + ' + C + ' + ' + D + ')'; }
      else if (t === 4) { A = B + C + D + ri(rr, 5, 50); ex = A + ' - (' + B + ' + ' + C + ') - ' + D; }
      else { ex = '(' + A + ' + ' + B + ') - (' + C + ' + ' + D + ')'; if (A + B < C + D) return null; }
      return mixProb(ex);
    });
  };
  GENS[176] = function (rng) { // ( )가 있는 곱셈/나눗셈
    return genMix(rng, 500, function (rr) {
      var t = ri(rr, 1, 4);
      if (t === 1) { var B = ri(rr, 2, 4), C = ri(rr, 2, 4), k = ri(rr, 2, 9); return mixProb((B * C * k) + ' ÷ (' + B + ' × ' + C + ')'); }
      if (t === 2) { var B2 = ri(rr, 2, 4), C2 = ri(rr, 2, 4), k2 = ri(rr, 2, 9), D = ri(rr, 2, 9); return mixProb((B2 * C2 * k2) + ' ÷ (' + B2 + ' × ' + C2 + ') × ' + D); }
      if (t === 3) { var b = ri(rr, 2, 9), k3 = ri(rr, 2, 9), c = ri(rr, 2, 9); return mixProb((b * k3) + ' ÷ ' + b + ' × ' + c); }
      var C3 = ri(rr, 2, 4), k1 = ri(rr, 2, 5), B3 = C3 * k1, k4 = ri(rr, 2, 9), A3 = B3 * k4;
      return mixProb(A3 + ' ÷ (' + B3 + ' ÷ ' + C3 + ')');
    });
  };
  GENS[177] = function (rng) { // ( )가 있는 덧셈/뺄셈/곱셈
    return genMix(rng, 600, function (rr) {
      var t = ri(rr, 1, 6);
      var A, B, C, D, E, ex;
      if (t === 1) { A = ri(rr, 11, 60); B = ri(rr, 2, 9); C = ri(rr, 2, 9); var X = (A + B) * C; if (X < 4) return null; D = ri(rr, 1, X - 1); ex = '(' + A + ' + ' + B + ') × ' + C + ' - ' + D; }
      else if (t === 2) { B = ri(rr, 2, 9); C = ri(rr, 2, 9); E = ri(rr, 2, 9); D = (B + C) * E + ri(rr, 3, 60); ex = D + ' - (' + B + ' + ' + C + ') × ' + E; }
      else if (t === 3) { A = ri(rr, 11, 60); B = ri(rr, 2, 9); C = ri(rr, 2, 9); D = ri(rr, 2, 99); ex = A + ' × (' + B + ' + ' + C + ') + ' + D; }
      else if (t === 4) { A = ri(rr, 11, 60); B = ri(rr, 3, 9); C = ri(rr, 1, B - 1); E = ri(rr, 2, 9); ex = A + ' + (' + B + ' - ' + C + ') × ' + E; }
      else if (t === 5) { A = ri(rr, 11, 60); B = ri(rr, 2, 9); C = ri(rr, 2, 9); var X5 = A * (B + C); if (X5 < 4) return null; D = ri(rr, 1, X5 - 1); ex = A + ' × (' + B + ' + ' + C + ') - ' + D; }
      else { A = ri(rr, 12, 60); B = ri(rr, 2, A - 1); C = ri(rr, 2, 9); D = ri(rr, 2, 99); ex = '(' + A + ' - ' + B + ') × ' + C + ' + ' + D; }
      return mixProb(ex);
    });
  };
  GENS[178] = function (rng) { // ( )가 있는 덧셈/뺄셈/나눗셈
    return genMix(rng, 700, function (rr) {
      var t = ri(rr, 1, 5);
      if (t === 1) { var A = ri(rr, 40, 150), B = ri(rr, 11, 60), D = ri(rr, 2, 6), k = ri(rr, 2, 9), C = B - D * k; if (C < 1) return null; return mixProb(A + ' - (' + B + ' - ' + C + ') ÷ ' + D); }
      if (t === 2) { var b = ri(rr, 3, 9), c = ri(rr, 2, 9), k2 = ri(rr, 2, 9), d = ri(rr, 2, 30); return mixProb((b + c) * k2 + ' ÷ (' + b + ' + ' + c + ') + ' + d); }
      if (t === 3) { var c3 = ri(rr, 2, 6), k3 = ri(rr, 2, 9), a3 = ri(rr, 5, (c3 * k3) - 1), b3 = c3 * k3 - a3, d3 = ri(rr, 2, 30); return mixProb('(' + a3 + ' + ' + b3 + ') ÷ ' + c3 + ' - ' + d3); }
      if (t === 4) { var d4 = ri(rr, 2, 6), k4 = ri(rr, 2, 8), c4 = d4 * k4, b4 = ri(rr, 11, 20), a4 = ri(rr, 11, 40); return mixProb(a4 + ' + (' + b4 + ' - ' + c4 + ' ÷ ' + d4 + ')'); }
      var c5 = ri(rr, 2, 6), den = ri(rr, 2, 9), b5 = c5 + den, k5 = ri(rr, 2, 9), d5 = ri(rr, 2, 30);
      return mixProb((b5 - c5) * k5 + ' ÷ (' + b5 + ' - ' + c5 + ') + ' + d5);
    });
  };
  GENS[179] = function (rng) { // ( )가 있는 덧셈/뺄셈/곱셈/나눗셈
    return genMix(rng, 900, function (rr) {
      var t = ri(rr, 1, 5), A, B, C, D, E, ex;
      if (t === 1) { A = ri(rr, 11, 40); B = ri(rr, 2, 9); C = ri(rr, 2, 6); E = ri(rr, 2, 6); var k = ri(rr, 2, 9); D = E * k; ex = '(' + A + ' + ' + B + ') × ' + C + ' - ' + D + ' ÷ ' + E; }
      else if (t === 2) { var c = ri(rr, 2, 4), d = ri(rr, 2, 4), den = ri(rr, 2, 9), E2 = c * d - den; if (E2 < 1) return null; var k2 = ri(rr, 2, 9), B2 = den * k2, A2 = ri(rr, 11, 60); ex = A2 + ' + ' + B2 + ' ÷ (' + c + ' × ' + d + ' - ' + E2 + ')'; }
      else if (t === 3) { A = ri(rr, 12, 60); B = ri(rr, 2, A - 1); C = ri(rr, 2, 9); E = ri(rr, 2, 6); var k3 = ri(rr, 2, 9); D = E * k3; ex = '(' + A + ' - ' + B + ') × ' + C + ' + ' + D + ' ÷ ' + E; }
      else if (t === 4) { B = ri(rr, 4, 9); C = ri(rr, 2, B - 1); var k4 = ri(rr, 2, 9); A = (B - C) * k4; D = ri(rr, 2, 9); E = ri(rr, 2, 9); ex = A + ' ÷ (' + B + ' - ' + C + ') + ' + D + ' × ' + E; }
      else { A = ri(rr, 2, 9); B = ri(rr, 2, 9); C = ri(rr, 2, 9); D = ri(rr, 2, 9); E = ri(rr, 2, 9); ex = '(' + A + ' + ' + B + ') × ' + C + ' - ' + D + ' × ' + E; }
      return mixProb(ex);
    });
  };
  GENS[180] = function (rng) { // { }가 있는 혼합 계산
    return genMix(rng, 1200, function (rr) {
      var t = ri(rr, 1, 5);
      if (t === 1) { var B = ri(rr, 2, 6), C = ri(rr, 2, 9), D = ri(rr, 2, 30), E = ri(rr, 2, 9), k = ri(rr, 2, 9), A = B * C + D + E * k; return mixProb('{' + A + ' - (' + B + ' × ' + C + ' + ' + D + ')} ÷ ' + E); }
      if (t === 2) { var F = ri(rr, 2, 6), q = ri(rr, 2, 9), D2 = ri(rr, 2, F * q - 1), E2 = F * q - D2; var C2 = D2 + E2 + ri(rr, 2, 9) + 1; var A2 = ri(rr, 11, 60), B2 = ri(rr, 2, 9); return mixProb(A2 + ' + ' + B2 + ' × {' + C2 + ' - (' + D2 + ' + ' + E2 + ') ÷ ' + F + '}'); }
      if (t === 3) { var D3 = ri(rr, 2, 30), E3 = ri(rr, 2, 30), C3 = D3 + E3 + ri(rr, 2, 6); var B3 = ri(rr, 2, 9), k3 = ri(rr, 2, 6), A3 = (C3 - D3 - E3); return mixProb('(' + A3 + ' × ' + k3 + ' × ' + B3 + ') ÷ {' + C3 + ' - (' + D3 + ' + ' + E3 + ')}'); }
      if (t === 4) { var A4 = ri(rr, 11, 60), B4 = ri(rr, 11, 60), C4 = ri(rr, 2, 9), E4 = ri(rr, 2, 6), k4 = ri(rr, 2, 9), D4 = E4 * k4; var v = (A4 + B4) * C4 - k4; if (v < 0) return null; return mixProb('{' + A4 + ' + ' + B4 + '} × ' + C4 + ' - ' + D4 + ' ÷ ' + E4); }
      var den = ri(rr, 2, 6), C5 = ri(rr, 2, 20), D5 = ri(rr, 2, 20), B5 = C5 + D5 + den, k5 = ri(rr, 2, 9), A5 = den * k5, E5 = ri(rr, 2, 9);
      return mixProb(A5 + ' ÷ {' + B5 + ' - (' + C5 + ' + ' + D5 + ')} × ' + E5);
    });
  };

  // ================= 5학년 1학기: 약수와 배수 / 약분과 통분 / 분수 덧뺄 =================
  function qline(t, wide) { return '<span class="qline"><span class="qtext">' + t + '</span><span class="blank' + (wide === false ? '' : ' wide') + '"></span></span>'; }
  function Ac(html, check) { return { k: 'custom', check: check, html: html, hint: '' }; }
  function parseListNums(raw) {
    var s = String(raw).replace(/[，]/g, ',').trim(); if (!s) return null;
    var parts = s.split(/[,;\s]+/).filter(function (x) { return x.length; });
    var out = []; for (var i = 0; i < parts.length; i++) { var f = parseNum(parts[i]); if (!f) return null; out.push(f); }
    return out;
  }
  function sortedKey(arr) { return arr.map(function (f) { return f.n + '/' + f.d; }).sort().join('|'); }
  GENS[211] = function (rng) { // 약수 구하기
    var n = pick(rng, [12, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 45, 48, 54, 56, 60, 64, 72, 84, 90, 96]);
    var ds = divisors(n);
    return P(qline(n + '의 약수를 모두 쓰세요 <small>(작은 수부터, 쉼표로 구분)</small>'), A_list(ds.map(function (x) { return F(x); }), ds.join(', ')), n + ' = 1×' + n + ' = … → 약수: ' + ds.join(', '));
  };
  GENS[212] = function (rng) { // 배수 구하기
    var n = ri(rng, 2, 12), ms = [n, 2 * n, 3 * n, 4 * n, 5 * n];
    return P(qline(n + '의 배수를 작은 수부터 차례로 5개 쓰세요'), A_list(ms.map(function (x) { return F(x); }), ms.join(', ') + ', …'), n + ' × 1, 2, 3, 4, 5 → ' + ms.join(', '));
  };
  GENS[213] = function (rng) { // 공약수 구하기
    var pairs = [[24, 36], [30, 45], [42, 56], [18, 24], [36, 48], [12, 18], [40, 60], [28, 42], [45, 60], [32, 48], [20, 50], [54, 72], [16, 40], [25, 50], [36, 60]];
    var p = pick(rng, pairs), da = divisors(p[0]), db = divisors(p[1]);
    var common = da.filter(function (x) { return p[1] % x === 0; });
    return P(qline(p[0] + '과 ' + p[1] + '의 공약수를 모두 쓰세요 <small>(작은 수부터)</small>'), A_list(common.map(function (x) { return F(x); }), common.join(', ')), p[0] + '의 약수: ' + da.join(', ') + ' / ' + p[1] + '의 약수: ' + db.join(', ') + ' → 공약수: ' + common.join(', '));
  };
  function gcdPair(rng) {
    var g = ri(rng, 2, 9), p = ri(rng, 2, 9), q = ri(rng, 2, 9);
    if (gcd(p, q) !== 1) q = p + 1 <= 9 ? p + 1 : 2;
    if (gcd(p, q) !== 1) return null;
    var a = g * p, b = g * q; if (a === b) return null;
    if (a < 10 || b < 10) return null;
    return [a, b, g];
  }
  GENS[214] = function (rng) { var r = retry(rng, function () { return gcdPair(rng); }); return Pn(qline(r[0] + '과 ' + r[1] + '의 최대공약수를 구하세요'), r[2], r[0] + ' = ' + primesOf(r[0]).join('×') + ', ' + r[1] + ' = ' + primesOf(r[1]).join('×') + ' → 최대공약수 ' + r[2]); };
  GENS[215] = function (rng) { var r = retry(rng, function () { return gcdPair(rng); }); return Pn(qline(r[0] + '과 ' + r[1] + '의 최대공약수를 구하세요'), r[2], '공통인 약수 중 가장 큰 수 → ' + r[2]); };
  GENS[216] = function (rng) { // 공배수 구하기
    var r = retry(rng, function () { var a = ri(rng, 2, 9), b = ri(rng, 2, 9); if (a === b) return null; return [a, b]; });
    var L = lcm(r[0], r[1]), ms = [L, 2 * L, 3 * L];
    return P(qline(r[0] + '과 ' + r[1] + '의 공배수를 작은 것부터 3개 쓰세요'), A_list(ms.map(function (x) { return F(x); }), ms.join(', ')), '최소공배수 ' + L + '의 배수 → ' + ms.join(', '));
  };
  GENS[217] = function (rng) { // 최소공배수 (두 수를 곱으로)
    var r = retry(rng, function () { var a = ri(rng, 12, 48), b = ri(rng, 12, 48); if (a === b) return null; return [a, b, lcm(a, b)]; });
    return Pn(qline(r[0] + '과 ' + r[1] + '의 최소공배수를 구하세요'), r[2], primesOf(r[0]).join('×') + ' 와 ' + primesOf(r[1]).join('×') + ' → 최소공배수 ' + r[2]);
  };
  GENS[218] = function (rng) { // 최소공배수 (최대공약수 이용)
    var r = retry(rng, function () { return gcdPair(rng); });
    var g = r[2], L = r[0] * r[1] / g;
    return Pn(qline(r[0] + '과 ' + r[1] + '의 최소공배수를 구하세요'), L, '최대공약수 ' + g + ' → ' + g + ' × (' + (r[0] / g) + ' × ' + (r[1] / g) + ') = ' + L);
  };
  GENS[219] = function (rng) { // 크기가 같은 분수 만들기
    var d = ri(rng, 3, 12), n = ri(rng, 1, d - 1);
    if (gcd(n, d) > 1 && rng() < 0.5) { n = 1; }
    var base = F(n, d);
    var ansHtml = fr(n * 2, d * 2) + ', ' + fr(n * 3, d * 3) + ', ' + fr(n * 4, d * 4);
    function check(raw) {
      var parts = String(raw).replace(/[，]/g, ',').split(/[,;\s]+/).filter(function (x) { return x; });
      if (parts.length !== 3) return false;
      var seen = {};
      for (var i = 0; i < parts.length; i++) {
        var mm = parts[i].match(/^(\d+)\s*\/\s*(\d+)$/); if (!mm) return false;
        var f = F(+mm[1], +mm[2]); if (!sameVal(f, base)) return false;
        if (+mm[2] > 200 || +mm[2] <= 0) return false;
        var key = mm[1] + '/' + mm[2]; if (seen[key]) return false; seen[key] = 1;
      }
      return true;
    }
    return P('<span class="eq">' + fr(n, d) + '<span class="op">→</span>' + BL + '</span><span class="hintline">크기가 같은 분수 3개를 쉼표로 구분해 쓰세요 (예: 2/16, 3/24, 4/32)</span>', Ac(ansHtml, check), '분자와 분모에 같은 수를 곱해요 → ' + fr(n * 2, d * 2) + ', ' + fr(n * 3, d * 3) + ', ' + fr(n * 4, d * 4));
  };
  GENS[221] = function (rng) { // 기약분수 구하기
    var r = retry(rng, function () { var d = ri(rng, 4, 16), n = ri(rng, 1, d - 1); if (gcd(n, d) === 1) return null; return [n, d]; });
    var f = F(r[0], r[1]);
    return numP(E(r[0] + '/' + r[1] + ' = □'), f, 'improper', r[0] + '과 ' + r[1] + '의 최대공약수 ' + gcd(r[0], r[1]) + '(으)로 나누기 → ' + f.n + '/' + f.d);
  };
  function tongbun(rng, useLcm) {
    var r = retry(rng, function () { var b = ri(rng, 2, 9), d = ri(rng, 2, 12); if (b === d) return null; var a = ri(rng, 1, b - 1), c = ri(rng, 1, d - 1); return [a, b, c, d]; });
    var a = r[0], b = r[1], c = r[2], d = r[3];
    var L = useLcm ? lcm(b, d) : b * d;
    var n1 = a * L / b, n2 = c * L / d;
    function check(raw) {
      var parts = String(raw).replace(/[，]/g, ',').split(/[,;]+/).map(function (x) { return x.trim(); }).filter(function (x) { return x; });
      if (parts.length !== 2) return false;
      var m1 = parts[0].match(/^(\d+)\s*\/\s*(\d+)$/), m2 = parts[1].match(/^(\d+)\s*\/\s*(\d+)$/);
      if (!m1 || !m2) return false;
      return +m1[1] === n1 && +m1[2] === L && +m2[1] === n2 && +m2[2] === L;
    }
    var ansHtml = fr(n1, L) + ', ' + fr(n2, L);
    var label = useLcm ? '최소공배수를' : '분모의 곱을';
    return P('<span class="eq">' + fr(a, b) + ', ' + fr(c, d) + '<span class="op">→</span>' + BL + '</span><span class="hintline">' + label + ' 공통분모로 하여 통분하세요 (두 분수를 쉼표로 구분)</span>', Ac(ansHtml, check), label + ' ' + L + ' → ' + a + '/' + b + ' = ' + n1 + '/' + L + ', ' + c + '/' + d + ' = ' + n2 + '/' + L);
  }
  GENS[222] = function (rng) { return tongbun(rng, false); };
  GENS[223] = function (rng) { return tongbun(rng, true); };
  GENS[224] = function (rng) { // 분수의 크기 비교
    var r = retry(rng, function () {
      var b = ri(rng, 2, 12), d = ri(rng, 2, 12); if (b === d) return null;
      var a = ri(rng, 1, b - 1), c = ri(rng, 1, d - 1);
      var fa = F(a, b), fc = F(c, d);
      if (sameVal(fa, fc) && rng() < 0.7) return null;
      return [a, b, c, d, fa, fc];
    });
    var a = r[0], b = r[1], c = r[2], d = r[3], fa = r[4], fc = r[5];
    var va = fa.n * fc.d, vc = fc.n * fa.d, sym = va > vc ? '>' : va < vc ? '<' : '=';
    return P('<span class="eq cmp">' + fr(a, b) + BL + fr(c, d) + '</span>', A_sym(sym), a + '/' + b + ' 와 ' + c + '/' + d + ' → 통분하면 ' + (a * d) + '/' + (b * d) + ' ' + sym + ' ' + (c * b) + '/' + (d * b));
  };
  GENS[238] = function (rng) { // 분수를 소수로 나타내기
    var dens = [2, 4, 5, 8, 10, 20, 25, 40, 50, 100, 200, 250, 500, 1000, 16, 80];
    var d = pick(rng, dens), mode = ri(rng, 1, 3), f;
    if (mode === 1) { var n = ri(rng, 1, d - 1); f = F(n, d); return numP(E(n + '/' + d + ' = □'), f, 'dec', n + ' ÷ ' + d + ' = ' + fToDec(f)); }
    if (mode === 2) { var w = ri(rng, 1, 9), n2 = ri(rng, 1, d - 1); f = F(w * d + n2, d); return numP(E(w + '_' + n2 + '/' + d + ' = □'), f, 'dec', (w * d + n2) + ' ÷ ' + d + ' = ' + fToDec(f)); }
    var k = ri(rng, 1, 9) * d; if (k > 2000) k = d * ri(rng, 1, 3); f = F(k, d);
    return numP(E(k + '/' + d + ' = □'), f, 'dec', k + ' ÷ ' + d + ' = ' + fToDec(f));
  };
  GENS[239] = function (rng) { // 소수를 분수로 나타내기
    var decs = ['0.15', '0.24', '0.35', '0.4', '0.48', '0.6', '0.75', '0.125', '0.375', '0.04', '0.08', '0.64', '1.2', '2.45', '3.6', '4.125', '6.528', '0.375', '2.08', '5.05'];
    var s = pick(rng, decs), f = parseDec(s);
    return numP(E(s + ' = □'), f, 'mixed', s + ' = ' + f.n + '/' + f.d + (f.d === 1 ? '' : ' → ' + fStr(f)));
  };
  GENS[240] = function (rng) { // 분수와 소수의 비교
    var r = retry(rng, function () {
      var dens = [2, 4, 5, 8, 10, 20, 25, 50, 100]; var d = pick(rng, dens), n = ri(rng, 1, d * 2 - 1);
      var f = F(n, d); var dec = fToDec(f); if (dec === null) return null;
      if (rng() < 0.25) return [n, d, f, dec, F(f.n, f.d)];
      var fd = parseDec(dec), delta = ri(rng, -3, 3); if (delta === 0) delta = 1;
      var dec2 = fAdd(fd, F(delta, Math.pow(10, Math.floor(rng() * 2) + 1)));
      var s2 = fToDec(dec2); if (s2 === null || dec2.n <= 0) return null;
      return [n, d, f, s2, dec2];
    });
    var n = r[0], d = r[1], f = r[2], s = r[3], fd = r[4];
    var a = f.n * fd.d, b = fd.n * f.d; var sym = a > b ? '>' : a < b ? '<' : '=';
    return P('<span class="eq cmp">' + fr(n, d) + BL + '<span class="numtxt">' + s + '</span></span>', A_sym(sym), n + '/' + d + ' = ' + fToDec(f) + ' → ' + sym + ' ' + s);
  };
  function fracPair(rng, mode) {
    return retry(rng, function () {
      var b = ri(rng, 2, 12), d = ri(rng, 2, 12);
      if (mode === 'add' || mode === 'sub') { if (b === d) return null; }
      if ((mode === 'add' || mode === 'sub') && b > 3 && d % b === 0 && rng() < 0.5) return null;
      if (mode === 'add') { var a = ri(rng, 1, b - 1), c = ri(rng, 1, d - 1); return [a, b, c, d, F(a * d + c * b, b * d)]; }
      if (mode === 'sub') { var a2 = ri(rng, 1, b - 1), c2 = ri(rng, 1, d - 1); var v = F(a2 * d - c2 * b, b * d); if (v.n <= 0) return null; return [a2, b, c2, d, v]; }
      if (mode === 'madd') { var w1 = ri(rng, 1, 5), w2 = ri(rng, 1, 5), n1 = ri(rng, 1, b - 1), n2 = ri(rng, 1, d - 1); var frv = fAdd(F(n1, b), F(n2, d)); if (frv.n >= frv.d) return null; return [w1, n1, b, w2, n2, d, fAdd(fAdd(F(w1), F(w2)), frv)]; }
      if (mode === 'maddc') { var w12 = ri(rng, 1, 5), w22 = ri(rng, 1, 5), n12 = ri(rng, 1, b - 1), n22 = ri(rng, 1, d - 1); var frv2 = fAdd(F(n12, b), F(n22, d)); if (frv2.n < frv2.d) return null; return [w12, n12, b, w22, n22, d, fAdd(fAdd(F(w12), F(w22)), frv2)]; }
      if (mode === 'msub') { var w13 = ri(rng, 2, 6), w23 = ri(rng, 1, w13 - 1), n13 = ri(rng, 1, b - 1), n23 = ri(rng, 1, d - 1); var a1 = F(n13, b), a2 = F(n23, d); if (a1.n * a2.d < a2.n * a1.d) return null; return [w13, n13, b, w23, n23, d, fSub(F(w13 - w23), fSub(a1, a2))]; }
      var w14 = ri(rng, 2, 6), w24 = ri(rng, 1, w14 - 1), n14 = ri(rng, 1, b - 1), n24 = ri(rng, 1, d - 1); var x1 = F(n14, b), x2 = F(n24, d); if (x1.n * x2.d >= x2.n * x1.d) return null; return [w14, n14, b, w24, n24, d, fSub(F(w14 - w24), fSub(x1, x2))];
    });
  }
  GENS[225] = function (rng) { var r = fracPair(rng, 'add'); return numP(E(r[0] + '/' + r[1] + ' + ' + r[2] + '/' + r[3] + ' = □'), r[4], 'mixed', r[0] + '/' + r[1] + ' + ' + r[2] + '/' + r[3] + ' = ' + (r[0] * r[3]) + '/' + (r[1] * r[3]) + ' + ' + (r[2] * r[1]) + '/' + (r[1] * r[3]) + ' = ' + fStr(r[4])); };
  GENS[228] = function (rng) { var r = fracPair(rng, 'sub'); return numP(E(r[0] + '/' + r[1] + ' - ' + r[2] + '/' + r[3] + ' = □'), r[4], 'mixed', r[0] + '/' + r[1] + ' − ' + r[2] + '/' + r[3] + ' = ' + fStr(r[4])); };
  GENS[226] = function (rng) { var r = fracPair(rng, 'madd'); return numP(E(r[0] + '_' + r[1] + '/' + r[2] + ' + ' + r[3] + '_' + r[4] + '/' + r[5] + ' = □'), r[6], 'mixed', '분수 부분을 먼저 더하면 ' + fStr(fAdd(F(r[1], r[2]), F(r[4], r[5]))) + ' → ' + fStr(r[6])); };
  GENS[227] = function (rng) { var r = fracPair(rng, 'maddc'); return numP(E(r[0] + '_' + r[1] + '/' + r[2] + ' + ' + r[3] + '_' + r[4] + '/' + r[5] + ' = □'), r[6], 'mixed', '분수 부분의 합이 1보다 커서 받아올림 → ' + fStr(r[6])); };
  GENS[230] = function (rng) { var r = fracPair(rng, 'msub'); return numP(E(r[0] + '_' + r[1] + '/' + r[2] + ' - ' + r[3] + '_' + r[4] + '/' + r[5] + ' = □'), r[6], 'mixed', '받아내림 없이 계산 → ' + fStr(r[6])); };
  GENS[231] = function (rng) { var r = fracPair(rng, 'msubb'); return numP(E(r[0] + '_' + r[1] + '/' + r[2] + ' - ' + r[3] + '_' + r[4] + '/' + r[5] + ' = □'), r[6], 'mixed', '분수 부분에서 받아내림 → ' + fStr(r[6])); };

  // ================= 5학년 2학기: 분수/소수 곱셈 =================
  function decStr(ip, fpLen, rng, forceNonZeroFirst) {
    var max = Math.pow(10, fpLen) - 1; var fp = ri(rng, fpLen ? (forceNonZeroFirst ? Math.max(1, Math.floor(max / 10)) : 1) : 0, max);
    if (!fpLen) return String(ip);
    var s = String(fp); while (s.length < fpLen) s = '0' + s;
    return ip + '.' + s;
  }
  function mulFracP(expr, sol) {
    var f = evalFracExpr(expr); if (!f) return null;
    return numP(E(expr + ' = □'), f, 'mixed', sol || (expr + ' = ' + fStr(f)));
  }
  GENS[232] = function (rng) { var d = ri(rng, 2, 12), n = ri(rng, 1, d - 1), k = ri(rng, 2, 9); return mulFracP(n + '/' + d + ' × ' + k, n + '/' + d + ' × ' + k + ' = ' + fStr(fMul(F(n, d), F(k)))); };
  GENS[233] = function (rng) { var d = ri(rng, 2, 12), n = ri(rng, 1, d - 1), k = ri(rng, 2, 9); return mulFracP(k + ' × ' + n + '/' + d); };
  GENS[234] = function (rng) { var b = ri(rng, 2, 9), d = ri(rng, 2, 9), a = ri(rng, 1, b - 1), c = ri(rng, 1, d - 1); return mulFracP(a + '/' + b + ' × ' + c + '/' + d); };
  GENS[235] = function (rng) { var w1 = ri(rng, 1, 4), w2 = ri(rng, 1, 4), b = ri(rng, 2, 8), d = ri(rng, 2, 8), a = ri(rng, 1, b - 1), c = ri(rng, 1, d - 1); return mulFracP(w1 + '_' + a + '/' + b + ' × ' + w2 + '_' + c + '/' + d); };
  GENS[236] = function (rng) { var p = []; for (var i = 0; i < 3; i++) { var d = ri(rng, 2, 9), a = ri(rng, 1, d - 1); p.push(a + '/' + d); } return mulFracP(p.join(' × ')); };
  GENS[237] = function (rng) {
    var p = [];
    for (var i = 0; i < 3; i++) {
      var t = ri(rng, 1, 3);
      if (t === 1) p.push(String(ri(rng, 2, 9)));
      else if (t === 2) { var w = ri(rng, 1, 4), d = ri(rng, 2, 7), a = ri(rng, 1, d - 1); p.push(w + '_' + a + '/' + d); }
      else { var d2 = ri(rng, 2, 9), a2 = ri(rng, 1, d2 - 1); p.push(a2 + '/' + d2); }
    }
    if (!p.some(function (x) { return /_/.test(x); })) p[0] = ri(rng, 1, 4) + '_' + ri(rng, 1, 3) + '/' + ri(rng, 4, 7);
    return mulFracP(p.join(' × '));
  };
  GENS[243] = function (rng) { var a = decStr(0, 1, rng, true), b = ri(rng, 2, 9); if (rng() < 0.4) a = String(ri(rng, 1, 9)) + '.' + ri(rng, 1, 9); return mulFracP(a + ' × ' + b); };
  GENS[244] = function (rng) { var zeros = ri(rng, 1, 3), last = ri(rng, 1, 9), a = '0.' + new Array(zeros + 1).join('0') + last, b = ri(rng, 2, 9); return mulFracP(a + ' × ' + b, a + ' × ' + b + ' = ' + fToDec(evalFracExpr(a + ' × ' + b))); };
  GENS[246] = function (rng) { var a = decStr(ri(rng, 0, 9), ri(rng, 1, 2), rng, true), b = decStr(ri(rng, 0, 9), ri(rng, 1, 2), rng, true); return mulFracP(a + ' × ' + b); };
  GENS[247] = function (rng) { var a = decStr(ri(rng, 0, 9), 1, rng, true), b = decStr(ri(rng, 0, 9), 1, rng, true), c = decStr(ri(rng, 0, 9), 1, rng, true); return mulFracP(a + ' × ' + b + ' × ' + c); };

  // ================= 6학년 1학기: 분수/소수 나눗셈, 비와 비율 =================
  GENS[241] = function (rng) { var d = ri(rng, 2, 12), n = ri(rng, 1, d * 2 - 1), k = ri(rng, 2, 9); return mulFracP(n + '/' + d + ' ÷ ' + k); };
  GENS[242] = function (rng) {
    return retry(rng, function () {
      var d = ri(rng, 2, 9), n = ri(rng, 1, d * 2 - 1), c = ri(rng, 2, 9), e = ri(rng, 2, 9);
      var ex = n + '/' + d + ' ÷ ' + c + ' × ' + e, f = evalFracExpr(ex); if (!f) return null;
      return mulFracP(ex);
    });
  };
  GENS[248] = function (rng) { // 소수 ÷ 자연수
    var d = ri(rng, 2, 9), qn = ri(rng, 11, 99), qf = F(qn, 10), a = fToDec(fMul(qf, F(d))); if (a === null) return null;
    return numP(E(a + ' ÷ ' + d + ' = □'), qf, 'dec', a + ' ÷ ' + d + ' = ' + fToDec(qf));
  };
  GENS[249] = function (rng) { // 소수 ÷ 자연수 (0 내려 계산)
    return retry(rng, function () {
      var d = pick(rng, [2, 4, 5, 6, 8]), qn = ri(rng, 101, 999); if (qn % 10 === 0) return null;
      var qf = F(qn, 100), a = fToDec(fMul(qf, F(d)));
      if (a === null || a.indexOf('.') < 0) return null;
      return numP(E(a + ' ÷ ' + d + ' = □'), qf, 'dec', a + ' ÷ ' + d + ' = ' + fToDec(qf) + ' (끝자리 아래에 0을 내려 계산)');
    });
  };
  GENS[250] = function (rng) { // 자연수 ÷ 자연수
    var d = pick(rng, [2, 4, 5, 8, 10, 16, 20, 25, 40, 50]), a = ri(rng, 12, 99); var f = F(a, d);
    return numP(E(a + ' ÷ ' + d + ' = □'), f, 'dec', a + ' ÷ ' + d + ' = ' + fToDec(f));
  };
  GENS[251] = function (rng) { // 자연수 ÷ 자연수 (반올림 소수 첫째 자리)
    return retry(rng, function () { var a = ri(rng, 3, 99), b = ri(rng, 2, 25); if (a % b === 0) return null; var v = Math.floor(a / b * 10 + 0.5) / 10; return numP(E(a + ' ÷ ' + b + ' = □') + '<span class="hintline">몫을 반올림하여 소수 첫째 자리까지 나타내세요</span>', F(Math.round(v * 10), 10), 'dec', a + ' ÷ ' + b + ' = ' + (a / b).toFixed(4) + '… → 반올림 ' + v.toFixed(1)); });
  };
  GENS[259] = function (rng) { // 비와 비율 표 (한 칸만 빈칸)
    var y = pick(rng, [2, 4, 5, 8, 10, 16, 20, 25, 40, 50]), x = ri(rng, 1, 99);
    if (x === y) x += 1;
    var cols = ['비', '기준량', '비교량', '분수(비율)', '소수(비율)'];
    var bi = ri(rng, 0, 4);
    var sentence = pick(rng, [x + ' 대 ' + y, y + '에 대한 ' + x + '의 비']);
    var ratio = x + ' : ' + y, base = String(y), comp = String(x), frv = F(x, y), decv = fToDec(frv);
    var vals = [ratio, base, comp, 'FRAC', decv];
    var ans, ansHtml, check;
    if (bi === 0) { ans = A_ratio([F(x), F(y)], ratio); ansHtml = ratio; }
    else if (bi === 1) { ans = A_num(F(y), base); ansHtml = base; }
    else if (bi === 2) { ans = A_num(F(x), comp); ansHtml = comp; }
    else if (bi === 3) { ans = A_num(frv, dispFrac(frv)); ansHtml = dispFrac(frv); }
    else { ans = A_num(frv, decv); ansHtml = decv; }
    var cells = '';
    for (var i = 0; i < 5; i++) {
      var v = vals[i];
      if (i === bi) cells += '<td class="bcell">' + BL + '</td>';
      else if (i === 3) cells += '<td>' + dispFrac(frv) + '</td>';
      else cells += '<td>' + v + '</td>';
    }
    var head = '<tr><th class="snt"></th>' + cols.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr>';
    var body = '<tr><td class="snt">' + sentence + '</td>' + cells + '</tr>';
    var html = '<table class="ratiotable">' + head + body + '</table>';
    var solTxt = sentence + ' → 비 ' + ratio + ', 기준량 ' + y + ', 비교량 ' + x + ', 비율 ' + fStr(frv) + ' = ' + decv;
    return P(html, ans, solTxt);
  };
  GENS[260] = function (rng) { // 백분율과 할푼리
    var mode = rng() < 0.55 ? 'pct' : 'hal';
    if (mode === 'pct') {
      if (rng() < 0.5) { var b = pick(rng, [4, 5, 8, 10, 20, 25, 50]), a = ri(rng, 1, b - 1); var p = Math.round(a / b * 100); return PnumPct(a + '/' + b, p); }
      var v = ri(rng, 1, 99) / 100; return PnumPct(String(v), Math.round(v * 100));
    }
    var h = ri(rng, 1, 9), pn = ri(rng, 0, 9), rn = ri(rng, 0, 9), digits = h * 100 + pn * 10 + rn;
    var g = gcd(digits, 1000), num = digits / g, den = 1000 / g;
    var ansHtml = '';
    [h, pn, rn].forEach(function (c, i) { if (c !== 0) ansHtml += c + ['할', '푼', '리'][i] + ' '; });
    ansHtml = ansHtml.trim();
    var html = E(num + '/' + den + ' = □') + '<span class="hintline">할푼리로 나타내면? (숫자만: 4할 6푼 2리 → 462)</span>';
    return P(html, A_num(F(digits), String(digits)), num + '/' + den + ' = ' + (digits / 1000) + ' → ' + ansHtml);
  };
  function PnumPct(source, pct) {
    var html = E(source + ' × 100 = □') + '<span class="hintline">백분율(%)로 나타내면? (숫자만 쓰세요)</span>';
    return P(html, A_num(F(pct), pct + '%'), source + ' → ' + pct + '%');
  }

  // ================= 6학년 2학기: 분수·소수 나눗셈, 비례식과 비례배분 =================
  GENS[252] = function (rng) { // 분수의 나눗셈 <1> 자연수 ÷ 단위분수
    var k = ri(rng, 2, 9), d = ri(rng, 2, 9);
    return numP(E(k + ' ÷ 1/' + d + ' = □'), F(k * d), 'mixed', k + ' ÷ 1/' + d + ' = ' + k + ' × ' + d + ' = ' + (k * d));
  };
  GENS[253] = function (rng) { var b = ri(rng, 2, 9), d = ri(rng, 2, 9), a = ri(rng, 1, b - 1), c = ri(rng, 1, d - 1); return mulFracP(a + '/' + b + ' ÷ ' + c + '/' + d); };
  GENS[254] = function (rng) { var w1 = ri(rng, 1, 5), w2 = ri(rng, 1, 4), b = ri(rng, 2, 8), d = ri(rng, 2, 8), a = ri(rng, 1, b - 1), c = ri(rng, 1, d - 1); return mulFracP(w1 + '_' + a + '/' + b + ' ÷ ' + w2 + '_' + c + '/' + d); };
  GENS[255] = function (rng) { // 소수 한 자리 ÷ 소수 한 자리
    var r = retry(rng, function () { var dn = ri(rng, 11, 49); if (dn % 10 === 0) return null; var dv = F(dn, 10), q = ri(rng, 2, 9); var a = fToDec(fMul(dv, F(q))); if (!a || a.indexOf('.') < 0) return null; return [a, fToDec(dv), q]; });
    return numP(E(r[0] + ' ÷ ' + r[1] + ' = □'), F(r[2]), 'dec', r[0] + ' ÷ ' + r[1] + ' = ' + r[2]);
  };
  GENS[256] = function (rng) { // 소수 두 자리 ÷ 소수 두 자리
    var r = retry(rng, function () { var dn = ri(rng, 105, 499); if (dn % 10 === 0) return null; var dv = F(dn, 100), q = ri(rng, 2, 9); var a = fToDec(fMul(dv, F(q))); if (!a || a.split('.')[1] === undefined || a.split('.')[1].length !== 2) return null; return [a, fToDec(dv), q]; });
    return numP(E(r[0] + ' ÷ ' + r[1] + ' = □'), F(r[2]), 'dec', r[0] + ' ÷ ' + r[1] + ' = ' + r[2]);
  };
  GENS[257] = function (rng) { // 자릿수가 다른 두 소수의 나눗셈
    var r = retry(rng, function () { var dn = ri(rng, 2, 9), qn = ri(rng, 11, 49); var dv = F(dn, 10), q = F(qn, 10); var a = fToDec(fMul(dv, q)); if (!a || a.indexOf('.') < 0) return null; return [a, fToDec(dv), q]; });
    return numP(E(r[0] + ' ÷ ' + r[1] + ' = □'), r[2], 'dec', r[0] + ' ÷ ' + r[1] + ' = ' + fToDec(r[2]));
  };
  GENS[258] = function (rng) { // 자연수 ÷ 소수
    var r = retry(rng, function () { var dn = ri(rng, 12, 98); if (dn % 10 === 0) return null; var g = gcd(dn, 10), step = 10 / g; var q = step * ri(rng, 1, Math.floor(30 / step)); if (q < 2) return null; var a = dn * q / 10; if (!Number.isInteger(a)) return null; return [a, dn / 10, q]; });
    return numP(E(r[0] + ' ÷ ' + r[1] + ' = □'), F(r[2]), 'dec', r[0] + ' ÷ ' + r[1] + ' = ' + r[2]);
  };
  GENS[261] = function (rng) { // 소수의 나눗셈에서 나머지 구하기
    var r = retry(rng, function () {
      var dn = ri(rng, 105, 480), dv = F(dn, 100), q = ri(rng, 3, 20), rn = ri(rng, 1, dn - 1);
      var a = fAdd(fMul(dv, F(q)), F(rn, 100)), sa = fToDec(a), sv = fToDec(dv), sr = fToDec(F(rn, 100));
      if (!sa || !sv || !sr || sv.indexOf('.') < 0 || sa.split('.')[1] === undefined || sa.split('.')[1].length !== 2) return null;
      if (sr.split('.')[1] && sr.split('.')[1].length > 2) return null;
      return [sa, sv, q, sr];
    });
    var html = E(r[0] + ' ÷ ' + r[1] + ' = □') + '<span class="hintline">몫을 자연수 부분까지 구하고 나머지를 쓰세요 (몫 ⋯ 나머지)</span>';
    return P(html, A_rem(F(r[2]), parseDec(r[3]), r[2] + ' ⋯ ' + r[3]), r[0] + ' ÷ ' + r[1] + ' = ' + r[2] + ' ⋯ ' + r[3]);
  };
  function fracToMathStr(f) {
    if (f.d === 1) return String(f.n);
    if (f.n > f.d) { var w = Math.floor(f.n / f.d), r = f.n % f.d; return r ? w + '_' + r + '/' + f.d : String(w); }
    return f.n + '/' + f.d;
  }
  GENS[271] = function (rng) { // 소수 ÷ 분수 (분수로 고쳐 계산)
    var frs = ['1_1/10', '1/2', '1/4', '3/4', '2/5', '3/5', '1/5', '1_1/4', '1_3/5', '2_1/2', '7/10', '9/10'];
    var dec = decStr(ri(rng, 0, 9), pick(rng, [1, 2]), rng, true); var fs = pick(rng, frs);
    var ex = dec + ' ÷ ' + fs, f = evalFracExpr(ex); if (!f) return null;
    return numP(E(ex + ' = □'), f, 'mixed', dec + ' = ' + fStr(parseNum(dec)) + ' 로 고쳐 계산 → ' + fStr(f));
  };
  GENS[272] = function (rng) { // 소수 ÷ 분수 (소수로 고쳐 계산)
    var qs = [0.5, 0.25, 0.8, 1.2, 1.5, 2.5, 0.4, 0.6, 3, 4, 2, 0.2, 0.125, 0.05, 0.3125, 6];
    var r = retry(rng, function () {
      var dn = ri(rng, 105, 899), dv = F(dn, 100); if (dv.d !== 100 && !(dv.d * 10 === 100 || dv.d === 50)) { /* keep */ }
      var q = pick(rng, qs); var a = fMul(dv, F(Math.round(q * 10000), 10000));
      var sa = fToDec(a); if (!sa || sa.split('.')[1] && sa.split('.')[1].length > 4) return null;
      return [sa, dv, q];
    });
    // q as decimal rational exact according to its decimals
    var qStr = String(r[2]); var qf = parseDec(qStr);
    var dv = r[1]; if (dv.n > dv.d) { var html = E(r[0] + ' ÷ ' + fracToMathStr(dv) + ' = □'); } else html = E(r[0] + ' ÷ ' + fracToMathStr(dv) + ' = □');
    return numP(html, qf, 'dec', fracToMathStr(dv) + ' = ' + fToDec(dv) + ' → ' + r[0] + ' ÷ ' + fToDec(dv) + ' = ' + qStr);
  };
  GENS[273] = function (rng) { // 분수 ÷ 소수 (분수로 고쳐 계산)
    var frs = ['2_1/4', '1/4', '3/5', '1_1/2', '2/3', '5/8', '1_3/4'];
    var dec = decStr(ri(rng, 1, 9), pick(rng, [1, 2]), rng, true); if (parseDec(dec).n <= 0) return null;
    var ex = pick(rng, frs) + ' ÷ ' + dec, f = evalFracExpr(ex); if (!f) return null;
    return numP(E(ex + ' = □'), f, 'mixed', dec + ' = ' + fStr(parseDec(dec)) + ' 로 고쳐 계산 → ' + fStr(f));
  };
  GENS[274] = function (rng) { // 분수 ÷ 소수 (소수로 고쳐 계산)
    var fs = ['19/50', '1/2', '21/25', '3/4', '3/5', '1_1/8', '7/20', '1/4', '9/20', '2_3/8', '11/25'];
    var qs = [0.25, 0.5, 0.8, 1.2, 2.5, 4, 10, 0.2, 1.5, 5, 0.4, 2];
    var r = retry(rng, function () {
      var f = evalFracExpr(pick(rng, fs)); if (!f) return null;
      var q = pick(rng, qs); var dv = fDiv(f, F(Math.round(q * 1000), 1000)); var sd = fToDec(dv);
      if (!sd || (sd.split('.')[1] && sd.split('.')[1].length > 2)) return null;
      if (sd.indexOf('.') < 0) return null;
      return [f, q, sd];
    });
    var qStr = String(r[1]);
    return numP(E(fracToMathStr(r[0]) + ' ÷ ' + r[2] + ' = □'), parseDec(qStr), 'dec', fracToMathStr(r[0]) + ' = ' + fToDec(r[0]) + ' → ' + fToDec(r[0]) + ' ÷ ' + r[2] + ' = ' + qStr);
  };
  // --- 분수와 소수의 혼합 계산 ---
  var MIX_FR = ['1/2', '2/3', '3/4', '1/4', '2/5', '3/5', '4/5', '1/8', '3/8', '5/8', '1/5', '3/10', '7/10', '1_1/2', '2_1/4', '1_1/4', '3_1/2', '1_2/3'];
  var MIX_DEC = ['0.2', '0.3', '0.4', '0.5', '0.6', '0.75', '0.25', '1.2', '1.5', '2.4', '0.8', '3.5', '0.05', '1.8'];
  function mixedCalcP(rng, nOps) {
    return retry(rng, function () {
      var a = pick(rng, rng() < 0.5 ? MIX_FR : MIX_DEC), b = pick(rng, rng() < 0.5 ? MIX_FR : MIX_DEC), c = pick(rng, rng() < 0.6 ? MIX_FR : MIX_DEC);
      var d = pick(rng, MIX_FR), e = pick(rng, MIX_DEC), ex;
      if (nOps <= 3) {
        var t = ri(rng, 1, 5);
        if (t === 1) ex = pick(rng, MIX_DEC) + ' × ' + pick(rng, MIX_FR) + ' ÷ ' + pick(rng, MIX_FR);
        else if (t === 2) ex = pick(rng, MIX_FR) + ' ÷ (' + pick(rng, MIX_DEC) + ' × ' + pick(rng, MIX_FR) + ')';
        else if (t === 3) ex = pick(rng, MIX_FR) + ' ÷ ' + pick(rng, MIX_FR) + ' - ' + pick(rng, MIX_DEC) + ' × ' + pick(rng, MIX_FR);
        else if (t === 4) ex = pick(rng, MIX_FR) + ' + ' + pick(rng, MIX_DEC) + ' × ' + pick(rng, MIX_FR);
        else ex = pick(rng, MIX_DEC) + ' + ' + pick(rng, MIX_FR) + ' × ' + pick(rng, MIX_FR);
      } else {
        var t2 = ri(rng, 1, 4);
        if (t2 === 1) ex = pick(rng, MIX_DEC) + ' ÷ (' + pick(rng, MIX_FR) + ' - ' + pick(rng, MIX_DEC) + ') × ' + pick(rng, MIX_FR) + ' + ' + pick(rng, MIX_DEC);
        else if (t2 === 2) ex = pick(rng, MIX_FR) + ' ÷ (' + pick(rng, MIX_FR) + ' × ' + pick(rng, MIX_DEC) + ' - ' + pick(rng, MIX_FR) + ') - ' + pick(rng, MIX_FR);
        else if (t2 === 3) ex = pick(rng, MIX_DEC) + ' + ' + pick(rng, MIX_FR) + ' ÷ ' + pick(rng, MIX_FR) + ' × 0.5 - ' + ri(rng, 1, 2);
        else ex = pick(rng, MIX_DEC) + ' × ' + pick(rng, MIX_FR) + ' + ' + pick(rng, MIX_DEC) + ' ÷ ' + pick(rng, MIX_FR) + ' - ' + pick(rng, MIX_FR);
      }
      var f = evalFracExpr(ex); if (!f || f.n <= 0 || f.d > 2000) return null;
      var dec = fToDec(f);
      var html = E(ex + ' = □');
      var ansHtml = dispFrac(f) + (dec && f.d !== 1 ? ' ( = ' + dec + ' )' : '');
      return P(html, A_num(f, ansHtml), ex + ' = ' + fStr(f) + (dec ? ' = ' + dec : ''));
    });
  }
  GENS[275] = function (rng) { return mixedCalcP(rng, 3); };
  GENS[276] = function (rng) { return mixedCalcP(rng, 5); };
  // --- 비례식과 비례배분 ---
  function ratioHtml(items) { return items.map(function (x) { var f = F(x.n, x.d); return f.d === 1 ? String(f.n) : fr(f.n, f.d); }).join(' <b class="colon">:</b> '); }
  GENS[262] = function (rng) { // 가장 작은 자연수의 비로 나타내기
    var r = retry(rng, function () { var g = ri(rng, 2, 12), p = ri(rng, 2, 15), q = ri(rng, 2, 15); if (gcd(p, q) !== 1) return null; var a = g * p, b = g * q; if (a < 12 || a > 200 || b < 12 || b > 200) return null; return [a, b, p, q]; });
    return P(P_ratioHtml(r[0], r[1]), A_ratio([F(r[2]), F(r[3])], r[2] + ' : ' + r[3]), r[0] + ' : ' + r[1] + ' → ' + r[2] + ' : ' + r[3]);
  };
  function P_ratioHtml(a, b) { return '<span class="eq">' + a + ' : ' + b + ' <span class="op">=</span> ' + BL + '</span>'; }
  GENS[263] = function (rng) { // 자연수 비례식에서 □
    var r = retry(rng, function () { var p = ri(rng, 2, 9), q = ri(rng, 2, 9); if (gcd(p, q) !== 1) return null; var m = ri(rng, 2, 12), n = ri(rng, 2, 12); var v = [p * m, q * m, p * n, q * n]; if (Math.max.apply(null, v) > 200) return null; return v; });
    var hide = ri(rng, 0, 3), strs = r.map(String); strs[hide] = '□';
    var html = E(strs[0] + ' : ' + strs[1] + ' = ' + strs[2] + ' : ' + strs[3]);
    return Pn(html, r[hide], r[0] + ' : ' + r[1] + ' = ' + r[2] + ' : ' + r[3] + ' → □ = ' + r[hide]);
  };
  GENS[264] = function (rng) { // 소수가 있는 비례식에서 □
    var r = retry(rng, function () {
      var p = ri(rng, 2, 9), q = ri(rng, 2, 12); if (gcd(p, q) !== 1) return null;
      var lf = pick(rng, [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.01, 0.02, 0.05]), m = ri(rng, 2, 9);
      var L = F(Math.round(lf * 100), 100), v = [fMul(F(p), L), fMul(F(q), L), F(p * m), F(q * m)];
      var ss = v.map(fToDec); if (ss.some(function (x) { return x === null || x.length > 7; })) return null;
      if (!ss.some(function (x) { return x.indexOf('.') >= 0; })) return null;
      if (parseFloat(ss[0]) <= 0 || parseFloat(ss[2]) > 200) return null;
      return { ss: ss, vals: v };
    });
    var hide = ri(rng, 0, 3), strs = r.ss.slice(); strs[hide] = '□';
    var html = E(strs[0] + ' : ' + strs[1] + ' = ' + strs[2] + ' : ' + strs[3]);
    var f = r.vals[hide];
    return numP(html, f, 'dec', r.ss.join(' : ') + ' → □ = ' + r.ss[hide]);
  };
  GENS[265] = function (rng) { // 분수가 있는 비례식에서 □
    var r = retry(rng, function () {
      var p = ri(rng, 1, 5), q = ri(rng, 2, 9); if (gcd(p, q) !== 1) return null;
      var L = ri(rng, 2, 9), t = ri(rng, 1, 6), d = ri(rng, 2, 6);
      var v = [F(p * L), F(q * L), fMul(F(p), F(t, d)), fMul(F(q), F(t, d))];
      if (!v.some(function (x) { return x.d !== 1; })) return null;
      if (v[3].n > 60 || v[2].n > 60) return null;
      return { vals: v, strs: v.map(fracToMathStr) };
    });
    var hide = ri(rng, 0, 3), strs = r.strs.slice(); strs[hide] = '□';
    var html = E(strs[0] + ' : ' + strs[1] + ' = ' + strs[2] + ' : ' + strs[3]);
    return numP(html, r.vals[hide], 'mixed', r.strs.join(' : ') + ' → □ = ' + r.strs[hide]);
  };
  function triRatioHtml(t) { return t.map(String).join(' : '); }
  GENS[266] = function (rng) { // 두 비의 관계를 연비로
    return retry(rng, function () {
      var t = ri(rng, 1, 3), a, b, c, d, scale1, scale2;
      if (t === 1) { a = ri(rng, 1, 9); b = ri(rng, 2, 9); c = ri(rng, 2, 9); d = ri(rng, 2, 9); scale1 = ri(rng, 1, 6); scale2 = ri(rng, 1, 5);
        var A1 = a * scale1, B1 = b * scale1, B2 = c * scale2, C2 = d * scale2;
        // need B1 and B2 consistent: ratio 가:나 = A1:B1, 나:다 = B2:C2 → shared 나 must be same concept; set B1=B2 by using 나:B? Let's build from triple.
      }
      // Build from simplified triple (A,B,C) and two scales
      var A = ri(rng, 1, 7), B = ri(rng, 2, 9), C = ri(rng, 2, 9); if (gcd(gcd(A, B), C) !== 1) return null;
      var k1 = ri(rng, 2, 5), k2 = ri(rng, 2, 5);
      if (t === 1) return { given: ['가 : 나 = ' + (A * k1) + ' : ' + (B * k1), '나 : 다 = ' + (B * k2) + ' : ' + (C * k2)], ans: [A, B, C] };
      if (t === 2) return { given: ['가 : 나 = ' + (A * k1) + ' : ' + (B * k1), '가 : 다 = ' + (A * k2) + ' : ' + (C * k2)], ans: [A, B, C] };
      return { given: ['가 : 다 = ' + (A * k1) + ' : ' + (C * k1), '나 : 다 = ' + (B * k2) + ' : ' + (C * k2)], ans: [A, B, C] };
    });
  };
  GENS[266] = function (rng) { // 두 비의 관계를 연비로 (정리)
    var r = retry(rng, function () {
      var A = ri(rng, 1, 7), B = ri(rng, 2, 9), C = ri(rng, 2, 9); if (gcd(gcd(A, B), C) !== 1) return null;
      var k1 = ri(rng, 2, 5), k2 = ri(rng, 2, 5), t = ri(rng, 1, 3);
      if (t === 1) return { g1: '가 : 나 = ' + (A * k1) + ' : ' + (B * k1), g2: '나 : 다 = ' + (B * k2) + ' : ' + (C * k2), A: A, B: B, C: C };
      if (t === 2) return { g1: '가 : 나 = ' + (A * k1) + ' : ' + (B * k1), g2: '가 : 다 = ' + (A * k2) + ' : ' + (C * k2), A: A, B: B, C: C };
      return { g1: '가 : 다 = ' + (A * k1) + ' : ' + (C * k1), g2: '나 : 다 = ' + (B * k2) + ' : ' + (C * k2), A: A, B: B, C: C };
    });
    var html = '<span class="qline multi"><span class="qtext">' + r.g1 + ' 이고 ' + r.g2 + '이면 가 : 나 : 다 = ?</span>' + BL + '</span>';
    return P(html, A_ratio([F(r.A), F(r.B), F(r.C)], r.A + ' : ' + r.B + ' : ' + r.C), r.g1 + ', ' + r.g2 + ' → 가장 간단한 연비 ' + r.A + ' : ' + r.B + ' : ' + r.C);
  };
  GENS[267] = function (rng) { // 두 비를 연비로 나타낸 것에서 □
    var r = retry(rng, function () {
      var A = ri(rng, 1, 7), B = ri(rng, 2, 8), C = ri(rng, 2, 8); if (gcd(gcd(A, B), C) !== 1) return null;
      var k1 = ri(rng, 2, 5), k2 = ri(rng, 2, 6), t = ri(rng, 1, 3);
      if (t === 1) return { g1: '가 : 나 = ' + (A * k1) + ' : ' + (B * k1), g2: '나 : 다 = ' + (B * k2) + ' : ' + (C * k2), triple: A + ' : ' + B + ' : ' + C, hide: [1, 0, B * k2, C * k2][ri(rng, 2, 3)] === B * k2 ? 2 : 3, A: A, B: B, C: C, k2: k2 };
      if (t === 2) return { g1: '가 : 나 = ' + (A * k1) + ' : ' + (B * k1), g2: '가 : 다 = ' + (A * k2) + ' : ' + (C * k2), triple: A + ' : ' + B + ' : ' + C, hide: 4, A: A, B: B, C: C, k1: k1 };
      return { g1: '가 : 다 = ' + (A * k1) + ' : ' + (C * k1), g2: '나 : 다 = ' + (B * k2) + ' : ' + (C * k2), triple: A + ' : ' + B + ' : ' + C, hide: 5, A: A, B: B, C: C, k1: k1 };
    });
    // simpler consistent approach: generate with shared variable second ratio hide one of shared-scaled numbers
    var A = r.A, B = r.B, C = r.C, k1 = r.k1 || 2, k2 = r.k2 || 2, t = 1;
    // Rebuild cleanly
    return retry(rng, function () {
      var a = ri(rng, 1, 6), b = ri(rng, 2, 9), c = ri(rng, 2, 9); if (gcd(gcd(a, b), c) !== 1) return null;
      var s1 = ri(rng, 2, 5), s2 = ri(rng, 2, 5);
      var tt = ri(rng, 1, 3), g1, g2, hidden, ansv, htmlStr;
      if (tt === 1) { // 가:나 given, 나:다 hidden
        g1 = '가 : 나 = ' + (a * s1) + ' : ' + (b * s1); g2 = '나 : 다 = ' + (b * s2) + ' : ' + (c * s2);
        if (rng() < 0.5) { hidden = b * s2; g2 = '나 : 다 = □ : ' + (c * s2); } else { hidden = c * s2; g2 = '나 : 다 = ' + (b * s2) + ' : □'; }
      } else if (tt === 2) { // 가:나 given, 가:다 hidden
        g1 = '가 : 나 = ' + (a * s1) + ' : ' + (b * s1); g2 = '가 : 다 = ' + (a * s2) + ' : ' + (c * s2);
        if (rng() < 0.5) { hidden = a * s2; g2 = '가 : 다 = □ : ' + (c * s2); } else { hidden = c * s2; g2 = '가 : 다 = ' + (a * s2) + ' : □'; }
      } else { // 가:다 & 나:다
        g1 = '가 : 다 = ' + (a * s1) + ' : ' + (c * s1); g2 = '나 : 다 = ' + (b * s2) + ' : ' + (c * s2);
        if (rng() < 0.5) { hidden = b * s2; g2 = '나 : 다 = □ : ' + (c * s2); } else { hidden = c * s2; g2 = '나 : 다 = ' + (b * s2) + ' : □'; }
      }
      var html = '<span class="qline multi"><span class="qtext">' + g1 + '<br>' + g2 + '<br>가 : 나 : 다 = ' + a + ' : ' + b + ' : ' + c + '</span>' + BL + '</span>';
      return Pn(html, hidden, g1 + ', ' + g2 + ', 가:나:다 = ' + a + ':' + b + ':' + c + ' → □ = ' + hidden);
    });
  };
  GENS[268] = function (rng) { // 가장 작은 수의 연비로 나타내기
    var r = retry(rng, function () { var g = ri(rng, 2, 9), a = ri(rng, 2, 12), b = ri(rng, 2, 12), c = ri(rng, 2, 12); if (gcd(gcd(a, b), c) !== 1) return null; return [a * g, b * g, c * g, a, b, c]; });
    return P(P_ratioTriple(r[0], r[1], r[2]), A_ratio([F(r[3]), F(r[4]), F(r[5])], r[3] + ' : ' + r[4] + ' : ' + r[5]), r.slice(0, 3).join(' : ') + ' ÷ ' + gcd(gcd(r[0], r[1]), r[2]) + ' → ' + r.slice(3).join(' : '));
  };
  function P_ratioTriple(a, b, c) { return '<span class="eq">' + a + ' : ' + b + ' : ' + c + ' <span class="op">=</span> ' + BL + '</span>'; }
  GENS[269] = function (rng) { // 비례배분
    var r = retry(rng, function () { var a = ri(rng, 2, 12), b = ri(rng, 2, 12); if (gcd(a, b) !== 1 && rng() < 0.5) return null; var k = ri(rng, 2, 12); return [k * (a + b), a, b, k * a, k * b]; });
    var html = '<span class="qline"><span class="qtext">' + r[0] + '을 ' + r[1] + ' : ' + r[2] + '로 비례배분하세요</span>' + BL + '</span><span class="hintline">쉼표로 구분해 두 수를 쓰세요</span>';
    return P(html, A_list([F(r[3]), F(r[4])], r[3] + ', ' + r[4], true), r[1] + ' + ' + r[2] + ' = ' + (r[1] + r[2]) + ', ' + r[0] + ' × ' + r[1] + '/' + (r[1] + r[2]) + ' = ' + r[3] + ', ' + r[0] + ' × ' + r[2] + '/' + (r[1] + r[2]) + ' = ' + r[4]);
  };
  GENS[270] = function (rng) { // 연비로 비례배분
    var r = retry(rng, function () { var a = ri(rng, 1, 8), b = ri(rng, 2, 9), c = ri(rng, 2, 9); if (gcd(gcd(a, b), c) !== 1) return null; var k = ri(rng, 2, 10); return [k * (a + b + c), a, b, c, k * a, k * b, k * c]; });
    var html = '<span class="qline"><span class="qtext">' + r[0] + '을 ' + r[1] + ' : ' + r[2] + ' : ' + r[3] + '로 비례배분하세요</span>' + BL + '</span><span class="hintline">쉼표로 구분해 세 수를 쓰세요</span>';
    return P(html, A_list([F(r[4]), F(r[5]), F(r[6])], r[4] + ', ' + r[5] + ', ' + r[6], true), '비의 합 ' + (r[1] + r[2] + r[3]) + ' → ' + r[4] + ', ' + r[5] + ', ' + r[6]);
  };

  // ================= 답 검사 / 유틸 =================
  function checkAnswer(ans, raw) {
    if (!ans || raw === null || raw === undefined) return false;
    var s = String(raw).trim(); if (!s) return false;
    s = s.replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .replace(/[＜﹤]/g, '<').replace(/[＞﹥]/g, '>').replace(/[＝]/g, '=').replace(/[，]/g, ',')
      .replace(/[：]/g, ':').replace(/[…⋯]/g, '⋯').replace(/\.{3,}/g, '⋯').replace(/[÷]/g, '/').replace(/×|x|X/g, '×').trim();
    try {
      if (ans.k === 'num') { var f = parseNum(s); return f ? sameVal(f, ans.f) : false; }
      if (ans.k === 'rem') {
        var parts = s.split(/⋯|,|\s+/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length; });
        if (parts.length !== 2) return false;
        var q = parseNum(parts[0]), r = parseNum(parts[1]); return q && r && sameVal(q, ans.q) && sameVal(r, ans.r);
      }
      if (ans.k === 'sym') { s = s.replace(/\s+/g, ''); return s === ans.v; }
      if (ans.k === 'list') {
        var arr = parseListNums(s); if (!arr || arr.length !== ans.items.length) return false;
        if (ans.ordered) { for (var i = 0; i < arr.length; i++) if (!sameVal(arr[i], ans.items[i])) return false; return true; }
        return sortedKey(arr) === sortedKey(ans.items);
      }
      if (ans.k === 'ratio') {
        var ps = s.split(/[:,\s]+/).filter(function (x) { return x.length; }); if (ps.length !== ans.items.length) return false;
        for (var j = 0; j < ps.length; j++) { var fj = parseNum(ps[j]); if (!fj || !sameVal(fj, ans.items[j])) return false; }
        return true;
      }
      if (ans.k === 'time') {
        var mm = s.match(/^(\d{1,2})\s*(?::|시|\s|,)\s*(\d{1,2})\s*분?$/); if (mm) return +mm[1] === ans.h && +mm[2] === ans.m;
        var m1 = s.match(/^(\d{1,2})\s*시?$/); if (m1) return +m1[1] === ans.h && ans.m === 0; return false;
      }
      if (ans.k === 'custom') return !!ans.check(s);
    } catch (e) { return false; }
    return false;
  }
  function extraKeys(ans) {
    if (!ans) return [];
    switch (ans.k) {
      case 'num': return ['.', '/', ' '];
      case 'rem': return ['⋯', '.', ' '];
      case 'sym': return ['<', '>', '='];
      case 'list': return [',', '/', ' '];
      case 'ratio': return [':', '/'];
      case 'time': return [':', '시', '분'];
      default: return [];
    }
  }
  function placeholderFor(ans) {
    if (!ans) return '답을 입력하세요';
    switch (ans.k) {
      case 'num': return '/ · . 로 분수·소수 입력';
      case 'rem': return '몫 ⋯ 나머지';
      case 'sym': return '<, >, = 중 하나';
      case 'list': return '쉼표로 구분 (예: 1, 2, 3)';
      case 'ratio': return '예: 9 : 13';
      case 'time': return '예: 6:30';
      default: return '답을 입력하세요';
    }
  }
  function problemKey(p) { return p.html + '||' + (p.ans && p.ans.html); }
  function validateProblem(p) {
    if (!p || typeof p.html !== 'string') return false;
    var m = p.html.match(/<span class="blank[^>]*><\/span>/g);
    if (!m || m.length !== 1) return false;
    if (/NaN|undefined|Infinity/.test(p.html)) return false;
    if (!p.ans || !p.ans.k) return false;
    if (p.ans.html === undefined || p.ans.html === null || /undefined|NaN/.test(String(p.ans.html))) return false;
    return true;
  }
  // 시드 → 10문제 (중복 없이)
  function genWorksheet(stepIdx, seedStr) {
    var gen = GENS[stepIdx];
    if (!gen) throw new Error('no generator for ' + stepIdx);
    var rng = makeRng(String(seedStr) + ':' + stepIdx);
    var out = [], seen = {}, tries = 0;
    while (out.length < 10 && tries < 300) {
      tries++;
      var p;
      try { p = gen(rng); } catch (e) { p = null; }
      if (!validateProblem(p)) { if (tries > 200) throw new Error('invalid problem for ' + stepIdx + ': ' + (p && p.html)); continue; }
      var k = problemKey(p);
      if (seen[k]) continue;
      seen[k] = 1; out.push(p);
    }
    if (out.length < 10) throw new Error('could not generate 10 for ' + stepIdx);
    return out;
  }

  // ---------- 문제지 번호 ----------
  var ALPHA = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  function stepCode(ci) { var n = (ci * 5 + 17) % 1296; return ALPHA[Math.floor(n / 36)] + ALPHA[n % 36]; }
  function decodeStepCode(s) {
    var n = ALPHA.indexOf(s[0]) * 36 + ALPHA.indexOf(s[1]);
    for (var ci = 0; ci < 269; ci++) { if ((ci * 5 + 17) % 1296 === n) return ci; }
    return -1;
  }
  function randChars(n) {
    var out = '';
    if (global.crypto && global.crypto.getRandomValues) { var a = new Uint8Array(n); global.crypto.getRandomValues(a); for (var i = 0; i < n; i++) out += ALPHA[a[i] % 36]; }
    else { for (var j = 0; j < n; j++) out += ALPHA[Math.floor(Math.random() * 36)]; }
    return out;
  }
  function makeCode(ci) { return stepCode(ci) + randChars(5); }
  function parseCode(code) {
    var c = String(code || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    if (c.length !== 7) return null;
    var ci = decodeStepCode(c.slice(0, 2)); if (ci < 0 || ci > 268) return null;
    return { code: c, ci: ci };
  }
  function codeFor(ci, seed5) { return stepCode(ci) + seed5; }

  global.MathDaily = {
    GENS: GENS, genWorksheet: genWorksheet, checkAnswer: checkAnswer, extraKeys: extraKeys, placeholderFor: placeholderFor,
    makeCode: makeCode, wrongCode: codeFor, parseCode: parseCode, withAnswer: withAnswer, parseNum: parseNum, F: F,
    makeRng: makeRng, hashStr: hashStr, stepCode: stepCode, decodeStepCode: decodeStepCode, gcd: gcd, lcm: lcm, divisors: divisors,
    __ld: longDiv
  };
})(typeof window !== 'undefined' ? window : globalThis);
