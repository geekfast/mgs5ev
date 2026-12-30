// MG S5 EV body: one implicit surface, sampled on a box grid, then cut into panels.
// Nose = -X, ground = Z0. Pixel helpers convert coordinates traced from the reference views.
export const SX = p => (p - 801) * 0.003008, SZ = p => (554 - p) * 0.00298;   // side view
export const FY = p => (p - 716) * 0.00171, FZ = p => (975 - p) * 0.0017;     // front view
export const RY = p => (p - 711) * 0.00171, RZ = FZ;                          // rear view
export const TX = p => (p - 800.5) * 0.003835, TY = p => (299 - p) * 0.003835; // top view
export const WHEELS = [SX(333) + .0097, SX(1247) - .0097], WZ = 0.338, ARCH_R = 0.402;

const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * h * k / 6; };
const smin = (a, b, k) => -smax(-a, -b, k);
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
const gauss = (x, s) => Math.exp(-(x * x) / (s * s));
function poly(pts) { // Lagrange through n points
  return x => { let s = 0; for (let i = 0; i < pts.length; i++) { let l = pts[i][1]; for (let j = 0; j < pts.length; j++) if (i !== j) l *= (x - pts[j][0]) / (pts[i][0] - pts[j][0]); s += l; } return s; };
}
function spline(pts) { // natural cubic
  const n = pts.length, x = pts.map(p => p[0]), y = pts.map(p => p[1]), u = Array(n).fill(0), m = Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) { const s = (x[i] - x[i - 1]) / (x[i + 1] - x[i - 1]), p = s * m[i - 1] + 2; m[i] = (s - 1) / p;
    u[i] = (6 * ((y[i + 1] - y[i]) / (x[i + 1] - x[i]) - (y[i] - y[i - 1]) / (x[i] - x[i - 1])) / (x[i + 1] - x[i - 1]) - s * u[i - 1]) / p; }
  for (let i = n - 2; i >= 0; i--) m[i] = m[i] * m[i + 1] + u[i];
  return q => { if (q <= x[0]) return y[0]; if (q >= x[n - 1]) return y[n - 1]; let i = 0; while (q > x[i + 1]) i++;
    const h = x[i + 1] - x[i], a = (x[i + 1] - q) / h, b = 1 - a; return a * y[i] + b * y[i + 1] + ((a * a * a - a) * m[i] + (b * b * b - b) * m[i + 1]) * h * h / 6; };
}
const S = (a, b) => [SX(a), SZ(b)];
const hoodP = poly([S(62, 279), S(130, 237), S(260, 203), S(443, 177)]), hx = SX(443), hs = (hoodP(hx) - hoodP(hx - .01)) / .01;
const hood = x => x < hx ? hoodP(x) : hoodP(hx) + hs * (x - hx) - 1.2 * (x - hx) ** 2;
const wsP = poly([S(443, 180), S(560, 101), S(700, 38)]);
const roofP = poly([S(700, 33), S(1000, 14), S(1330, 42)]);
const rwP = poly([S(1385, 66), S(1490, 149), S(1530, 184)]);
const wsV = SX(760);
const Tc = (x, lift = 0) => { const w = x < wsV ? wsP(x) : 9, r = x > SX(1250) ? rwP(x) : 9;
  let t = smin(roofP(x), Math.min(w, 3), .05); t = smin(t, Math.min(r, 3), .035); return smax(hood(x) + lift, t, .025); };
const bow = spline([[-2.3, .06], [-1.7, .12], [-1.05, .17], [-.35, .02], [.3, 0], [1.2, 0], [1.75, -.10], [2.25, -.16]]);
// bonnet muscle: a crease runs from the inner lamp tip over the shut line and back towards the screen; outside it the bonnet climbs to a crest and falls off again to the side gap
const soft = (v, e) => (v + Math.sqrt(v * v + e)) / 2;
export const FOOT = spline([[-2.20, .410], [-2.124, .431], [-2.012, .462], [-1.87, .492], [-1.764, .511], [-1.60, .534], [-1.40, .552], [-1.10, .566], [-.60, .575]]);
const RISE = spline([[-2.20, .112], [-1.87, .112], [-1.60, .110], [-1.30, .106], [-.60, .100]]);
export const muscle = (x, y) => { if (x > -.6 || x < -2.25) return 0; const a = FOOT(x), w = RISE(x), r = .80, v = sstep(-2.21, -1.71, x) * (1 - .60 * sstep(-1.80, -1.05, x)) * (1 - sstep(-1.0, -.6, x)), e = .00008 + .0014 * sstep(-1.85, -1.20, x);
  return .50 * (soft(y - a, e) - (1 + r) * soft(y - a - w, .0009) + r * soft(y - a - w - w / r, .0040)) * v; };
// along the front pillar the screen stays wide and rolls into the side over a tight corner
const PIL = (x, a = -1.70, b = -.96) => sstep(a, b, x) * (1 - sstep(-.62, -.05, x));
export function top(x, y) { const q = y / .8; let z = Tc(x - bow(x) * q * q, muscle(x, y)) - ((x < -1 ? .085 : .085 + .035 * sstep(-1, -.3, x)) - .07 * PIL(x)) * y * y;
  // deck under the rear glass: nearly level out to a lip, then the face drops to the light bar
  if (x > 1.7) z = smax(z, 1.155 + .20 * (2.19 - x - .20 * y * y - .40 * y ** 8) - .070 * y * y, .022);
  return z; }
// ridge at s = 0: the surface falls away on both sides (over: above it, under: below it), eps rounds the edge
const ridge = (s, hiA, hiW, loA, loW, eps) => { const q = Math.sqrt(s * s + eps * eps) - eps * .5, [A, W] = s > 0 ? [hiA, hiW] : [loA, loW], t = Math.max(q, 0) / W; return -A * t * Math.exp(1 - t); };
// same idea for unequal flanks: both sides meet without a step, however different their slopes are
const crest = (s, hiA, hiW, loA, loW, eps) => { const q = Math.sqrt(s * s + eps * eps), a = (q + s) / 2 / hiW, b = (q - s) / 2 / loW; return -hiA * a * Math.exp(1 - a) - loA * b * Math.exp(1 - b); };
const SHOULDER = x => 1.030 + .035 * x;
// behind the rear door the shoulder climbs over the lamp and meets the lip of the tailgate
// on the front wing it runs on over the wheel and sinks towards the tip of the lamp
export const CREASE = x => SHOULDER(x) + .022 * sstep(1.40, 1.92, x) - .032 * (1 - sstep(-1.80, -.95, x));
const LIP = y => 1.156 - .070 * y * y;                                         // height of the tailgate lip at half width y
export const DOORLINE = spline([[-1.1, .472], [-.6, .483], [-.2, .498], [.1, .514], [.33, .529], [.6, .562], [.78, .600], [1.0, .660]]);
// Door hollow. Above the crease an even plane leans in over the height LEDGE; it opens in a round corner just behind the front shut line and runs out to a point ahead of the rear wheel.
const LEDGE = x => .130 * (1 - (1 - clamp((x + .893) / .27, 0, 1)) ** 2.4) * (1 - (1 - clamp((.876 - x) / .86, 0, 1)) ** 1.9);
const pos = (s, e) => (s + Math.sqrt(s * s + e * e)) / 2;                       // max(s, 0) with a rounded corner
export function ledgeIn(x, z) { const D = DOORLINE(x), s = z - D, H = LEDGE(x), hq = sstep(-.9, 1.75, x); if (H < 1e-4 || z > .95) return 0;
  { const sl = .225 + 2 * (.47 - .14 * hq) * (.63 - D - H / 2), on = sstep(-.915, -.815, x); return on * sl * H * smin(pos(s, .005) / H, 1, .8) * (1 - sstep(D + .8 * H, .94, z)); } }
function hollow(x, z) { if (x < -.96 || x > 1.0) return 0; const s = z - DOORLINE(x); let w = -ledgeIn(x, z);
  { const t = pos(-s, .006) / .105; w -= sstep(-.95, -.77, x) * (1 - sstep(.58, .97, x)) * .027 * t * Math.exp(1 - t); }  // below the crease the panel tucks in down to the cladding
  return w; }
// silver accent on the sill (x, z): arched upper edge, nearly level lower edge, and between them the edge where the upper facet turns under
export const SILLTOP = spline([[-.762, .2835], [-.70, .2935], [-.575, .3070], [-.37, .3215], [-.15, .3310], [.15, .3370], [.40, .3370], [.56, .3310], [.68, .3170], [.779, .2935]]), SILLLOW = x => .2815 + .0060 * (x + .762);
export const SILLEDGE = x => SILLLOW(x) + .66 * (SILLTOP(x) - SILLLOW(x));
function sill(x, z) { if (x < -.762 || x > .779 || z > .46) return 0; const h = clamp((SILLTOP(x) - SILLLOW(x)) / .052, 0, 1.1), s = z - SILLEDGE(x), up = pos(s, .003), dn = pos(-s, .003);
  return .025 * h * h * (3 - 2 * Math.min(h, 1)) * (1 - smin(up / .080, 1, .9)) * (1 - smin(dn / .085, 1, .9)); }
export function width(x, z) {
  const hq = sstep(-.9, 1.75, x), lo = .9075 - (.47 - .14 * hq) * (smin(z, 1.17, .10) - .63) ** 2; // the belt curve stops at the glass; rear haunch keeps its width up to the lamps
  const up = .818 - .44 * (z - 1.1) - .10 * (z - 1.1) ** 2 - .012 * sstep(.1, .7, x) - .012 * sstep(.8, 1.6, x) - .02 * (1 - sstep(-1.0, -.3, x)) + .046 * hq * (1 - sstep(.88, 1.38, z)); // cabin sides stay almost parallel, the shoulder flares out below the glass
  let w = smin(lo, up, .065);
  if (x < -1.5) w -= 1.05 * (-1.5 - x) ** 3; if (x > 1.45) w -= .55 * (x - 1.45) ** 3;
  w += hollow(x, z) + sill(x, z);
  { const s = z - CREASE(x); const t = sstep(1.15, 1.88, x); const fr = 1 - sstep(-1.10, -.72, x); w += sstep(-1.78, -1.20, x) * ((1 - t) * ((1 - fr) * ridge(s, .0035, .05, .0065, .055, .005) + fr * crest(s, .016, .05, .0025, .055, .003 + .016 * (1 - sstep(-1.48, -1.08, x)))) + t * crest(s, .021, .045, .004, .055, .0028)); } // shoulder line below the glass; over the lamp it turns into a shelf that leans in towards the pillar
  if (x > 1.6) w += sstep(1.66, 2.02, x) * (.004 * gauss(z - .716, .10) + ridge(z - .716, .010, .042, .007, .06, .007)); // the shelf under the lamps runs round the corner and fades before the wheel
  if (x > 1.72 && z < .64) { const L = jointSide(x), zc = L - .016, v = s3(1.74, 1.98, x); w -= v * (z < zc ? Math.min(.009, .13 * (zc - z)) : z < L ? .0012 * (z - zc) / .016 : .0012 * (1 - s3(L + .0015, L + .0105, z))); } // the same crease runs round the corner and fades towards the wheel
  for (const c of WHEELS) { const r = Math.hypot(x - c, z - WZ); w += .007 * gauss(r - .46, .10) * sstep(.2, .45, z); }
  return w; }
const nose = spline([[.18, SX(76)], [.255, SX(65)], [.30, SX(62)], [.35, SX(64)], [.45, SX(66)], [.56, SX(66)], [.68, SX(61)], [.78, SX(57.5)], [.9, SX(58)], [1.1, SX(62)]]);
const tail = spline([[.18, SX(1470)], [.30, SX(1511)], [.35, SX(1524)], [.40, SX(1533)], [.48, SX(1540.5)], [.545, SX(1539)], [.62, SX(1544)], [.70, SX(1543.5)], [.765, SX(1534)], [.82, SX(1530)], [.92, SX(1530)], [1.02, SX(1531)], [1.12, SX(1530)], [1.2, SX(1529)]]);
const recess = (y, z) => .018 * (1 - sstep(.950, 1.012, z)) * sstep(.74, .93, z) * (1 - sstep(.30, .690, y)); // panel tucks in under the light bar
// Bumper sculpture. Signed distances to the ridge (lamp tip -> grille corner) and to the shelf under the facet.
// crease between the plate panel and the facet, half width y at height z: from the corner of the grille it climbs inwards and passes inside the tip of the lamp; below the corner it runs down beside the grille to the point of the lip
const RIDGE = spline([[.19, .585], [.30, .592], [.365, .604], [.43, .621], [.480, .6275], [.510, .6150], [.56, .584], [.62, .543], [.72, .476], [.80, .430]]);
// the lip as three curves in the front view (metres): brow over the lamp z(y), outer edge y(z), shelf below the facet z(y)
const BROW = spline([[.20, .722], [.40, .731], [.541, .7430], [.637, .7550], [.69, .7605], [.75, .7635], [.80, .7645], [.90, .7650]]), OUTER = spline([[.38, .845], [.44, .8465], [.50, .8470], [.55, .8460], [.62, .8385], [.69, .8250], [.74, .8130], [.80, .7980]]), SHELF = spline([[.50, .354], [.55, .359], [.608, .367], [.64, .373], [.71, .386], [.787, .405], [.826, .421], [.88, .448]]);
// distance inside the lip (> 0 on the lamp and facet side), with rounded corners
export const inLip = (y, z) => smin(smin((BROW(y) - z) * .99, (OUTER(z) - y) * .985, .07), (z - SHELF(y)) * .975, .052);
export const facet = (y, z) => (y - RIDGE(z)) * .84;                           // > 0 on the facet
const rise = (v, e, w) => 1 - Math.exp(-(v + Math.sqrt(v * v + e)) / 2 / w);   // 0 outside, climbs to 1 over the width w, edge rounded by e
const sweep = y => .18 * y * y + .35 * y ** 4;                                 // how far the nose falls back towards the corner
const FDEEP = spline([[.36, .058], [.45, .058], [.52, .050], [.60, .032], [.68, .013], [.76, .006]]), FOUT = .840;
function sculpt(y, z) { // > 0 pushes the face inwards
  if (z > .86 || z < .19) return 0; const yr = RIDGE(z), r = facet(y, z), q = inLip(y, z), up = sstep(.54, .73, z), L = FOUT - yr;
  // facet: a straight chord from the crease to the outer edge, set back by FDEEP there; round the lamp it keeps more of the curve of the nose
  const e = .004 + .030 * sstep(.56, .72, z), t = pos(y - yr, e) / L, flat = 1 - .75 * sstep(.54, .68, z), yc = Math.min(y, FOUT), bulge = y > yr ? sweep(yr) + (sweep(FOUT) - sweep(yr)) * (yc - yr) / L - sweep(yc) : 0;
  const fd = FDEEP(z) * Math.min(t, 1.15) + flat * bulge, wall = (0.95 + .25 * sstep(.50, .66, z)) * pos(q, 0.0035); let d = smin(wall, fd, 0.8 * fd + 1e-4);
  // plate panel sits back behind the crease; its upper edge carries the line of the lamp on towards the middle and fades out
  const k = sstep(.27, .50, y); d += .010 * rise(-r, .000016, .030) * sstep(.38, .50, z) * (1 - up);
  const m = .012 * up * ((1 - k) * (1 - sstep(.66, .78, z)) + k * rise(q, .000016, .012)); d = smax(d, m, .6 * m + 1e-5); // blend only where the brow step exists, so the crease stays sharp
  d -= .018 * (1 - sstep(.258 + .030 * sstep(.46, .70, y), .290 + .034 * sstep(.46, .70, y), z)) * (1 - sstep(.52, .82, y)); return d; }                      // splitter ledge
export const noseX = (y, z) => nose(z) + sweep(y) + sculpt(Math.abs(y), z);
// lower rear bumper, traced from the straight rear photo (metres, half width y): joint between paint and cladding, height of the reflectors, crease below them, outline of the silver trim
const cat = (p, n = 6) => { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; o.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); } } o.push(p[p.length - 1]); return o; };
const lerpOn = L => u => { if (u <= L[0][0]) return L[0][1]; if (u >= L[L.length - 1][0]) return L[L.length - 1][1]; let a = 0, b = L.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (L[m][0] > u) b = m; else a = m; } return L[a][1] + (L[b][1] - L[a][1]) * (u - L[a][0]) / (L[b][0] - L[a][0]); };
const s3 = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const JOINT = lerpOn(cat([[0, .4875], [.20, .4877], [.33, .4887], [.40, .4920], [.450, .5030], [.488, .5215], [.530, .5440], [.575, .5525], [.64, .5560], [.72, .5595], [.780, .5632], [.794, .5630], [.806, .5430], [.818, .5150], [.830, .4990], [.845, .4935], [.95, .4930]]));
const jointSide = x => .489 + .0045 * s3(1.72, 1.95, x), roundK = y => s3(.838, .872, y), foldZ = y => .444 + .034 * s3(.52, .72, y);
export const rearJoint = (x, y) => JOINT(y) * (1 - roundK(y)) + jointSide(x) * roundK(y);
export const rearFold = (x, y) => foldZ(y) * (1 - roundK(y)) + (jointSide(x) - .016) * roundK(y);
export const reflH = y => .029 * s3(.538, .66, y) * (1 - s3(.780, .797, y));
export const SILVTOP = [[-.5, .426], ...cat([[.56, .426], [.61, .4257], [.645, .4238], [.672, .4185], [.697, .4040], [.718, .3795], [.731, .3527], [.7365, .3405]])];
const silvD = sdPoly([...SILVTOP, [.7375, .10], [-.5, .10]]);
export const scoopD = (y, z) => silvD(y, z) - .018;                           // < 0 inside the scoop that frames the trim
function under(y, z) { // > 0 pushes the bumper inwards
  if (z > .64 || z < .20) return 0; const L = JOINT(y), zc = foldZ(y), h = L - zc, A = .0012 + .0088 * s3(.555, .700, y) * (1 - s3(.750, .795, y)), top = L + reflH(y) + .0015;
  let d = z < zc ? 0 : z < L ? A * (z - zc) / h : A * (1 - s3(top, top + .016, z));           // the cladding leans out from under the reflector to the crease
  if (z < .46 && y < .78) d += .026 * clamp((z - .343) / .083, 0, 1) * clamp(-(silvD(y, z) - .018) / .018, 0, 1); // scoop: a shaded step above the trim, then a face that comes out again towards the bottom
  if (z < zc) d += Math.min(.012, .16 * (zc - z)) * s3(.735, .84, y);                          // the corner tucks in below the crease
  return d - .013 * gauss(z - .348, .028) * (1 - s3(.74, .80, y)); }
export const tailX = (y, z) => tail(z) + (.008 + ridge(z - .716, .013, .042, .008, .06, .007)) * gauss(z - .716, .11) - recess(Math.abs(y), z) - .20 * y * y - .40 * y ** 8 - under(Math.abs(y), z);
export function f(x, y, z) {
  y = Math.abs(y); const e = .01, T = top(x, y), dT = (top(x + e, y) - T) / e;
  const a = (z - T) / Math.sqrt(1 + dT * dT), b = (y - width(x, z)) * .93, c = x > -1.35 ? -.3 : (noseX(y, z) - x) * .96, d = (x - tailX(y, z)) * .96;
  const lip = sstep(1.78, 1.98, x) * (1 - sstep(1.15, 1.25, z)); // the lip stays crisp round the corner
  let g = smax(a, b, (x < -.95 ? .11 : .10 - .045 * sstep(-.6, .5, x)) - .06 * PIL(x, -1.22, -.90) - .037 * lip); g = smax(g, c, .05); return smax(g, d, .045 - .020 * sstep(.95, 1.05, z)); }

const softq = (v, l, k) => { const a = Math.abs(v); return a < l ? v : Math.sign(v) * (l + (a - l) * k); };
function trace(O) { const Q = [softq(O[0], 1.3, .25), O[1] * .35, O[2] < .6 ? O[2] : .6 + (O[2] - .6) * (.2 + .55 * sstep(1.7, 2.25, O[0]) * (1 - sstep(1.0, 1.60, O[2])))]; // flatter rays at the tail so the recess is not folded; the change is gradual, a short one turns faces over above the lamps
  let lo = 0, hi = 1, t = 0; const p = t => f(O[0] + (Q[0] - O[0]) * t, O[1] + (Q[1] - O[1]) * t, O[2] + (Q[2] - O[2]) * t);
  // coarse bracket, then Illinois false position (about 15 evaluations instead of 45)
  let a = p(0), b = -1; for (let i = 1; i <= 14; i++) { t = i / 14; const q = p(t); if (q < 0) { hi = t; b = q; break; } lo = t; a = q; }
  for (let i = 0, side = 0; i < 12 && hi - lo > 1e-7; i++) { t = (lo * b - hi * a) / (b - a); const q = p(t); if (Math.abs(q) < 1e-7) { hi = t; break; }
    if (q < 0) { hi = t; b = q; if (side < 0) a /= 2; side = -1; } else { lo = t; a = q; if (side > 0) b /= 2; side = 1; } }
  return [0, 1, 2].map(k => O[k] + (Q[k] - O[k]) * hi); }
export function grad(x, y, z) { const e = .0015, g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)];
  if (Math.abs(y) < 1e-6) g[1] = 0; const l = Math.hypot(...g) || 1; return [g[0] / l, g[1] / l, g[2] / l, l / (2 * e)]; }

// ---- half-body mesh with splittable regions
export function buildHalf(NX = 400, NY = 90, NZ = 150) {
  const X0 = -2.32, X1 = 2.32, Z0 = .19, Z1 = 1.78, P = [], F = [], id = new Map();
  const ex = i => { const t = i / NX * 2 - 1; return X1 * (t * .8 + .2 * Math.sin(t * Math.PI / 2)); };
  // start height of row k in column i: rows KD, KT and KS are steered onto the door line, the shelf under the tail lamps and the shoulder line, the rest spread evenly between them
  const KD = Math.round((.53 - Z0) / (Z1 - Z0) * NZ), KT = Math.round((.70 - Z0) / (Z1 - Z0) * NZ), KS = Math.round((1.10 - Z0) / (Z1 - Z0) * NZ), rows = new Map();
  const zRow = (i, j, k, zb) => { if (k === NZ) return Z1; let c = rows.get(i * 1e3 + j); if (!c) { const x = ex(i), at = q => zb + (Z1 - zb) * q / NZ, aim = (z0, goal, w) => { if (w <= 0) return z0; let z = goal; for (let n = 0; n < 5; n++) z += goal - trace([x, j / NY, z])[2]; return z0 + (z - z0) * w; };
      const toCrease = (z0, w) => { if (w <= 0) return z0; let z = z0; for (let n = 0; n < 7; n++) { const p = trace([x, j / NY, z]), t = sstep(1.86, 2.02, p[0]); z += CREASE(p[0]) * (1 - t) + LIP(Math.abs(p[1])) * t - p[2]; } return z0 + (z - z0) * w; };
      c = [[0, zb], [KD, aim(at(KD), DOORLINE(x), sstep(-1.45, -1.05, x) * (1 - sstep(.88, 1.3, x)))], [KT, aim(at(KT), .716, sstep(1.30, 1.62, x))], [KS, toCrease(at(KS), sstep(-1.95, -1.6, x))], [NZ, Z1]]; rows.set(i * 1e3 + j, c); }
    let n = 0; while (n < 3 && k > c[n + 1][0]) n++; const [a, b] = [c[n], c[n + 1]]; return a[1] + (b[1] - a[1]) * (k - a[0]) / (b[0] - a[0]); };
  const V = (i, j, k) => { const key = i * 1e6 + j * 1e3 + k; let v = id.get(key); if (v !== undefined) return v;
    const zb = Z0 + .024 * (1 - sstep(-2.0, -1.88, ex(i))) + .022 * (1 - sstep(-2.2, -1.95, ex(i))) + .105 * sstep(1.60, 1.76, ex(i)), p = trace([ex(i), j / NY, zRow(i, j, k, zb)]); // sill line climbs behind the rear wheel
    if (j === 0) p[1] = 0; v = P.length; P.push(p); id.set(key, v); return v; };
  for (let i = 0; i < NX; i++) { for (let k = 0; k < NZ; k++) F.push([V(i, NY, k), V(i, NY, k + 1), V(i + 1, NY, k + 1), V(i + 1, NY, k)]);
    for (let j = 0; j < NY; j++) F.push([V(i, j, NZ), V(i + 1, j, NZ), V(i + 1, j + 1, NZ), V(i, j + 1, NZ)]); }
  for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) { F.push([V(0, j, k), V(0, j, k + 1), V(0, j + 1, k + 1), V(0, j + 1, k)]);
    F.push([V(NX, j, k), V(NX, j + 1, k), V(NX, j + 1, k + 1), V(NX, j, k + 1)]); }
  return { P, F, R: F.map(() => 'paint') };
}
export function split(m, d, sel, from, inR, outR) {
  const { P, F, R } = m, cache = new Map(), cut = new Map(), n0 = F.length;
  const val = v => { let q = cache.get(v); if (q === undefined) { q = d(P[v]); if (Math.abs(q) < 2e-5) q = 2e-5; cache.set(v, q); } return q; };
  const mid = (a, b) => { const k = a < b ? a * 4e6 + b : b * 4e6 + a; let c = cut.get(k); if (c !== undefined) return c;
    let A = P[a], B = P[b], da = val(a), l = 0, h = 1, t; for (let i = 0; i < 14; i++) { t = (l + h) / 2; const q = d([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]); if ((q > 0) === (da > 0)) l = t; else h = t; }
    const p = [0, 1, 2].map(i => A[i] + (B[i] - A[i]) * t), g = grad(...p), e = f(...p) / g[3]; if (Math.abs(e) < .003) for (let i = 0; i < 3; i++) p[i] -= g[i] * e;
    c = P.length; P.push(p); cache.set(c, 0); cut.set(k, c); return c; };
  const lab = (q, r) => typeof q === 'function' ? q(r) : q; // labels may depend on the region being cut
  const doFace = (fi, vs, r) => { const s = vs.map(v => val(v) > 0), n = vs.length; let x = 0; for (let i = 0; i < n; i++) if (s[i] !== s[(i + 1) % n]) x++;
    const put = (v, q) => { if (v.length < 3) return; if (fi >= 0) { F[fi] = v; R[fi] = q; fi = -1; } else { F.push(v); R.push(q); } };
    if (!x) return put(vs, s[0] ? lab(outR ?? r, r) : lab(inR, r));
    if (x > 2) { const keep = fi; for (let i = 1; i < n - 1; i++) { doFace(i === 1 ? keep : -1, [vs[0], vs[i], vs[i + 1]], r); } return; }
    const A = [], B = []; for (let i = 0; i < n; i++) { const a = vs[i], b = vs[(i + 1) % n]; (s[i] ? A : B).push(a); if (s[i] !== s[(i + 1) % n]) { const c = mid(a, b); A.push(c); B.push(c); } }
    put(A, lab(outR ?? r, r)); put(B, lab(inR, r)); };
  const C = m.C ??= []; // centroid cache, dropped for faces that change
  for (let i = 0; i < n0; i++) { if (!from.includes(R[i])) continue; const v = F[i]; let c = C[i]; if (!c || c.f !== v) { c = [0, 0, 0]; for (const q of v) for (let k = 0; k < 3; k++) c[k] += P[q][k] / v.length; c.f = v; C[i] = c; }
    if (sel(c)) doFace(i, v, R[i]); } }

// ---- 2D shapes
export function smoothClosed(p, n = 8) { const o = [], L = p.length; for (let i = 0; i < L; i++) { const a = p[(i + L - 1) % L], b = p[i], c = p[(i + 1) % L], d = p[(i + 2) % L]; for (let k = 0; k < n; k++) o.push(cr(a, b, c, d, k / n)); } return o; }
export function smoothOpen(p, n = 8) { const o = [], L = p.length; for (let i = 0; i < L - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(L - 1, i + 2)]; for (let k = 0; k < n; k++) o.push(cr(a, b, c, d, k / n)); } o.push(p[L - 1]); return o; }
const cr = (a, b, c, d, t) => a.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t));
export function sdPoly(p, r = 0) { const n = p.length; return (x, y) => { let d = 1e9, s = 1; for (let i = 0, j = n - 1; i < n; j = i++) { const ex = p[j][0] - p[i][0], ey = p[j][1] - p[i][1], wx = x - p[i][0], wy = y - p[i][1];
  const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1), 0, 1), bx = wx - ex * t, by = wy - ey * t; d = Math.min(d, bx * bx + by * by);
  const c1 = y >= p[i][1], c2 = y < p[j][1], c3 = ex * wy > ey * wx; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s; } return s * Math.sqrt(d) - r; }; }
export function sdLine(p) { return (x, y) => { let d = 1e9, s = 1; for (let i = 0; i < p.length - 1; i++) { const ex = p[i + 1][0] - p[i][0], ey = p[i + 1][1] - p[i][1], wx = x - p[i][0], wy = y - p[i][1];
  const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1), q = Math.hypot(wx - ex * t, wy - ey * t); if (q < d - 1e-9) { d = q; s = ex * wy > ey * wx ? 1 : -1; } } return s * d; }; }
// surface point for a side (x,z), front/rear (y,z) or top (x,y) coordinate
export function onSide(x, z) { let a = 1.1, b = 0; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (f(x, m, z) > 0) a = m; else b = m; } return a; }
export function onEnd(y, z, s) { let a = 2.4 * s, b = 0; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (f(m, y, z) > 0) a = m; else b = m; } return a; }
export function onTop(x, y) { let a = 1.8, b = .5; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (f(x, y, m) > 0) a = m; else b = m; } return a; }
