/* 일일 연산 챌린지 v3 — 문제 생성기 (잠수네 연산 캡처 1~6학년 구성 기준)
   모든 문제는 문제지 번호(시드)로부터 결정적으로 재현된다. 개인정보 0건. */
(function (global) {
  'use strict';

  // ================= 시드 / 난수 =================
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
  function uniqueDigits(rng, n) { return shuffle(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, n); }

  // ================= 유리수 =================
  function F(n, d) { if (d === undefined) d = 1; if (d < 0) { n = -n; d = -d; } var g = gcd(n, d); return { n: n / g, d: d / g }; }
  function fAdd(a, b) { return F(a.n * b.d + b.n * a.d, a.d * b.d); }
  function fSub(a, b) { return F(a.n * b.d - b.n * a.d, a.d * b.d); }
  function fMul(a, b) { return F(a.n * b.n, a.d * b.d); }
  function fDiv(a, b) { return F(a.n * b.d, a.d * b.n); }
  function fEq(a, b) { return a.n === b.n && a.d === b.d; }
  function fToDec(a) {
    var d = a.d, c2 = 0, c5 = 0;
    while (d % 2 === 0) { d /= 2; c2++; }
    while (d % 5 === 0) { d /= 5; c5++; }
    if (d !== 1) return null;
    var p = Math.max(c2, c5), N = a.n * Math.pow(10, p) / a.d;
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
  function decPlace(s) { var p = String(s).split('.'); return p[1] ? p[1].length : 0; }

  function parseDec(s) {
    var neg = s[0] === '-'; if (neg) s = s.slice(1);
    var p = s.split('.'), ip = p[0] || '0', fp = p[1] || '';
    var d = Math.pow(10, fp.length), n = parseInt(ip + fp, 10) || 0;
    return F(neg ? -n : n, d);
  }
  function parseNum(raw) {
    if (raw === null || raw === undefined) return null;
    var s = String(raw).trim().replace(/[，]/g, ',').replace(/＋/g, '+');
    if (!s) return null;
    var m = s.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
    if (m) { if (+m[3] === 0) return null; return fAdd(F(+m[1]), F(+m[2], +m[3])); }
    m = s.match(/^(\d+)\s*\/\s*(\d+)$/);
    if (m) { if (+m[2] === 0) return null; return F(+m[1], +m[2]); }
    if (/^\d+(?:\.\d+)?$/.test(s)) return parseDec(s);
    if (/^\.\d+$/.test(s)) return parseDec('0' + s);
    return null;
  }
  function sameVal(a, b) { return a && b && a.n === b.n && a.d === b.d; }

  // ================= HTML 조각 =================
  var BL = '<span class="blank ansblank"></span>';
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fr(n, d) { return '<span class="fr"><span class="fn">' + n + '</span><span class="fd">' + d + '</span></span>'; }
  function mix(w, n, d) { return '<span class="mx"><span class="mi">' + w + '</span>' + fr(n, d) + '</span>'; }
  function frac(f) { // 유리수 → HTML (대분수 자동)
    if (f.d === 1) return String(f.n);
    if (f.n < 0) return '−' + frac(F(-f.n, f.d));
    if (f.n < f.d) return fr(f.n, f.d);
    var w = Math.floor(f.n / f.d), r = f.n % f.d;
    return r === 0 ? String(w) : mix(w, r, f.d);
  }
  function fracImp(f) { return f.d === 1 ? String(f.n) : fr(f.n, f.d); }

  var TOKRE = /\d+_\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?|[×÷+\-(){}□=⋯<>:]/g;
  function renderExpr(expr) {
    var out = '', m, last = 0, s = String(expr);
    TOKRE.lastIndex = 0;
    while ((m = TOKRE.exec(s))) {
      if (m.index > last) out += esc(s.slice(last, m.index));
      last = m.index + m[0].length;
      var t = m[0];
      if (t === '□') {
        // '=' 뒤 식 맨 끝의 최종 답 자리만 네모 없이 깨끗하게, 식 중간·앞의 빈칸은 □ 네모로 그린다.
        var before = s.slice(0, m.index).replace(/\s+$/, '');
        var after = s.slice(m.index + 1).trim();
        out += (before.slice(-1) === '=' && after === '') ? '<span class="blank ansblank"></span>' : '<span class="blank qblank"></span>';
      }
      else if (/^\d+_\d+\/\d+$/.test(t)) { var p = t.split('_'), q = p[1].split('/'); out += mix(p[0], q[0], q[1]); }
      else if (/^\d+\/\d+$/.test(t)) { var q2 = t.split('/'); out += fr(q2[0], q2[1]); }
      else if (t === '-') out += '<span class="op">−</span>';
      else if (t === '*' || t === '×') out += '<span class="op">×</span>';
      else if (t === '÷') out += '<span class="op">÷</span>';
      else if (t === '+' || t === '=' || t === '<' || t === '>' || t === '⋯' || t === ':') out += '<span class="op">' + t + '</span>';
      else if (t === '(' || t === ')' || t === '{' || t === '}') out += '<span class="pr">' + t + '</span>';
      else out += esc(t);
    }
    if (last < s.length) out += esc(s.slice(last));
    return out;
  }
  function E(s) { return '<span class="eq">' + renderExpr(s) + '</span>'; }
  function QT(s) { return '<span class="qtext">' + s + '</span>'; }
  // 화살표 문제 공용 틀 (v3.5): 위 연한 카드에 주어진 식 → 가운데 굵은 ↓ → 아래에 채울 식(1~2줄)
  // 두 줄은 .arows 그리드(화살표 열 + 식 열)로 묶어 → 와 식 기호가 세로로 나란히 정렬된다.
  // v3.11: noRowArrow=true이면 아래 줄 앞의 → 화살표를 빼고(↓는 유지) 식만 가운데 정렬한다 (3-1-3-1·2·3).
  function arrowFig(topStr, rowStrs, noRowArrow) {
    var rows = rowStrs.map(function (s) {
      return (noRowArrow ? '' : '<span class="ar">→</span>') + '<span class="aeq">' + renderExpr(s) + '</span>';
    }).join('');
    return '<span class="arrowfig"><span class="atop">' + E(topStr) + '</span>' +
      '<span class="adown" aria-hidden="true">↓</span>' +
      '<span class="arows' + (noRowArrow ? ' noar' : '') + '">' + rows + '</span></span>';
  }

  // ---------- 세로셈 (자릿수 점선 격자) ----------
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
  /* 세로셈: 자릿수 칸(점선 격자)을 깔고 계산선 + 답 자리 */
  function vArith(a, b, op, resultLen) {
    a = String(a); b = String(b);
    var ap = a.split('.'), bp = b.split('.');
    var d = Math.max((ap[1] || '').length, (bp[1] || '').length);
    if (d > 0) { a = padRight(ap[0] + '.' + (ap[1] || ''), ap[0].length + 1 + d); b = padRight(bp[0] + '.' + (bp[1] || ''), bp[0].length + 1 + d); }
    var w = Math.max(a.length, b.length) + 1;
    var arow = '<div class="vr">' + vChars(padLeft(a, w)) + '</div>';
    var brow = '<div class="vr"><span class="vc op">' + op + '</span>' + vChars(padLeft(b, w - 1)) + '</div>';
    var rl = resultLen || w;
    var res = '<div class="vr res"><span class="vc op"></span><span class="blank ansblank vblank" style="min-width:calc(' + rl + ' * 1.28em)"></span></div>';
    return '<span class="vert' + (d > 0 ? ' decvert' : '') + '">' + arow + brow + '<div class="vline"></div>' + res + '</span>';
  }
  /* 1학년 세로셈: 점선 격자 칸 (연산칸 | 십의 자리 | 일의 자리) + 받아쓸 답 칸 2개 */
  function vArithG1(a, b, op) {
    a = String(a); b = String(b);
    function dg(s) { return [s.length > 1 ? s[s.length - 2] : '', s[s.length - 1]]; }
    var A = dg(a), B = dg(b);
    var rows =
      '<div class="v1r"><span class="v1c op"></span><span class="v1c">' + A[0] + '</span><span class="v1c">' + A[1] + '</span></div>' +
      '<div class="v1r"><span class="v1c op">' + (op === '+' ? '+' : '−') + '</span><span class="v1c">' + B[0] + '</span><span class="v1c">' + B[1] + '</span></div>' +
      '<div class="v1r res"><span class="v1c op"></span><span class="v1c ans"><span class="blank ansblank v1blank"></span></span><span class="v1c ans"><span class="blank ansblank v1blank"></span></span></div>';
    return '<span class="v1grid">' + rows + '</span>';
  }
  /* 세로셈 곱셈: 곱하는 수가 두 자리면 부분곱 줄까지 */
  function vMul(a, b, resultLen, mulLines) {
    a = String(a); b = String(b);
    var ap = a.split('.'), bp = b.split('.');
    var d = (ap[1] || '').length + (bp[1] || '').length;
    var w = Math.max(a.length, b.length) + 1 + (d > 0 ? 1 : 0);
    var rows = '<div class="vr">' + vChars(padLeft(a, w)) + '</div>' +
      '<div class="vr"><span class="vc op">×</span>' + vChars(padLeft(b, w - 1)) + '</div>' +
      '<div class="vline"></div>';
    // v3.9: 답 입력 칸은 항상 한 줄(5칸 격자)만 — 남는 긴 하늘색 칸을 만들지 않는다
    rows += '<div class="vr res"><span class="vc op"></span><span class="blank vblank" style="min-width:calc(' + (resultLen || w) + ' * 1.28em)"></span></div>';
    return '<span class="vert">' + rows + '</span>';
  }
  var LD_CW = 1.04, LD_CURVE = 0.40, LD_OVER = 0.06, LD_H = 1.15, LD_SW = 0.1, LD_DOT = 0.34; // v3.9: 숫자 칸 폭 1.04em(.ldiv .vc와 동일)·소수점 칸 .34em — 가로 막대가 끝 숫자까지 닿는다
  function ldWidth(s) { // 글자 수 기준 폭 — 소수점(.)은 좁은 칸으로 계산해 SVG 괄호와 정렬을 맞춘다
    var w = 0; s = String(s);
    for (var i = 0; i < s.length; i++) w += (s[i] === '.' ? LD_DOT : LD_CW);
    return w;
  }
  function longDiv(dividend, divisor) {
    var dv = String(dividend), ds = String(divisor);
    var nV = dv.length, nD = ds.length;
    var nVd = dv.replace(/\./g, '').length; // v3.10: 피제수 숫자 자릿수(소수점 제외) — 몫 칸을 자리별로 1:1 정렬
    var W = LD_CURVE + ldWidth(dv) + LD_OVER;
    var d = 'M' + (W - 0.02).toFixed(3) + ' 0.06 H0.05 C0.33 0.32 0.42 0.76 0.10 1.09';
    var dds = '', cells = '';
    function ldCell(ch) { return ch === '.' ? '<span class="vc dot">.</span>' : '<span class="vc">' + ch + '</span>'; } // v3.9: 소수점은 좁은 칸(vc dot) — 괄호 가로 막대가 숫자 끝까지 닿는다
    for (var i = 0; i < nD; i++) dds += ldCell(ds[i]);
    for (var j = 0; j < nV; j++) cells += ldCell(dv[j]);
    // v3.10: data-dv(피제수)·data-ds(나누는 수)를 담아 아이 모드가 몫 칸을 피제수 자리 위에 정확히 정렬하고
    //        소수 자리는 피제수 오른쪽 바깥으로 연장할 수 있게 한다.
    return '<span class="ldiv" data-nv="' + nVd + '" data-dv="' + dv + '" data-ds="' + ds + '"><span class="lq"><span class="vdivslot"></span></span>' +
      '<span class="lbot"><span class="ld">' + dds + '</span>' +
      '<span class="lbrk">' +
      '<svg class="lbrsvg" style="width:' + W.toFixed(3) + 'em;height:' + LD_H.toFixed(2) + 'em" viewBox="0 0 ' + W.toFixed(3) + ' ' + LD_H.toFixed(2) + '" aria-hidden="true">' +
      '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + LD_SW + '" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '<span class="lvd">' + cells + '</span></span></span></span>';
  }
  // 풀이 줄 (나눗셈·곱셈 아래 연필 풀이용 점선 줄)
  function workLines(n) {
    var s = '<span class="wlines">';
    for (var i = 0; i < n; i++) s += '<i></i>';
    return s + '</span>';
  }
  // 시계 (바늘 포함) — 시각 읽기용 (1분 단위 눈금 60칸)
  function clockSvg(h, m, size) {
    var cx = 60, cy = 60;
    var s = '<svg class="clock" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">';
    s += '<circle cx="60" cy="60" r="54" fill="#fff" stroke="#2B4067" stroke-width="3"/>';
    for (var t = 0; t < 60; t++) {
      var ta = t * Math.PI / 30, tr1 = t % 5 === 0 ? 44 : 48, tr2 = 50;
      s += '<line x1="' + (cx + tr1 * Math.sin(ta)).toFixed(1) + '" y1="' + (cy - tr1 * Math.cos(ta)).toFixed(1) + '" x2="' + (cx + tr2 * Math.sin(ta)).toFixed(1) + '" y2="' + (cy - tr2 * Math.cos(ta)).toFixed(1) + '" stroke="#2B4067" stroke-width="' + (t % 5 === 0 ? 1.8 : 0.8) + '"/>';
    }
    for (var i = 1; i <= 12; i++) {
      var a = i * Math.PI / 6;
      s += '<text x="' + (cx + 35 * Math.sin(a)).toFixed(1) + '" y="' + (cy - 35 * Math.cos(a) + 4).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#2B4067">' + i + '</text>';
    }
    var ha = ((h % 12) + m / 60) * Math.PI / 6, ma = m * Math.PI / 30;
    s += '<line class="hourh" x1="60" y1="60" x2="' + (60 + 26 * Math.sin(ha)).toFixed(1) + '" y2="' + (60 - 26 * Math.cos(ha)).toFixed(1) + '" stroke="#1C2D4B" stroke-width="5" stroke-linecap="round"/>';
    s += '<line class="minh" x1="60" y1="60" x2="' + (60 + 40 * Math.sin(ma)).toFixed(1) + '" y2="' + (60 - 40 * Math.cos(ma)).toFixed(1) + '" stroke="#D9564F" stroke-width="3" stroke-linecap="round"/>';
    s += '<circle cx="60" cy="60" r="4" fill="#1C2D4B"/></svg>';
    return s;
  }
  // 시계 (바늘 없는 빈 원판) — 그리기용 인쇄
  function clockEmpty() {
    var cx = 60, cy = 60;
    var s = '<svg class="clock clockblank" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">';
    s += '<circle cx="60" cy="60" r="54" fill="#fff" stroke="#2B4067" stroke-width="3"/>';
    for (var i = 0; i < 60; i++) {
      var a = i * Math.PI / 30, r1 = i % 5 === 0 ? 44 : 48, r2 = 50;
      s += '<line x1="' + (cx + r1 * Math.sin(a)).toFixed(1) + '" y1="' + (cy - r1 * Math.cos(a)).toFixed(1) + '" x2="' + (cx + r2 * Math.sin(a)).toFixed(1) + '" y2="' + (cy - r2 * Math.cos(a)).toFixed(1) + '" stroke="#2B4067" stroke-width="' + (i % 5 === 0 ? 2 : 1) + '"/>';
    }
    for (var k = 1; k <= 12; k++) {
      var b = k * Math.PI / 6;
      s += '<text x="' + (cx + 35 * Math.sin(b)).toFixed(1) + '" y="' + (cy - 35 * Math.cos(b) + 4).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#2B4067">' + k + '</text>';
    }
    s += '<circle cx="60" cy="60" r="4" fill="#2B4067"/></svg>';
    return s;
  }
  // 가르기/모으기 도식 (사각형 3개 + 대각선 Y 연결)
  function diagSVG(kind) {
    // viewBox 0 0 70 52 (em x10). 위쪽 상자 아래 중앙에서 아래 두 상자로 갈라지는 선
    if (kind === 'split') {
      return '<svg class="dlines" viewBox="0 0 70 52" preserveAspectRatio="none" aria-hidden="true">' +
        '<path d="M35 20 L15 32" /><path d="M35 20 L55 32" /></svg>';
    }
    return '<svg class="dlines" viewBox="0 0 70 52" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M15 20 L35 32" /><path d="M55 20 L35 32" /></svg>';
  }
  function diagSplit(top, l, r) {
    return '<span class="dfig"><span class="dbox dtop">' + top + '</span>' +
      '<span class="dbox dbl">' + l + '</span><span class="dbox dbr">' + r + '</span>' + diagSVG('split') + '</span>';
  }
  function diagCombine(l, r, bottom) {
    return '<span class="dfig"><span class="dbox dbl top">' + l + '</span><span class="dbox dbr top">' + r + '</span>' +
      '<span class="dbox dtop bottom">' + bottom + '</span>' + diagSVG('combine') + '</span>';
  }
  // 분수 입력 칸 (분자·분수선·분모) — 인쇄에서는 쓰는 칸, 아이 모드에서는 입력 칸으로 바뀜
  function fracSlot() { return '<span class="fracslot"></span>'; }
  // 표 (여러 칸)
  function tableHTML(head, rows, cls) {
    var s = '<table class="qtable' + (cls ? ' ' + cls : '') + '">';
    if (head && head.length) s += '<thead><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead>';
    s += '<tbody>' + rows.map(function (r) {
      return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table>';
    return s;
  }
  // 사다리 (최대공약수·최소공배수) — v3.7부터는 거꾸로 나눗셈(backdivHTML)으로 표시, 호환용으로 남김
  function ladderHTML(a, b, op) {
    return '<span class="ladder"><span class="ldrow"><span class="ldc op">' + op + '</span><span class="ldc">' + a + '</span><span class="ldc">' + b + '</span></span>' +
      '<span class="ldrow"><span class="ldc op"></span><span class="ldc">' + BL + '</span><span class="ldc">' + BL + '</span></span></span>';
  }
  // 거꾸로 나눗셈 (v3.8): 세로 나눗셈 SVG 괄호를 위아래로 뒤집은 한 붓 곡선 + 가로선 + → [ ] — 최대공약수·최소공배수 구하기
  //  · longDiv의 path(M W 0.06 H 0.05 C 0.33 0.32 0.42 0.76 0.10 1.09)를 y → LD_H−y로 뒤집었다: 아래 가로선이 오른쪽→왼쪽으로 가고 왼쪽 끝에서 위로 휘어 오른다.
  var BD_H = 1.2, BD_W = 0.46 + 1.45 + 0.5 + 1.45 + 0.06; // 곡선 자리 .46 + 두 수(1.45×2) + 사이 .5 + 끝 여백 .06
  function backdivHTML(a, b) {
    var d = 'M' + (BD_W - 0.02).toFixed(3) + ' ' + (BD_H - 0.06).toFixed(2) + ' H0.05 C0.33 ' + (BD_H - 0.32).toFixed(2) + ' 0.42 ' + (BD_H - 0.76).toFixed(2) + ' 0.10 0.06';
    return '<span class="backdiv"><span class="bdwrap"><span class="bdrow"><span class="bdn">' + a + '</span><span class="bdn">' + b + '</span></span>' +
      '<svg class="bdbrk" style="width:' + BD_W.toFixed(2) + 'em;height:' + BD_H.toFixed(2) + 'em" viewBox="0 0 ' + BD_W.toFixed(2) + ' ' + BD_H.toFixed(2) + '" aria-hidden="true">' +
      '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + LD_SW + '" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
      '<span class="bdarrow">→</span><span class="blank qblank"></span></span>';
  }

  // ================= 답 객체 =================
  function A_num(f, html, hint) { return { k: 'num', f: F(f.n, f.d), html: html, hint: hint }; }
  function A_rem(q, r, html) { return { k: 'rem', q: F(q.n, q.d), r: F(r.n, r.d), html: html }; }
  function A_sym(v) { return { k: 'sym', v: v, html: v }; }
  function A_series(items, html, ordered, hint) { return { k: 'series', items: items.map(function (x) { return F(x.n, x.d); }), ordered: ordered !== false, html: html, hint: hint }; }
  function A_time(h, m) { return { k: 'time', h: h, m: m, html: h + '시' + (m ? ' ' + m + '분' : '') }; }
  function A_clock(h, m) { return { k: 'clock', h: h, m: m, html: h + '시' + (m ? ' ' + m + '분' : '') }; }
  function A_grid(rows) { return { k: 'grid', rows: rows, html: '표 전체' }; }
  function A_custom(check, html, hint) { return { k: 'custom', check: check, html: html, hint: hint }; }
  // 단위까지 답해야 하는 문제 (길이·시간·들이·무게의 합/차)
  function A_unit(total, units, factors, html) { return { k: 'unit', total: F(total), units: units, factors: factors, html: html }; }

  function P(html, ans, sol, kind) { var o = { html: html, ans: ans, sol: sol || '' }; if (kind) o.kind = kind; return o; }
  function numP(html, f, sol) { return P(html, A_num(f, frac(f)), sol); }
  function intP(html, n, sol) { return P(html, A_num(F(n), String(n)), sol); }

  function withAnswer(html, ansHtml) {
    return html.replace(/<span class="blank[^"]*"[^>]*><\/span>/, '<span class="ans">' + ansHtml + '</span>');
  }

  // ================= 공통 유틸 =================
  function retry(rng, fn, n) { n = n || 600; for (var i = 0; i < n; i++) { var r = fn(); if (r !== null && r !== undefined && r !== false) return r; } throw new Error('gen retry overflow'); }
  function between(rng, spec) { // [min,max] 또는 [min,max,step]
    if (Array.isArray(spec)) { var st0 = spec[2] || 1; return spec[0] + st0 * ri(rng, 0, Math.floor((spec[1] - spec[0]) / st0)); }
    var a = spec[0], b = spec[1], st = spec[2] || 1;
    var k = Math.floor((b - a) / st);
    return a + st * ri(rng, 0, k);
  }
  function carriesOfAdd(a, b) {
    var A = String(a).split('').reverse(), B = String(b).split('').reverse();
    var c = 0, n = 0;
    for (var i = 0; i < Math.max(A.length, B.length); i++) {
      var s = (+A[i] || 0) + (+B[i] || 0) + c;
      if (s >= 10) { n++; c = 1; } else c = 0;
    }
    return n;
  }
  function borrowsOfSub(a, b) {
    var A = String(a).split('').reverse(), B = String(b).split('').reverse();
    var c = 0, n = 0;
    for (var i = 0; i < A.length; i++) {
      var d = (+A[i] || 0) - (+B[i] || 0) - c;
      if (d < 0) { n++; c = 1; } else c = 0;
    }
    return n;
  }
  function qDigits(a, b) { return String(Math.floor(a / b)).length; }
  function parseSpec(str) { // '0-9' | '10-90:10' | [1,9]
    if (Array.isArray(str)) return str;
    var m = String(str).split(':');
    var r = m[0].split('-').map(Number);
    return m[1] ? [r[0], r[1], Number(m[1])] : r;
  }
  function shuffleDigits(num, rng, allowZeroFirst) { // 자리 섞기
    var s = String(num).split('');
    if (s[0] === '0') s[0] = String(ri(rng, 1, 9));
    return Number(s.join(''));
  }

  global.MD3 = {
    makeRng: makeRng, hashStr: hashStr, F: F, frac: frac, fToDec: fToDec, parseNum: parseNum, gcd: gcd, lcm: lcm,
    divisors: divisors, esc: esc, E: E, arrowFig: arrowFig, clockSvg: clockSvg, clockEmpty: clockEmpty, diagSplit: diagSplit, diagCombine: diagCombine,
    longDiv: longDiv, vArith: vArith, vArithG1: vArithG1, fracSlot: fracSlot, tableHTML: tableHTML, ladderHTML: ladderHTML, backdivHTML: backdivHTML, BL: BL, A_num: A_num, A_series: A_series,
    A_sym: A_sym, A_time: A_time, A_clock: A_clock, A_rem: A_rem, A_grid: A_grid, A_custom: A_custom, A_unit: A_unit, P: P, numP: numP, intP: intP,
    withAnswer: withAnswer, ri: ri, pick: pick, shuffle: shuffle, between: between, parseSpec: parseSpec, workLines: workLines
  };
})(typeof window !== 'undefined' ? window : globalThis);
