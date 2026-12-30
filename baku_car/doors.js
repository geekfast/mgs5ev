// Opening doors: shut-line outlines, inner shells, body openings and hinge pivots.
// Everything is laid out in the side projection (x, z) and pushed inwards along the body normal.
import bpy from 'bpy';
import { Matrix } from 'mathutils';
import * as B from './body.js';
import * as T from './parts.js';
import { DLO, DLOTOP, PANES } from './cuts.js';
const { SX, SZ, WHEELS, WZ, ARCH_R, split, smoothOpen, sdPoly } = B, D = bpy.data, TAU = Math.PI * 2;
const s2 = a => a.map(p => [SX(p[0]), SZ(p[1])]), ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const G = .0024; // half of the shut gap
export const SWING = { Front: 62, Rear: 64 };
const ZB = SZ(468);
// outline of the glasshouse, moved out by half a gap so the chrome stays on the door
const roof = DLOTOP.map((p, i) => { const a = DLOTOP[Math.max(0, i - 1)], b = DLOTOP[Math.min(DLOTOP.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / l * (G + .0002), p[1] + (b[0] - a[0]) / l * (G + .0002)]; });
const roofZ = x => { let i = 0; while (i < roof.length - 2 && roof[i + 1][0] < x) i++; const [a, b] = [roof[i], roof[i + 1]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
const tb = SX(881), tc = SX(1122);
const FL = smoothOpen(s2([[501.2, 174], [493, 215], [490, 290], [492, 380], [498, 440], [500, 468]]), 5);
const BL = [[tb, roofZ(tb)], ...smoothOpen(s2([[880, 60], [874, 110], [867, 160], [862, 195], [855, 245], [850, 320], [848, 400], [848, 468]]), 4)];
const CLt = [[tc, roofZ(tc)], ...smoothOpen(s2([[1130, 62], [1160, 104], [1188, 143], [1203, 162], [1214, 184], [1219, 210], [1219, 238], [1213, 268]]), 4)];
const cx = WHEELS[1], ra = ARCH_R + .062 + G + .0002, arc = []; for (let i = 0; i <= 22; i++) { const a = (103 + 77 * i / 22) * Math.PI / 180; arc.push([cx + ra * Math.cos(a), WZ + ra * Math.sin(a)]); }
const POLY = { Front: [...FL].reverse().concat(roof.filter(p => p[0] < tb - .004), BL), Rear: [...BL].reverse().concat(roof.filter(p => p[0] > tb + .004 && p[0] < tc - .004), CLt, arc, [[cx - ra, ZB]]) };
const at = L => z => { for (let i = 0; i < L.length - 1; i++) if (z <= L[i][1] && z >= L[i + 1][1]) return L[i][0] + (L[i + 1][0] - L[i][0]) * (L[i][1] - z) / (L[i][1] - L[i + 1][1] || 1); return z > L[0][1] ? L[0][0] : L[L.length - 1][0]; };
// the outer skin of the rear door also carries the front part of the arch trim (photo with the door open): its shut line runs on across the trim into the wheel opening
const arcT = []; for (let i = 0; i <= 22; i++) { const a = (107 + 73 * i / 22) * Math.PI / 180; arcT.push([cx + .385 * Math.cos(a), WZ + .385 * Math.sin(a)]); }
const SKIN = [...BL].reverse().concat(roof.filter(p => p[0] > tb + .004 && p[0] < tc - .004), CLt, [[cx - .1010, .795], [cx - .1085, .735]], arcT, [[cx - .385, ZB]]), holeR = (x, z) => (z > WZ ? Math.hypot(x - cx, z - WZ) : Math.abs(x - cx)) - ARCH_R - .0015;
const xF = at(FL), xB = at(BL), sdC = { Front: sdPoly(POLY.Front), Rear: sdPoly(POLY.Rear) }, sdK = { Front: sdC.Front, Rear: sdPoly(SKIN) }, sdD = sdPoly(DLO), sdT = B.sdLine(DLOTOP);
const PN = { Front: 'Glass_FrontDoor', Rear: 'Glass_RearDoor' }, sdW = {}; for (const k in PN) sdW[k] = sdPoly(s2(PANES[PN[k]]), .004); const sdQ = sdPoly(s2(PANES.Glass_Quarter), .004);
export const KINDS = ['Front', 'Rear'];
const dO = (k, x, z) => sdC[k](x, z) + G;                                                     // < 0 on the door skin
const inset = (x, z) => .022 + .118 * (1 - ss(.40, .52, z)) + .023 * (1 - ss(.045, .10, Math.abs(x - xB(z)))); // overlap of the door edge on the body
const ap = (k, x, z) => dO(k, x, z) + inset(x, z);                                             // < 0 inside the opening
// cut the shut lines through every skin the doors cross
export function cutDoors(m) { for (const k of KINDS) { const near = c => c[1] > .5 && c[0] > -1.1 && c[0] < 1.4 && c[2] < 1.62 && Math.abs(sdK[k](c[0], c[2])) < .022;
    const rs = ['paint', 'Cladding', 'ArchTrim', 'SilverTrim', 'Pillars', 'WindowChrome']; split(m, p => sdK[k](p[0], p[2]) - G, near, rs, r => '~' + r); split(m, p => -(sdK[k](p[0], p[2]) + G), near, rs.map(r => '~' + r), 'DoorGap', r => r.slice(1)); } }
const ON = new Set(['paint', 'Cladding', 'ArchTrim', 'SilverTrim', 'Pillars', 'WindowChrome', 'HandleCups', ...Object.values(PN)]);
export function doorOf(c, r) { if (!ON.has(r) || c[1] < .45 || c[0] < -1 || c[0] > 1.3 || c[2] < ZB) return null; return KINDS.find(k => sdK[k](c[0], c[2]) < 0) ?? null; }

// depths below the outer surface
const low = z => 1 - ss(1.05, 1.13, z);
const BAND = .025, mainD = p => .044 + .051 * low(p[2]), jambD = p => .057 + .058 * low(p[2]);
// door edges lean towards the hinge with depth, so the trailing edge clears its neighbour as it swings out
const xR = z => { let x = at(CLt)(z); if (z < .79) x = z > WZ ? cx - Math.sqrt(Math.max(0, ra * ra - (z - WZ) ** 2)) : cx - ra; return x; };
const LEAN = { Front: p => .42 * (1 - ss(.03, .22, xB(p[2]) - p[0])), Rear: p => .42 * (1 - ss(.03, .22, xR(p[2]) - p[0])) };
const flF = p => .038 + .046 * low(p[2] + .03) * (1 - ss(.06, .10, p[0] - xF(p[2]))), flR = p => .038 + .046 * low(p[2] + .03) * (1 - ss(.065, .10, p[0] - xB(p[2])));
const lip = p => p[2] > 1.1 && sdD(p[0], p[2]) < -.0005 && Math.abs(sdT(p[0], p[2])) > .0205 ? .003 : 0;
const CARDZ = { Front: 1.075, Rear: 1.115 }, card = (k, x, z) => Math.max(ap(k, x, z) + .026, z - CARDZ[k] - .02 * (x - (k === 'Front' ? -.4 : .7)));
const armZ = (k, x) => (k === 'Front' ? .748 : .780) + .05 * (x - (k === 'Front' ? -.4 : .6));
// line on the door card where the grey panel meets the dark upper part
export const sweepZ = (k, x) => armZ(k, x) + (k === 'Front' ? .229 - .070 * ss(-.80, .06, x) : .196 + .022 * ss(.27, .92, x));
// the upper card is a thick padded roll that meets the end of the dash
const bulge = (k, x, z, e) => (k === 'Front' ? .026 * (.35 + .65 * ss(-.76, -.62, x)) : .022) * ss(0, .036, z - sweepZ(k, x)) * Math.sqrt(1 - (1 - Math.min(1, Math.max(0, e) / .050)) ** 2);
const cardD = k => p => { const [x, , z] = p, e = -card(k, x, z), u = z - armZ(k, x); return mainD(p) + bulge(k, x, z, e) + .010 * ss(0, .03, e) + .066 * ss(.01, .08, e) * ss(-.10, -.012, u) * (1 - ss(.008, .021, u)) + .020 * ss(0, .06, e) * (1 - ss(.59, .65, z)) - .65 * B.ledgeIn(x, z) * ss(0, .06, e); }; // the card does not follow the hollow of the skin, so it keeps clear of the dash

// offset direction: mostly sideways, so sheets stay parallel where the body rolls into the roof
const flat = p => { const s = p[2] - B.DOORLINE(p[0]); if (Math.abs(s) > .13) return B.grad(...p); const n = [0, 0, 0]; for (const d of [-.05, -.035, -.02, 0, .02, .035, .05]) { const g = B.grad(p[0], p[1], p[2] + d); for (let k = 0; k < 3; k++) n[k] += g[k] / 7; } return n; };
const dir = p => { const n = flat(p), v = [n[0] * .5, n[1], n[2] * .35 * ss(.45, .75, p[2])], l = Math.hypot(...v); return v.map(q => q / l); };
function shell(m, regs, rim, lean) { // sheets at their own depth, joined by walls
  const P = [], F = [], mi = [], mats = [], id = new Map(), nr = new Map(), mat = n => { let i = mats.indexOf(n); if (i < 0) { i = mats.length; mats.push(n); } return i; };
  const N = v => { let n = nr.get(v); if (!n) nr.set(v, n = dir(m.P[v])); return n; }, pos = (v, d) => { const p = m.P[v].map((q, k) => q - N(v)[k] * d); if (lean) p[0] -= lean(m.P[v]) * d; return p; };
  const edge = new Map(); m.F.forEach((f, i) => f.forEach((a, k) => edge.set(a * 4e6 + f[(k + 1) % f.length], i))); const order = Object.keys(regs);
  m.F.forEach((f, i) => { const r = m.R[i], R = regs[r]; if (!R) return; const g = f.map(v => { const k = r + v; let j = id.get(k); if (j === undefined) { j = P.length; P.push(pos(v, R.d(m.P[v]))); id.set(k, j); } return j; }); F.push(R.out ? g : g.reverse()); mi.push(mat(R.mat));
    for (let k = 0; k < f.length; k++) { const a = f[k], b = f[(k + 1) % f.length], j = edge.get(b * 4e6 + a), q = j === undefined ? null : m.R[j]; if (q === r) continue; let base, mt;
      if (q && regs[q]) { if (order.indexOf(q) < order.indexOf(r)) continue; base = regs[q].d; mt = R.wall ?? R.mat; } else { const e = rim(r, q); if (!e) continue; [base, mt] = e; }
      const A = m.P[a], Q = m.P[b], d = [R.d(A), R.d(Q), base(Q), base(A)]; if (Math.abs(d[0] - d[3]) + Math.abs(d[1] - d[2]) < 1e-4) continue;
      const w = [['a', a, d[0]], ['a', b, d[1]], ['b', b, d[2]], ['b', a, d[3]]].map(([t, v, dd]) => { const kk = `w${r}|${q}|${t}${v}`; let n = id.get(kk); if (n === undefined) { n = P.length; P.push(pos(v, dd)); id.set(kk, n); } return n; }); F.push(R.out ? w : w.reverse()); mi.push(mat(mt)); } });
  return { P, F, mi, mats }; }

const rot = (n, t) => n + t;
export function buildDoors(base, cb, ci, trim) {
  const keep = base.F.filter(f => { const p = base.P[f[0]]; return p[1] > .48 && p[0] > -1.06 && p[0] < 1.62 && p[2] < 1.6 && p[2] > .2; }), fresh = () => ({ P: base.P.slice(), F: keep.slice(), R: keep.map(() => 's') });
  // cut everything along one contour; only `from` changes its label, so shared edges stay matched
  const cutAt = (m, d, from, inR, outR) => split(m, p => d(p[0], p[2]), () => true, [...new Set(m.R)], r => from.includes(r) ? inR : r, r => from.includes(r) ? outR ?? r : r);
  const S = d => p => d(p[0], p[2]), put = (n, sh, coll) => { for (const s of [-1, 1]) T.mesh(n + (s < 0 ? '_L' : '_R'), sh.P.map(p => [p[0], p[1] * s, p[2]]), s < 0 ? sh.F.map(f => [...f].reverse()) : sh.F, sh.mats, coll, { mi: sh.mi }); };
  // inner side of each door
  for (const k of KINDS) { const m = fresh(); cutAt(m, (x, z) => dO(k, x, z), ['s'], 'band', 'out'); cutAt(m, (x, z) => ap(k, x, z) + .011, ['band'], 'main'); cutAt(m, (x, z) => sdW[k](x, z) - .001, ['main', 'band'], 'win'); cutAt(m, (x, z) => card(k, x, z), ['main'], 'pad');
    cutAt(m, (x, z) => CARDZ[k] + .02 * (x - (k === 'Front' ? -.4 : .7)) - z, ['main'], 'frame'); cutAt(m, (x, z) => armZ(k, x) + .118 - z, ['pad'], 'upper'); cutAt(m, (x, z) => armZ(k, x) + .124 - z, ['upper'], 'upper', 'strip'); cutAt(m, (x, z) => sweepZ(k, x) - z, ['upper', 'strip'], 'top'); for (const q of [.012, .024, .037]) cutAt(m, (x, z) => sweepZ(k, x) + q - z, ['top'], 'top'); for (const q of [.006, .018, .034, .051]) cutAt(m, (x, z) => card(k, x, z) + q, ['top'], 'top'); cutAt(m, (x, z) => z - armZ(k, x) + .085, ['pad'], 'lower'); for (const q of [.008, .0115, .0145, .0175, .021]) cutAt(m, (x, z) => armZ(k, x) + q - z, ['pad'], 'pad');
    const c = cardD(k); put(`Door_${k}_Inner`, shell(m, { band: { d: () => BAND, mat: 'Paint' }, main: { d: mainD, mat: 'Paint' }, frame: { d: mainD, mat: 'CabPlastic' }, top: { d: c, mat: 'CabLeatherDark' }, upper: { d: c, mat: 'CabLeatherGrey' }, strip: { d: c, mat: 'CabLeatherGrey' }, pad: { d: c, mat: 'CabLeatherDark' }, lower: { d: c, mat: 'CabPlastic' } }, (r, q) => q === 'win' ? [() => .0065, 'Rubber'] : [lip, 'Paint'], LEAN[k]), cb); }
  // body side: sealing flange behind the door edges, and the lining on the cabin side
  { const m = fresh(); cutAt(m, (x, z) => sdK.Rear(x, z) + G + .0015, ['s'], 't', 'out'); cutAt(m, holeR, ['t'], 'wh'); cutAt(m, (x, z) => dO('Rear', x, z), ['t'], 'dr'); // back of the arch trim that swings with the door
    put('Door_Rear_TrimBack', shell(m, { t: { d: () => .010, mat: 'Cladding' } }, () => [() => -.0005, 'Cladding']), cb); }
  const near = (x, z) => Math.min(sdK.Front(x, z), sdK.Rear(x, z)) + G, op = (x, z) => Math.min(ap('Front', x, z), ap('Rear', x, z));
  { const m = fresh(); cutAt(m, (x, z) => near(x, z) - 2 * G, ['s'], 'f', 'out'); cutAt(m, holeR, ['f'], 'wh'); cutAt(m, op, ['f'], 'open'); cutAt(m, (x, z) => op(x, z) - .011, ['f'], 'g'); cutAt(m, (x, z) => -.011 - near(x, z), ['f'], 'bk'); { const pre = { f: 'fl', bk: 'bk', g: 'se' }; split(m, p => p[0] - xB(p[2]), () => true, [...new Set(m.R)], r => pre[r] ? pre[r] + 'F' : r, r => pre[r] ? pre[r] + 'R' : r); }
    put('DoorOpening', shell(m, { bkF: { d: flF, mat: 'Gap', out: 1 }, bkR: { d: flR, mat: 'Gap', out: 1 }, flF: { d: flF, mat: 'Paint', out: 1 }, flR: { d: flR, mat: 'Paint', out: 1 }, seF: { d: p => flF(p) - .004, mat: 'Rubber', out: 1 }, seR: { d: p => flR(p) - .004, mat: 'Rubber', out: 1 } }, (r, q) => q === 'open' ? [jambD, 'Interior'] : q === 'wh' ? null : [lip, 'Gap']), cb); }
  { const m = fresh(), wheel = (x, z) => Math.min(...WHEELS.map(c => z > WZ ? Math.hypot(x - c, z - WZ) : Math.abs(x - c))) - .425;
    cutAt(m, (x, z) => Math.max(Math.min(sdD(x, z) - .026, Math.max(z - 1.12, .30 - z, -.985 - x, x - 1.56), /* around the quarter window, back to the boot trim */ Math.max(1.06 - z, .95 - x, x - 1.62, x - 1.54 - (1.41 - z) * 1.15)), -wheel(x, z)), ['s'], 'in', 'out'); cutAt(m, op, ['in'], 'open'); cutAt(m, sdQ, ['in'], 'win'); cutAt(m, (x, z) => 1.10 - z, ['in'], 'hi');
    put('CabinLining', shell(m, { hi: { d: jambD, mat: 'CabRoofPlastic' }, in: { d: jambD, mat: 'CabPlastic' } }, (r, q) => q === 'win' ? [() => .0065, 'Interior'] : null), ci); }
  // fittings on the door cards and latches
  const inner = (k, x, z, extra = 0) => { const y = B.onSide(x, z), p = [x, y, z], n = dir(p), d = cardD(k)(p) + extra; return p.map((v, i) => v - n[i] * d); };
  trim(cb, inner, armZ); // cards, handles and switches: interior.js
  for (const s of [-1, 1]) for (const k of KINDS) { const t = `_${k}` + (s < 0 ? '_L' : '_R'), my = p => [p[0], p[1] * s, p[2]], fr = k === 'Front', bx = (n, p, d, m, b = .003, r) => T.rbox(n + t, my(p), d, m, cb, b, r);
    // latch on the door's trailing edge, striker on the body
    const lz = .80, lx = (fr ? xB(lz) - .045 : cx + Math.cos(Math.acos(Math.max(-1, -Math.sqrt(ra * ra - (lz - WZ) ** 2 > 0 ? ra * ra - (lz - WZ) ** 2 : 0) / ra))) * ra - .022) - G - .006, ly = B.onSide(lx, lz); if (fr) { bx('Latch', [lx - .031, ly - .062, lz], [.004, .036, .080], 'Silver', .001); bx('LatchSlot', [lx - .0298, ly - .062, lz], [.004, .022, .012], 'Gap', .001); } }
}
// pivots: axis just under the widest point of the skin, so the leading edge tucks in behind the panel ahead
const AX = { Front: [xF(.65) + .056, .897], Rear: [xB(.65) + .058, .897] };
export function hang(coll, cb) {
  const names = [...D.objects].map(o => o.name), out = {};
  for (const s of [-1, 1]) for (const k of KINDS) { const t = s < 0 ? '_L' : '_R', [ax, ay] = AX[k], e = D.objects.new(`Hinge_${k}${t}`, null); coll.objects.link(e); e.empty_display_type = 'SINGLE_ARROW'; e.empty_display_size = .35; e.location = [ax, ay * s, .55];
    // gooseneck straps: arcs around the pivot, so they always run through the same slot in the pillar
    const P = [], F = []; for (const z of [.60, .82]) { const o = P.length, n = 14; for (let i = 0; i <= n; i++) { const a = (200 + 48 * i / n) * Math.PI / 180; for (const [r, h] of [[.064, -.018], [.074, -.018], [.074, .018], [.064, .018]]) P.push([ax + r * Math.cos(a), (ay + r * Math.sin(a)) * s, z + h]); } for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const l = (j + 1) % 4, f = [o + i * 4 + j, o + i * 4 + l, o + i * 4 + 4 + l, o + i * 4 + 4 + j]; F.push(s > 0 ? f : f.reverse()); } F.push([o, o + 1, o + 2, o + 3], [3, 2, 1, 0].map(q => o + n * 4 + q)); }
    T.mesh(`HingeStrap_${k}${t}`, P, F, 'RimBlack', cb, { smooth: false });
    const mine = n => n.endsWith(t) && (n.startsWith(`Door_${k}`) || n === PN[k] + t || n === `Handle_${k}${t}` || n === `HingeStrap_${k}${t}` || (k === 'Front' && n.startsWith('Mirror')) || (/^(Speaker|Release|Switch|Latch)/.test(n) && n.endsWith(`_${k}${t}`)));
    const kids = [...names, `HingeStrap_${k}${t}`].filter(mine); for (const n of kids) { const o = D.objects.get(n); o.parent = e; o.matrix_parent_inverse = Matrix([[1, 0, 0, -ax], [0, 1, 0, -ay * s], [0, 0, 1, -.55], [0, 0, 0, 1]]); } out[e.name] = kids.length;
    // frames 1-60: front doors swing first, rear doors follow
    const f0 = k === 'Front' ? 6 : 18; for (const [f, v] of [[1, 0], [f0, 0], [f0 + 34, SWING[k]]]) { e.rotation_euler = [0, 0, v * s * Math.PI / 180]; e.keyframe_insert('rotation_euler', { index: 2, frame: f }); } e.lock_location = [true, true, true]; e.lock_rotation = [true, true, false]; e.rotation_euler = [0, 0, 0]; }
  return out; }
