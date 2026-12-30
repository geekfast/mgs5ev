// Opening tailgate: outline cut, edge returns, inner panel, body flange with seal, struts and roof hinge.
// Reference: ref/Exterior/belakang-pintu-bagasi-terbuka-mg-indonesia.jpeg and photos of an owner's car (Dec 2026)
import bpy from 'bpy';
import { Matrix } from 'mathutils';
import * as B from './body.js';
import * as T from './parts.js';
import * as I from './interior.js';
import { gateD } from './cuts.js';
const D = bpy.data, G = .0024, TAU = Math.PI * 2, ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const REG = ['paint', 'RearFrit', 'TailLamp', 'TailRed'], ON = new Set([...REG, 'RearWindow', 'TailLampCover']);
export const PIVOT = [1.482, 0, 1.535], SWING = 64;
export const onGate = (c, r) => ON.has(r) && c[0] > 1.5 && c[2] > .6 && gateD(c) < 0;
export function cutGate(m) { const near = c => c[0] > 1.45 && c[2] > .6 && Math.abs(gateD(c)) < .04; B.split(m, p => gateD(p) - G, near, REG, r => '~' + r); B.split(m, p => -(gateD(p) + G), near, REG.map(r => '~' + r), 'TailGap', r => r.slice(1)); }
// skin normal averaged over the crease under the lamps, so sheets pushed inwards there stay parallel
const flat = p => { if (Math.abs(p[2] - .716) > .13) return B.grad(...p).slice(0, 3); const n = [0, 0, 0]; for (const d of [-.05, -.035, -.02, 0, .02, .035, .05]) { const g = B.grad(p[0], p[1], p[2] + d); for (let k = 0; k < 3; k++) n[k] += g[k]; } return unit(n); };
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// rim of the opening on the body side, from the roof centre down to the bumper centre, evenly spaced
function rim(m) { const E = new Map(), nx = new Map(); m.F.forEach((f, i) => f.forEach((a, k) => E.set(a * 4e6 + f[(k + 1) % f.length], i)));
  m.F.forEach((f, i) => { if (m.R[i] !== 'TailGap') return; f.forEach((a, k) => { const b = f[(k + 1) % f.length], j = E.get(b * 4e6 + a); if (j === undefined || m.R[j] === 'TailGap' || gateD(m.P[a].map((v, q) => (v + m.P[b][q]) / 2)) < 0) return; nx.set(a, [...(nx.get(a) ?? []), b]); nx.set(b, [...(nx.get(b) ?? []), a]); }); });
  let s = null; for (const [v, n] of nx) if (n.length === 1 && (s === null || m.P[v][2] > m.P[s][2])) s = v; const L = [s]; let prev = -1, cur = s; for (;;) { const n = nx.get(cur).find(v => v !== prev); if (n === undefined || n === s) break; prev = cur; cur = n; L.push(cur); if (L.length > 9999) break; }
  const p = L.map(v => m.P[v]), c = [0]; for (let i = 1; i < p.length; i++) c.push(c[i - 1] + Math.hypot(...p[i].map((v, k) => v - p[i - 1][k]))); const len = c[c.length - 1], n = Math.round(len / .012), out = []; let j = 0;
  for (let i = 0; i <= n; i++) { const t = len * i / n; while (j < c.length - 2 && c[j + 1] < t) j++; const u = (t - c[j]) / (c[j + 1] - c[j] || 1); out.push(p[j].map((v, k) => v + (p[j + 1][k] - v) * u)); } out[0][1] = 0; out[n][1] = 0; return out; }
const outward = p => { const e = 5e-4; return unit([0, 1, 2].map(k => gateD(p.map((v, q) => v + (q === k ? e : 0))) - gateD(p.map((v, q) => v - (q === k ? e : 0))))); };
const atLip = z => ss(1.080, 1.092, z) * (1 - ss(1.18, 1.24, z));
const lerp = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0), sub = (a, b) => a.map((v, i) => v - b[i]);
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
// powered struts: ball on the body beside the seal, ball on the gate at the lamp corner
const SA = [1.643, .609, 1.3825], SQ = [1.988, .598, 1.1275], SR = .0175, DOWN = unit([-.62, 0, -.78]);
// half outline (y, z) with rounded corners, met by a ray from [0, zc]
function outline(corners, zc) { const L = []; corners.forEach(([y, z, r], i) => { if (!r) { L.push([y, z]); return; } const a = unit(sub(corners[i - 1].slice(0, 2), [y, z])), b = unit(sub(corners[i + 1].slice(0, 2), [y, z])), h = Math.acos(dot(a, b)) / 2, t = r / Math.tan(h), c = add([y, z], unit(add(a, b)), r / Math.sin(h)), p = add([y, z], a, t), q = add([y, z], b, t); for (let k = 0; k <= 12; k++) L.push(add(c, unit(sub(lerp(p, q, k / 12), c)), r)); });
  return (y, z) => { const d = unit([y, z - zc]); let best = null; for (let i = 0; i < L.length - 1; i++) { const p = [L[i][0], L[i][1] - zc], e = sub(L[i + 1], L[i]), det = d[0] * -e[1] + d[1] * e[0]; if (Math.abs(det) < 1e-12) continue; const t = (p[0] * -e[1] + p[1] * e[0]) / det, u = (d[0] * p[1] - d[1] * p[0]) / det; if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6 && (best === null || t > best)) best = t; } if (best === null) throw new Error('outline ' + y + ' ' + z); return [d[0] * best, zc + d[1] * best]; }; }
const endX = (y, z) => B.onEnd(y, z, 1);
// lower trim of the gate as a height field over (y, z): slanted lower wall, deep face, two dished areas, pull recess
const TZ0 = .752, TZ1 = 1.172, TW = .528, HANDLE = [.195, .325, .784, .822];
const box = (v, a, b, e) => ss(a, a + e, v) * (1 - ss(b - e, b, v));
const trimHalf = z => { const f = (r, d) => d >= r ? 0 : r - Math.sqrt(Math.max(0, r * r - (r - d) ** 2)); return TW - f(.09, z - TZ0) - f(.06, TZ1 - z); };
const trimX = (y, z) => { const a = Math.abs(y), base = (endX(y, z - .02) + endX(y, z) + endX(y, z + .02)) / 3; let t = smin((z - TZ0) / .088, 1, .16); t = smin(t, (trimHalf(z) - a) / .046, .16); t = Math.max(0, smin(t, (TZ1 - z) / .060, .16));
  return base - .0320 - .096 * t * (1 - .30 * ss(1.05, 1.15, z)) + .020 * box(a, .085, .450, .014) * box(z, .885, 1.095, .014) + .034 * box(y, HANDLE[0], HANDLE[1], .004) * box(z, HANDLE[2], HANDLE[3], .004); };
const trimFrame = (y, z) => { const e = .006, p = (v, w) => [trimX(v, w) - (v > HANDLE[0] - .02 && v < HANDLE[1] + .02 && w > HANDLE[2] - .01 && w < HANDLE[3] + .01 ? .034 * box(v, HANDLE[0], HANDLE[1], .004) * box(w, HANDLE[2], HANDLE[3], .004) : 0), v, w]; return I.frame(p(y, z), sub(p(y - e, z), p(y + e, z)), sub(p(y, z + e), p(y, z - e))); };
function gateTrim(cb) {
  const zs = []; for (let z = TZ0; z < .850; z += .0022) zs.push(z); for (let z = .850; z < TZ1 - .002; z += .0045) zs.push(z); zs.push(TZ1); const K = 280, rows = zs.map(z => { const w = trimHalf(z); return Array.from({ length: K + 1 }, (_, k) => { const y = (k / K * 2 - 1) * w; return [trimX(y, z), y, z]; }); });
  const dark = (i, j) => { const y = ((j + .5) / K * 2 - 1) * trimHalf(zs[i]), z = zs[i] + .001; return y > HANDLE[0] + .002 && y < HANDLE[1] - .002 && z > HANDLE[2] + .002 && z < HANDLE[3] - .002 ? 1 : 0; };
  I.loft('Tailgate_Trim', rows, ['CabPlastic', 'Gap'], cb, { closed: false, caps: false, flip: true, angle: .9, pick: dark });
  // outline round pull and button, power-close button with its symbol
  const cy = .297, on = (y, z, h) => { const f = trimFrame(y, z); return f.at(0, 0, h); }, ring = I.rr(.234, .056, .017).map(([u, v]) => on(cy + u, .803 + v * .80, .0002)); I.tube('Tailgate_PullRing', ring, .0008, 'Gap', cb, 6, true);
  const fb = trimFrame(.366, .803); I.pad('Tailgate_Buttons', fb, I.rr(.058, .044, .009), -.004, .0022, .0018, 'CabPlastic', cb, { crown: .0004 }); I.plate('Tailgate_ButtonEdge', fb, I.rr(.061, .047, .010), -.004, .0004, 'Gap', cb, 0);
  { const car = [[-.010, -.003], [-.0085, -.003], [-.007, -.0045], [-.0055, -.003], [.0055, -.003], [.007, -.0045], [.0085, -.003], [.010, -.003], [.010, .001], [.006, .002], [.003, .005], [-.006, .005], [-.0085, .0015], [-.010, .001]]; I.plate('Tailgate_ButtonIcon', fb, car, .0010, .0029, 'CabSatin', cb, 0); }
  // latch: tapered cover over the slanted wall, slot and chrome claw
  const fl = trimFrame(0, .800); I.pad('Tailgate_Latch', fl, [[-.066, -.046], [.066, -.046], [.066, -.03], [.056, .066], [-.056, .066], [-.066, -.03]], -.020, .016, .005, 'CabPlastic', cb, { crown: .001 }); I.plate('Tailgate_LatchSlot', fl, [...I.rr(.026, .062, .012)].map(([u, v]) => [u, v + .034]), .006, .0176, 'Gap', cb, 0);
  I.tube('Tailgate_LatchClaw', [[-.0075, .058], [-.0075, .028], [-.005, .019], [0, .016], [.005, .019], [.0075, .028], [.0075, .058]].map(([u, v]) => fl.at(u, v, .0180)), .0026, 'Chrome', cb, 8); I.plate('Tailgate_LatchPlate', fl, I.rr(.010, .020, .003).map(([u, v]) => [u, v + .046]), .012, .0196, 'Chrome', cb, .0008); }
export function buildGate(m, cb) {
  const log = {}, half = rim(m); log.rim = half.length; const loop = [...half, ...half.slice(1, -1).reverse().map(p => [p[0], -p[1], p[2]])], N = loop.length, H = half.length;
  // frame along the rim: normal of the skin and the direction towards the middle of the opening
  const smooth = (a, n, u) => { for (let it = 0; it < n; it++) a = a.map((_, i) => { const v = a[i].map((x, k) => (a[(i + N - 1) % N][k] + 2 * x + a[(i + 1) % N][k]) / 4); return u ? unit(v) : v; }); return a; };
  let nr = loop.map(flat), inw = loop.map((p, i) => { const a = loop[(i + N - 2) % N], b = loop[(i + 2) % N]; return unit(cross(unit(b.map((v, k) => v - a[k])), nr[i])); }); const mid = [0, 1, 2].map(k => loop.reduce((s, p) => s + p[k], 0) / N);
  if (loop.reduce((s, p, i) => s + inw[i].reduce((q, v, k) => q + v * (mid[k] - p[k]), 0), 0) < 0) inw = inw.map(v => v.map(x => -x));
  nr = smooth(nr, 3, true); inw = smooth(inw, 3, true);
  // at the corner of the lip the wall of the opening may not lean into the gate either
  nr = nr.map((n, i) => { const w = atLip(loop[i][2]); if (w <= 0) return n; const g = outward(loop[i]), c = n.reduce((a, v, k) => a + v * g[k], 0); return c > 0 ? unit(n.map((v, k) => v - g[k] * c * w)) : n; });
  const at = (i, a, d) => loop[i].map((v, k) => v + inw[i][k] * a - nr[i][k] * d);
  // seal line: well inside the rim, with large round corners; painted metal shows between the two
  const rimX = z => { let b = 0; for (let i = 1; i < H; i++) if (Math.abs(half[i][2] - z) < Math.abs(half[b][2] - z)) b = i; return half[b][0]; };
  const sealAt = outline([[0, 1.476], [.522, 1.450, .10], [.546, 1.06, .3], [.560, .738, .115], [0, .738]], 1.09);
  let S = loop.map(p => { const [y, z] = sealAt(Math.abs(p[1]), p[2]), lo = endX(y, Math.min(z, 1.44)) - .060, up = rimX(z) + .035; return [z > 1.40 ? up : z < .95 ? lo : smin(lo, up, .05), y * (Math.sign(p[1]) || 1), z]; }); { const soft = smooth(S, 30); S = smooth(S, 6).map((p, i) => [soft[i][0], p[1], p[2]]); }
  const wn = smooth(loop.map((_, i) => { const y = S[i][1], z = Math.min(S[i][2], 1.42); return z > 1.05 && z < 1.21 ? unit([.8, 0, .55]) : B.grad(endX(Math.abs(y), z), y, z).slice(0, 3); }), 8, true);
  let into = S.map((p, i) => unit(cross(sub(S[(i + 1) % N], S[(i + N - 1) % N]), wn[i]))); if (into.reduce((s, v, i) => s + dot(v, sub([S[i][0], 0, 1.09], S[i])), 0) < 0) into = into.map(v => v.map(x => -x));
  const onS = (i, a, h) => S[i].map((v, k) => v + into[i][k] * a + wn[i][k] * h);
  const skin = (name, rows, mats, face, pick, o = {}) => { const n = rows[0].length, j = Math.floor(n * .25), r = rows.length > 3 ? 2 : 0, c = cross(sub(rows[r][(j + 1) % n], rows[r][j]), sub(rows[r + 1][j], rows[r][j])); return I.loft(name, rows, mats, cb, { caps: false, flip: dot(c, face) < 0, pick, angle: .6, ...o }); };
  const GATEWARD = [.7, 0, .7], idx = loop.map((_, i) => i);
  // opening of the body: return, painted channel that is deeper under the struts, seal flange, lining
  const sw = i => ss(1.075, 1.12, S[i][2]) * (1 - ss(1.405, 1.445, S[i][2])), W = smooth(idx.map(i => at(i, .0005, .052)), 6);
  const trough = (i, y, t) => { const s = Math.sign(S[i][1]) || 1, q = lerp(W[i], onS(i, -.014, 0), t), w = sw(i); if (w <= 0) return q; const u = Math.min(1, Math.max(0, ((q[0] - SA[0]) * (SQ[0] - SA[0]) + (q[2] - SA[2]) * (SQ[2] - SA[2])) / ((SQ[0] - SA[0]) ** 2 + (SQ[2] - SA[2]) ** 2))), c = lerp(SA, SQ, u), rel = [q[0] - c[0], 0, q[2] - c[2]], need = SR + .010 - dot(rel, DOWN); const p = need > 0 ? add(q, DOWN, need * w) : q; return [p[0], p[1] + (s * Math.min(y, Math.abs(W[i][1]) - .003 * t) - p[1]) * w, p[2]]; };
  const T1 = smooth(idx.map(i => trough(i, .640, .2)), 10), T2 = smooth(idx.map(i => trough(i, .578, .78)), 10); half.floor = (i, t) => lerp(T1[i], T2[i], t);
  skin('TailOpening', [loop, idx.map(i => at(i, .0005, .006)), W, T1, T2, idx.map(i => onS(i, -.014, 0)), idx.map(i => onS(i, .010, 0)), idx.map(i => onS(i, .0115, -.030))], ['Paint', 'Interior'], GATEWARD, r => r < 5 ? 0 : 1);
  { const prof = [[-.010, .0002], [-.0128, .0055], [-.0112, .0120], [-.0055, .0163], [.0010, .0158], [.0048, .0118], [.0056, .0075], [.0100, .0090], [.0140, .0070], [.0152, .0020], [.0145, -.0110]]; skin('TailSeal', prof.map(([a, h]) => idx.map(i => onS(i, a, h))), 'Rubber', GATEWARD, undefined, { angle: 1.2 }); }
  // gate: inner sheet is the skin moved inwards, hemmed to the outer panel at its edge
  const P = [], F = [], mi = [], id = new Map(), gate = m.R.map((r, i) => ON.has(r) && onGate(m.F[i].reduce((a, v) => a.map((x, k) => x + m.P[v][k] / m.F[i].length), [0, 0, 0]), r)), E = new Map(); m.F.forEach((f, i) => { if (gate[i]) f.forEach((a, k) => E.set(a * 4e6 + f[(k + 1) % f.length], i)); });
  const nm = new Map(), nn = v => { let n = nm.get(v); if (!n) nm.set(v, n = flat(m.P[v])); return n; }, dep = p => .034 - .021 * ss(1.081, 1.104, p[2]) * (1 - ss(1.135, 1.18, p[2])) * ss(.42, .50, p[1]) - .021 * ss(1.135, 1.18, p[2]) * (1 - ss(1.43, 1.47, p[2])) * ss(.42, .50, p[1]) - .011 * ss(1.43, 1.47, p[2]);
  // round the corner of the lip the inner sheet may not drift sideways into the body
  const clear = (p, n) => { const w = atLip(p[2]) * (1 - ss(.012, .040, -gateD(p))); if (w <= 0) return n; const g = outward(p), c = -n.reduce((a, v, k) => a + v * g[k], 0); return c > 0 ? n.map((v, k) => v + g[k] * c * w) : n; };
  const V = (v, d, s, t) => { const p = m.P[v], c = p[1] === 0, key = `${c ? 0 : s}_${v}_${t}`; let j = id.get(key); if (j === undefined) { j = P.length; const n = clear(p, nn(v)); P.push([p[0] - n[0] * d, (p[1] - n[1] * d) * s, p[2] - n[2] * d]); id.set(key, j); } return j; };
  const face = (a, s, k) => { const g = a.filter((v, q) => v !== a[(q + 1) % a.length]); if (g.length < 3) return; F.push(s > 0 ? g : g.reverse()); mi.push(k); };
  for (const s of [1, -1]) m.F.forEach((f, i) => { if (!gate[i] || m.R[i] === 'RearWindow') return; face(f.map(v => V(v, dep(m.P[v]), s, 'i')).reverse(), s, 0);
    for (let k = 0; k < f.length; k++) { const a = f[k], b = f[(k + 1) % f.length], j = E.get(b * 4e6 + a); if (j !== undefined && m.R[j] !== 'RearWindow') continue; if (j === undefined && m.P[a][1] === 0 && m.P[b][1] === 0) continue; const d0 = j !== undefined ? .007 : m.R[i] === 'TailLamp' ? .0285 : m.R[i] === 'RearFrit' ? .0036 : .0005; face([V(b, d0, s, 'e' + d0), V(a, d0, s, 'e' + d0), V(a, dep(m.P[a]), s, 'w'), V(b, dep(m.P[b]), s, 'w')], s, j === undefined && m.R[i] !== 'RearFrit' ? 0 : 1); } });
  T.mesh('Tailgate_Inner', P, F, ['Paint', 'Interior'], cb, { mi, angle: .7 });
  // painted frame round the glass: strut channel, face that meets the seal, slope to the glass opening
  const openAt = outline([[0, 1.412], [.462, 1.392, .075], [.535, 1.10], [.54, .9]], 1.13), deepAt = (y, z, d) => { const x = endX(Math.abs(y), z), n = B.grad(x, y, z); return [x - n[0] * d, y - n[1] * d, z - n[2] * d]; }, up = i => ss(1.10, 1.17, S[i][2]), side = i => up(i) * (1 - ss(1.41, 1.46, S[i][2]));
  const op = (i, d) => { const s = Math.sign(S[i][1]) || 1, w = up(i), low = onS(i, .030, .014 + (.030 - d) * .4); if (w <= 0) return low; const [y, z] = openAt(Math.abs(S[i][1]), Math.max(1.135, S[i][2])); return lerp(low, deepAt(y * s, z, d), w); };
  const chan = (i, dy, a) => { const s = Math.sign(S[i][1]) || 1, w = side(i), o = lerp(at(i, .030, dep([0, Math.abs(loop[i][1]), loop[i][2]]) + .001), onS(i, -.013, .0185), a); if (w <= 0) return o; return lerp(o, deepAt(s * (Math.abs(S[i][1]) + dy), Math.min(1.42, Math.max(1.16, S[i][2] + .02)), .0135), w); };
  const R2 = smooth(idx.map(i => onS(i, .013, .0185)), 2), R3 = smooth(idx.map(i => op(i, .034)), 3), R4 = smooth(idx.map(i => op(i, .0085)), 3);
  skin('Tailgate_Frame', [smooth(idx.map(i => chan(i, .060, 0)), 3), smooth(idx.map(i => chan(i, .030, .55)), 3), smooth(idx.map(i => onS(i, -.013, .0185)), 2), R2, idx.map(i => lerp(R2[i], R3[i], .5)), R3, R4], 'Paint', [-.7, 0, -.7], undefined, { angle: .7 });
  // black print that hides the frame behind the glass
  { const ids = [...Array(N).keys()].map(k => (k + Math.floor(N / 2)) % N).filter(i => S[i][2] > 1.20), edge = outline([[0, 1.452], [.604, 1.452, .02], [.655, 1.3175], [.684, 1.215], [.69, 1.05]], 1.13); const rows = [0, .25, .5, .75, 1].map(t => ids.map(i => { const s = Math.sign(S[i][1]) || 1, a = openAt(Math.abs(S[i][1]), S[i][2]), b = edge(Math.abs(S[i][1]), S[i][2]), q = lerp(a, b, t); return deepAt(q[0] * s, q[1], .0042); })); I.loft('Tailgate_Frit', rows, 'RoofBlack', cb, { closed: false, caps: false, angle: 1 }); }
  gateTrim(cb);
  // cover of the high brake lamp and two plugs above the glass
  const disc = (name, o, n, prof, mat) => I.turned(name, I.frame(o, unit(cross([0, 1, .01], n)), cross(n, unit(cross([0, 1, .01], n)))), prof, mat, cb, 28);
  { const a = R2[0], b = R3[0], y = unit(sub(b, a)), f = I.frame(lerp(a, b, .46), [0, -1, 0], y), g = f.z[2] > 0 ? I.frame(f.o, [0, 1, 0], y) : f; I.pad('Tailgate_BrakeLampCover', g, I.rr(.270, .100, .024), -.020, .014, .007, 'CabPlastic', cb, { crown: .002 });
    for (const s of [-1, 1]) { let i = 0; for (let k = 1; k < N; k++) if (S[k][2] > 1.4 && Math.abs(S[k][1] - s * .335) < Math.abs(S[i][1] - s * .335)) i = k; disc('Tailgate_Plug' + (s < 0 ? '_L' : '_R'), lerp(R2[i], R3[i], .48), g.z, [[.0165, -.006], [.0165, .0015], [.0145, .0030], [.0070, .0030], [.0060, .0055], [0, .0060]], 'Rubber'); } }
  // rubber stops, their pads on the body, plugs, striker
  const near = (y, z) => { let b = 0; for (let i = 1; i < H; i++) if (Math.hypot(S[i][1] - y, S[i][2] - z) < Math.hypot(S[b][1] - y, S[b][2] - z)) b = i; return b; }, my = (p, s) => [p[0], p[1] * s, p[2]];
  for (const s of [-1, 1]) { const t = s < 0 ? '_L' : '_R', i = near(.53, .765), j = near(.560, .905), nI = wn[i], a = half.floor(i, .45), stop = add(a, nI, .0035);
    disc('Tailgate_Stop' + t, my(stop, s), my(nI.map(v => -v), s), [[.0105, -.022], [.0105, -.006], [.0135, -.004], [.0135, -.0010], [.0115, 0], [0, 0]], 'Rubber'); disc('TailStopPad' + t, my(a, s), my(nI, s), [[.0165, -.003], [.0165, .0012], [.0150, .0020], [0, .0020]], 'SensorGrey');
    const f0 = half.floor(j, .5), fr = I.frame(my(f0, s), [0, -1, 0], [0, 0, 1]), fz = I.frame(my(f0, s), unit(cross([0, 0, 1], my(wn[j], s))), [0, 0, 1]); I.pad('TailGuide' + t, fz, I.rr(.040, .056, .006), -.004, .0075, .003, 'CabPlastic', cb); I.pad('TailGuideBlock' + t, fz, I.rr(.024, .034, .004), .004, .0110, .002, 'Rubber', cb); }
  half.seal = { S, into, N: wn, H, line: idx.map(i => onS(i, .0118, -.004)), x: y => { let b = H - 1; for (let i = 0; i < H; i++) if (S[i][2] < .9 && Math.abs(S[i][1] - y) < Math.abs(S[b][1] - y)) b = i; return S[b][0]; } };
  I.tube('TailStriker', [[2.088, -.011, .705], [2.088, -.011, .757], [2.088, -.007, .764], [2.088, .007, .764], [2.088, .011, .757], [2.088, .011, .705]], .0040, 'Chrome', cb, 10);
  log.inner = F.length; half.S = S; half.wn = wn; log.half = half; return log; }
const RIDES = /^(Tailgate|Spoiler|HighBrakeLamp|RearWiper|Badge_Rear|BadgeBase_Rear|Badge_MGS5|Badge_EV|Plate\w*_Rear|PlateLamp|CameraRear|ReverseLamp)/;
export function hangGate(cb, half) {
  const e = D.objects.new('Hinge_Tailgate', null); cb.objects.link(e); e.empty_display_type = 'SINGLE_ARROW'; e.empty_display_size = .35; e.location = PIVOT; const inv = Matrix([[1, 0, 0, -PIVOT[0]], [0, 1, 0, 0], [0, 0, 1, -PIVOT[2]], [0, 0, 0, 1]]), ride = o => { o.parent = e; o.matrix_parent_inverse = inv; };
  // corrugated cable sleeves: arcs about the hinge line, so they slide into the body when the gate closes
  for (const s of [-1, 1]) { const t = s < 0 ? '_L' : '_R', K = 176, arc = Array.from({ length: K + 1 }, (_, k) => { const a = -(46 + 80 * k / K) * Math.PI / 180; return [PIVOT[0] + .140 * Math.cos(a), s * .598, PIVOT[2] + .140 * Math.sin(a)]; }); I.tube('Tailgate_Bellows' + t, arc, u => .0098 + .0022 * Math.sin(u * K / 4 * TAU), 'Rubber', cb, 14); }
  let n = 0; for (const name of [...D.objects].map(o => o.name)) if (name !== e.name && RIDES.test(name)) { ride(D.objects.get(name)); n++; }
  // powered struts: thick motor tube on the body, slimmer tube on the gate, each aimed at the other end
  const L = Math.hypot(...sub(SA, SQ)), rod = (nm, prof, m, c) => { const g = T.lathe(prof, 32); return T.mesh(nm, g.P.map(p => [p[0], p[2], p[1]]), g.F.map(f => [...f].reverse()), m, cb, { angle: .6 }); };
  for (const s of [-1, 1]) { const t = s < 0 ? '_L' : '_R', my = p => [p[0], p[1] * s, p[2]], mkE = (nm, p) => { const o = D.objects.new(nm, null); cb.objects.link(o); o.empty_display_size = .03; o.location = my(p); return o; }, ea = mkE('StrutBody' + t, SA), eq = mkE('StrutGate' + t, SQ); ride(eq);
    const tube = rod('StrutTube' + t, [[0, .010], [.0085, .010], [.0105, .022], [.0160, .026], [SR, .029], [SR, L - .034], [.0163, L - .031], [.0140, L - .031]], 'CabPlastic'), pin = rod('StrutRod' + t, [[0, .008], [.0080, .008], [.0100, .020], [.0135, .023], [.0142, .026], [.0142, L - .036], [0, L - .036]], 'CabPlastic'); tube.location = my(SA); pin.location = my(SQ); ride(pin);
    for (const [o, tg] of [[tube, eq], [pin, ea]]) { const c = o.constraints.new('DAMPED_TRACK'); c.target = tg; c.track_axis = 'TRACK_Z'; }
    for (const [nm, p, r] of [['StrutBallBody', SA, 0], ['StrutBallGate', SQ, 1]]) { const b = T.ellipsoidish(my(p), [.0105, .0105, .0105], 1, null, 16, 10), o = T.mesh(nm + t, b.P, b.F, 'RimBlack', cb); if (r) ride(o); }
    // brackets: plate with two bolts on the painted channel, foot on the gate
    const dir = unit(sub(SQ, SA)), fp = I.frame(my(add(add(SA, dir, .030), DOWN, SR + .0088)), my([0, 1, 0]), my(dir)), fb = fp.z[2] < 0 ? I.frame(fp.o, fp.x.map(v => -v), fp.y) : fp; I.plate('TailStrutPlate' + t, fb, I.rr(.040, .100, .008), -.003, .0008, 'RimBlack', cb, .0006); for (const v of [.006, .034]) I.turned('TailStrutBolt' + t + (v < .02 ? 'a' : 'b'), I.frame(fb.at(0, v, 0), fb.x, fb.y), [[.0085, 0], [.0085, .0022], [.0058, .0026], [.0056, .0060], [0, .0062]], 'RimBlack', cb, 6);
    I.tube('TailStrutStud' + t, [my(add(SA, DOWN, .026)), my(SA)], .0052, 'RimBlack', cb, 10); const foot = I.tube('Tailgate_StrutFoot' + t, [my(SQ), my(add(SQ, [.030, 0, -.004])), my(add(SQ, [.088, 0, -.022]))], .0062, 'RimBlack', cb, 10); ride(foot);
    // hinge: arm under the roof edge and its base on the painted flange
    const h = T.rbox('TailHingeArm' + t, [PIVOT[0] + .045, s * .40, B.onTop(PIVOT[0] + .06, .40) - .034], [.11, .034, .008], 'RimBlack', cb, .002); ride(h); }
  // frames 1-60: the gate lifts after the doors have started to open
  for (const [f, v] of [[1, 0], [22, 0], [58, SWING]]) { e.rotation_euler = [0, -v * Math.PI / 180, 0]; e.keyframe_insert('rotation_euler', { index: 1, frame: f }); } e.lock_location = [true, true, true]; e.lock_rotation = [true, false, true]; e.rotation_euler = [0, 0, 0]; return n; }
