// Panel, glass, lamp and trim cuts. Coordinates are pixels in the reference views.
import { SX, SZ, FY, FZ, RY, RZ, TX, WHEELS, WZ, ARCH_R, inLip, facet, rearJoint, rearFold, reflH, scoopD, SILVTOP, SILLTOP, SILLLOW, SILLEDGE, split, smoothClosed, smoothOpen, sdPoly, sdLine } from './body.js';
import { PANO, SEAM, PANES as PANES_R } from './roof.js';
const s2 = a => a.map(p => [SX(p[0]), SZ(p[1])]), f2 = a => a.map(p => [FY(p[0]), FZ(p[1])]), r2 = a => a.map(p => [RY(p[0]), RZ(p[1])]);
// polygon with rounded corners, points are [u, v, size of the corner]
export const rounded = (p, n = 6) => p.flatMap(([x, y, r = 0], i) => { if (!r) return [[x, y]]; const to = q => { const l = Math.hypot(q[0] - x, q[1] - y), t = Math.min(r, l * .48) / l; return [x + (q[0] - x) * t, y + (q[1] - y) * t]; }, a = to(p[(i + p.length - 1) % p.length]), b = to(p[(i + 1) % p.length]);
  return Array.from({ length: n + 1 }, (_, k) => { const t = k / n; return [0, 1].map(c => (1 - t) ** 2 * a[c] + 2 * t * (1 - t) * [x, y][c] + t * t * b[c]); }); });
// the outer corner of the grille is one long curve that starts high and runs out into the base (metres)
export const GCURVE = smoothOpen([[.6300, .4920], [.6345, .4760], [.6260, .4420], [.6010, .4000], [.5640, .3610], [.5150, .3300], [.4600, .3160], [.4150, .3128]], 6);
export const GRILLE = [[FY(738), FZ(681)], [.6120, .4998], ...GCURVE, [FY(758), FZ(791)], [FY(746), FZ(772)]], SLIT = f2([[600, 798], [1044, 798], [1022, 811], [600, 811]]);
export const HEAD = f2([[1003, 470], [1100, 434], [1185, 412], [1216, 414], [1222, 424], [1207, 449], [1191, 466.5], [1177, 462.5], [1160, 459.5], [1138, 461.5], [1100, 468], [1040, 473.2]]);
const DRL = [[[1100.5, 440.5], [1050, 457.8], [1019.5, 467.5], [1020, 468.3], [1056, 463.4], [1097, 452.5]], [[1161, 431], [1106, 446.5], [1101.7, 456], [1156, 444]], [[1201.5, 417.8], [1170, 426.5], [1163.5, 439.5], [1200, 431]]].map(f2);
// lower lamp in metres (y, z): black frame with a chin, the lens opening inside it, and the air curtain that carries the outer edge on down to a point
const PODFRAME = rounded([[.541, .7325, .003], [.690, .7520, .060], [.785, .7545, .034], [.8130, .690, .02], [.8245, .6370], [.745, .6365], [.654, .6420, .022]]), POD = rounded([[.558, .7300, .002], [.690, .7440, .06], [.7785, .7460, .034], [.8130, .6500, .006], [.650, .6500, .026]]);
const BLADE = rounded([[.7420, .6375], [.7585, .5840, .03], [.7840, .5320, .03], [.8060, .5020, .012], [.8225, .4850, .006], [.8310, .5020, .012], [.8350, .5450, .03], [.8335, .5850, .03], [.8245, .6375]]), STRUT = f2([[704, 682], [728, 682], [728, 797], [704, 797]]);
export const DLOTOP = smoothOpen(s2([[503, 175], [560, 133], [640, 86], [720, 57], [800, 43], [900, 37], [1000, 38], [1100, 43], [1170, 52], [1232, 73], [1280, 103], [1299, 124], [1291, 139], [1266, 147]]), 8);
export const DLO = [...DLOTOP, ...smoothOpen(s2([[1258, 147.5], [1210, 150], [1100, 163], [900, 177], [700, 185], [600, 186.5], [507, 178]]), 6)];
export const PANES = { Glass_FrontDoor: [[552, 156], [598.5, 119.8], [699, 74.5], [779.5, 55.3], [856, 48.3], [833, 173], [700, 179], [620, 181], [594, 174], [578, 166], [558, 163]], Glass_RearDoor: [[907, 47.3], [1000, 47.3], [1109, 51.3], [1177, 149], [1100, 157], [898, 171]], Glass_Quarter: [[1141, 56.4], [1180, 62.4], [1236.5, 83.8], [1282.5, 121], [1262, 139], [1213, 145], [1198, 138]] };
const WS = smoothClosed(f2([[716, 88], [900, 90], [1030, 97], [1058, 113], [1083, 163], [1105, 216], [1122, 269], [1137, 311], [1147, 345], [1120, 372], [716, 375], [312, 372], [285, 345], [295, 311], [310, 269], [327, 216], [349, 163], [374, 113], [402, 97], [532, 90]]), 6);
const RW = smoothClosed(r2([[711, 96], [900, 96], [1040, 98], [1072, 120], [1100, 200], [1118, 262], [1095, 272], [900, 274], [711, 274], [522, 274], [327, 272], [304, 262], [322, 200], [350, 120], [382, 98], [522, 96]]), 6);
const TAIL = r2([[600, 341], [1300, 341], [1300, 507], [1182, 468], [1128, 440], [1090, 392], [1066, 380], [600, 380]]);
const TRED = [[[600, 350], [972, 351], [1012, 356], [1083, 357], [1083, 370], [1008, 369], [966, 360], [600, 359]], [[1097, 357], [1150, 357], [1260, 362], [1260, 371], [1150, 370], [1097, 370]]].map(r2); // light bar and wing bar; the fine graphics are separate parts in trim()
// side view in metres (x, z): chisel-shaped wing tip, then the front edge leans forward down to the bumper joint
const TSIDE = rounded([[2.4, 1.084], [1.803, 1.0780, .010], [1.790, 1.0580, .010], [1.820, 1.0135, .020], [1.966, 1.0040, .014], [1.9035, .8540, .002], [2.0, .800], [2.4, .700]]), TBAND = rounded([[1.9760, .9900, .003], [1.9930, .9900, .003], [1.9610, .8860, .003], [1.9300, .8760, .003]]);
const SILVER = [...SILVTOP, [.735, .3405], [.560, .3405], ...smoothOpen([[.536, .3412], [.504, .3500], [.461, .3660], [.429, .3765], [.386, .3818], [.340, .3825]], 6), [-.5, .3825]];
const STRIP = [SILLTOP, SILLLOW].flatMap((h, k) => Array.from({ length: 57 }, (_, i) => { const x = -.762 + 1.541 * (k ? 56 - i : i) / 56; return [x, h(x)]; })); // both facets of the sill accent
const sillTop = smoothOpen(s2([[380, 452], [470, 444], [560, 437], [700, 424], [850, 415], [1000, 419], [1110, 434], [1200, 446]]), 6);
const zAt = (L, y) => { let i = 0; while (i < L.length - 2 && L[i + 1][0] < y) i++; const [a, b] = [L[i], L[i + 1]], t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; }, st = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// tailgate outline, < 0 on the gate: pillar line in the side view, seam and glass base in the rear view
const PILLAR = sdPoly([[1.535, 2.2], ...smoothOpen([[1.535, 1.66], [1.533, 1.60], [1.532, 1.535], [1.545, 1.480], [1.582, 1.415], [1.640, 1.350], [1.705, 1.290], [1.775, 1.233], [1.830, 1.201], [1.868, 1.186], [1.908, 1.168]], 8), [1.912, 1.15], [1.912, 0], [3.2, 0], [3.2, 2.2]]);
const GATE = sdPoly([...smoothOpen(r2([[600, 574], [711, 574], [860, 573], [1020, 568], [1060, 556], [1082, 520], [1088, 450], [1090, 392], [1091.5, 350], [1097, 322], [1108, 292], [1121, 262], [1146, 236], [1200, 223], [1300, 218]]), 6), [1.5, RZ(218)], [1.5, 2.2], [-1, 2.2], [-1, RZ(574)]]);
export const gateD = p => { const a = GATE(Math.abs(p[1]), p[2]), b = PILLAR(p[0], p[2]), k = .075, h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * h * k / 6; };

// bonnet shut lines in the top view (x, y), traced through the matched photo cameras: from the corner of the screen a short run drops over the fender, turns tightly,
// then stays nearly level before it falls to the lamp; the front line is one even bow with its middle above the badge
const HOODSIDE = [...smoothOpen([[-1.84, .8000], [-1.76, .7985], [-1.68, .7945], [-1.57, .7860], [-1.46, .7800], [-1.35, .7810], [-1.25, .7860]], 6), ...rounded([[-1.215, .7882], [-1.154, .7925, .024], [-1.082, .7665, .02], [-1.012, .7360, .03], [-.978, .7000]], 6).slice(1)];
const HOODFRONT = Array.from({ length: 41 }, (_, i) => { const y = -.02 + .69 * i / 40; return [-2.046 + .213 * y * y + .003 * Math.exp(-(((y - .465) / .05) ** 2)), y]; });
const PILLARFOOT = [[-.945, .700], [-.930, .728], [-.9035, .7620]]; // joint between the foot of the screen pillar and the fender, up to the mirror
export function cutAll(m, sign) {
  const side = c => c[1] > .5 && Math.abs(c[0]) < 2, front = c => c[0] < -1.5, rear = c => c[0] > 1.5;
  const S = d => p => d(p[0], p[2]), E = d => p => d(p[1], p[2]);
  const cut = (shape, sel, from, name) => split(m, shape, sel, [].concat(from), name);
  const seam = (line, proj, sel, from = 'paint', w = .0024) => { const d = sdLine(line), q = proj === 's' ? S(d) : proj === 't' ? p => d(p[0], p[1]) : E(d);
    const near = c => sel(c) && Math.abs(q(c)) < .02; split(m, p => q(p) - w, near, [from], '~a'); split(m, p => -(q(p) + w), near, ['~a'], 'Seams', from); };
  // extra edges along the bumper lip and the ridge, so the mesh follows both lines; the region stays the same
  const along = (d, sel, name = 'paint') => split(m, d, sel, [name], name), gOut = sdPoly(GRILLE), lipSel = c => c[0] < -1.4 && c[1] > .24 && c[2] > .355 && c[2] < .80 && gOut(c[1], c[2]) > .024; // they must end in plain paint, never inside an opening
  for (const o of [0, -.004, .004, .009, .015, .022, .029, .036, .044, .052, .061, .070]) along(p => inLip(p[1], p[2]) - o, c => lipSel(c) && Math.abs(inLip(c[1], c[2]) - o) < .025 && (o < .02 || c[1] > .5));
  for (const o of [-.012, -.004, 0, .004, .012]) along(p => facet(p[1], p[2]) - o, c => c[0] < -1.6 && c[2] < .70 && gOut(c[1], c[2]) > 0.0165 && Math.abs(facet(c[1], c[2]) - o) < .025);
  // lower cladding
  const sl = sdLine(sillTop); cut(S((x, z) => Math.abs(x) > 1.6 ? 1 : (sl(x, z))), c => side(c) && Math.abs(c[0]) < 1.45 && c[2] < .5, 'paint', 'Cladding');
  cut(p => p[2] - (FZ(815) + .034 * st(.50, .66, p[1]) + .010 * p[1]), c => c[0] < -1.35, 'paint', 'Cladding');
  cut(p => p[2] - rearJoint(p[0], p[1]), c => c[0] > 1.3 && c[2] < .64, 'paint', 'Cladding');
  { const back = c => c[0] > 1.45 && c[2] < .66, on = (d, w, sel, name) => along(d, c => back(c) && sel(c) && Math.abs(d(c)) < w, name); // edges along the lip over the reflectors, the crease under them and the scoop
    for (const h of [.0055, .0095, .0135, .0175]) on(p => p[2] - rearJoint(p[0], p[1]) - reflH(p[1]) - h, .03, () => true, 'paint'); on(p => p[2] - rearFold(p[0], p[1]), .03, c => c[1] > .53, 'Cladding'); on(p => scoopD(p[1], p[2]), .03, c => c[1] < .80, 'Cladding'); }
  WHEELS.forEach(cx => { const d = R => p => p[2] > WZ ? Math.hypot(p[0] - cx, p[2] - WZ) - R : Math.abs(p[0] - cx) - R, sel = c => c[1] > .4 && Math.abs(c[0] - cx) < .6 && c[2] < 1;
    // between the wheels the arch trim stands on the sill cladding, which runs through to the wheel opening
    split(m, d(ARCH_R + .062), sel, ['paint', 'Cladding'], r => r === 'paint' ? 'ArchTrim' : '~c'); m.R.forEach((r, i) => { if (r === '~c') m.R[i] = (m.P[m.F[i][0]][0] - cx) * cx > 0 ? 'ArchTrim' : 'Cladding'; });
    cut(d(ARCH_R), sel, ['ArchTrim', 'Cladding'], 'hole'); });
  // side glass
  cut(S(sdPoly(DLO)), c => side(c) && c[2] > 1, 'paint', 'Pillars'); const dt = sdLine(DLOTOP); cut(S((x, z) => Math.max(Math.abs(dt(x, z)) - (.0095 + .0125 * st(.95, 1.36, x)), -.872 - x)), c => side(c) && c[2] > 1, 'Pillars', 'WindowChrome');
  for (const k in PANES) cut(S(sdPoly(s2(PANES[k]).map(p => p), .004)), c => side(c) && c[2] > 1, 'Pillars', k);
  // windscreen, cowl, rear screen
  const ws = sdPoly(WS), rw = sdPoly(RW), camPod = sdPoly(smoothClosed([[-.23, 1.54], [.23, 1.54], [.205, 1.478], [.180, 1.440], [.150, 1.414], [.090, 1.409], [-.090, 1.409], [-.150, 1.414], [-.180, 1.440], [-.205, 1.478]], 5));
  const sdl = sdPoly(DLO), off = (q, p) => p[1] > .4 ? Math.max(q, .013 - sdl(p[0], p[2])) : q; const plen = p => { const q = p[1] / .8; return p[0] - .165 * q * q + 1.093; }; cut(p => Math.max(off(ws(p[1], p[2]), p), -plen(p)), c => c[0] > -1.25 && c[0] < .1 && c[2] > 1.05, 'paint', 'ScreenFrit'); cut(p => Math.max(ws(p[1], p[2]) + .032, -camPod(p[1], p[2]), .066 - plen(p)), c => c[0] > -1.25 && c[0] < .1, 'ScreenFrit', 'Windscreen');
  cut(p => { const q = p[1] / .8, x = p[0] - .165 * q * q; return Math.max(Math.abs(x + 1.093) - .030, p[1] - .722); }, c => c[0] < -.7 && c[0] > -1.4 && c[2] > 1, ['paint', 'ScreenFrit'], 'Cowl');
  cut(p => { const a = rw(Math.min(p[1], .60), p[2]) - .010 * st(.60, .66, p[1]), b = gateD(p), k = .07, h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * h * k / 6; }, c => c[0] > 1.55 && c[2] > 1.1, 'paint', 'RearFrit'); cut(E((y, z) => Math.max(rw(y, z) + .035, z - 1.46)), c => c[0] > 1.55, 'RearFrit', 'RearWindow');
  // panoramic roof: black border, two panes, fine joint between the panels
  { const on = c => c[2] > 1.4 && c[0] > -.25 && c[0] < 1.2 && c[1] < .48; cut(p => PANO(p[0], p[1]), on, 'paint', 'RoofFrit'); cut(p => Math.min(...PANES_R.map(f => f(p[0], p[1]))), on, 'RoofFrit', 'RoofGlass'); cut(p => Math.abs(p[0] - SEAM) - .0018, on, 'RoofFrit', 'Seams'); }
  // front face
  const hd = sdPoly(HEAD, .004); cut(p => Math.max(hd(p[1], p[2]), (p[0] - SX(241)) * .8), front, 'paint', 'Headlamp'); along(p => p[1] - FY(1021), c => front(c) && c[2] > .84, 'Headlamp'); along(E(sdLine(f2([[960, 484.2], [1019.7, 467.9], [1053, 460.6], [1099, 446.5], [1240, 403.3]]))), front, 'Headlamp'); // the inner strip is thinner than the mesh near its tip
  for (const d of DRL) cut(E(sdPoly(d)), front, 'Headlamp', 'DRL');
  cut(E(sdPoly(PODFRAME, .001)), front, 'paint', 'PodFrame'); cut(E(sdPoly(POD, .001)), front, 'PodFrame', 'LampPod');
  cut(E(sdPoly(BLADE)), front, 'paint', 'AirCurtain'); cut(E(sdPoly(GRILLE, .012)), front, 'paint', 'GrilleFrame'); cut(E(sdPoly(STRUT, .001)), front, ['paint', 'GrilleFrame'], 'GrilleStrut'); cut(E(sdPoly(GRILLE, .004)), front, 'GrilleFrame', 'Grille'); cut(E(sdPoly(SLIT, .002)), front, 'paint', 'Grille');
  // rear face
  const ta = sdPoly(TAIL, .002), ts = sdPoly(TSIDE, .002); cut(p => Math.max(ta(p[1], p[2]), ts(p[0], p[2])), rear, 'paint', 'TailLamp');
  TRED.forEach((d, i) => { const a = sdPoly(d); cut(p => Math.max(a(p[1], p[2]), ts(p[0], p[2]) + (i === 1 ? .012 : .006)), rear, 'TailLamp', 'TailRed'); });
  cut(S(sdPoly(TBAND)), c => rear(c) && c[1] > .6, 'TailLamp', 'TailWhite');
  cut(p => Math.max(p[2] - rearJoint(p[0], p[1]) - reflH(p[1]), .543 - p[1], p[1] - .796), c => rear(c) && c[2] < .64 && c[2] > .50, 'paint', 'Reflectors'); cut(E(sdPoly(SILVER)), rear, 'Cladding', 'Diffuser'); along(p => p[2] - SILLLOW(p[0]) - .0012, c => side(c) && c[0] > -.80 && c[0] < .82 && Math.abs(c[2] - SILLLOW(c[0])) < .02, 'Cladding'); cut(S(sdPoly(STRIP)), side, 'Cladding', 'SilverTrim'); along(p => p[2] - SILLEDGE(p[0]), c => side(c) && c[0] > -.76 && c[0] < .778 && Math.abs(c[2] - SILLEDGE(c[0])) < .02, 'SilverTrim');
  // handle cups
  for (const [x, z] of [[793, 231], [1152, 216]]) cut(p => (Math.hypot((p[0] - SX(x)) / .098, (p[2] - SZ(z)) / .036) - 1) * .036, side, 'paint', 'HandleCups');
  // shut lines
  seam(HOODSIDE, 't', c => c[1] > .6 && c[0] < -.92 && c[0] > -1.85 && c[2] > .85);
  seam(HOODFRONT, 't', c => c[0] < -1.85 && c[2] > .85 && c[1] < .69);
  seam(PILLARFOOT, 't', c => c[0] > -.97 && c[0] < -.87 && c[2] > 1.09 && c[1] > .69, 'paint', .0013);
  seam(smoothOpen([[-1.72, .930], [-1.664, .905], [-1.57, .850], [-1.47, .786], [-1.43, .758]], 6), 's', c => c[1] > .5 && c[0] > -1.75 && c[0] < -1.40 && c[2] > .72 && c[2] < .96);
  seam([[2.02, .868], [1.90, .853], [1.70, .815], [1.46, .772]], 's', c => c[1] > .5 && c[0] > 1.45 && c[0] < 1.915 && c[2] > .7 && c[2] < .9); // bumper joint, lamp to wheel arch
  if (sign < 0) return; // charge flap on the left rear quarter only (reference photos)
}
// lying oblong, about 255 x 180 mm; both ends lean and the lower front corner runs along the wheel arch (side photo with the flap open)
const FLAP = rounded([[1.466, 1.0750, .070], [1.673, 1.0750, .050], [1.634, .8950, .062], [1.407, .8950, .056]], 10);
export function chargeFlap(m) { const q0 = sdPoly(FLAP), d = p => q0(p[0], p[2]);
  const near = q => q[1] > .5 && Math.abs(d(q)) < .02; split(m, p => d(p) - .0022, near, ['paint'], '~a'); split(m, p => -(d(p) + .0022), near, ['~a'], 'Seams', 'paint'); }
// towing-eye covers: front bumper and rear bumper, right-hand side of the car (reference photos)
export function towCovers(m) { for (const [y, z, w, h, sel] of [[0, 0, 0, 0, c => c[0] < -1.5], [.37, RZ(660), .018, .020, c => c[0] > 1.8]]) { const tq = sdPoly([[.503, .512], [.503, .560], [.540, .560], [.572, .512]], .005), d = p => { if (!w) return tq(p[1], p[2]); const a = Math.abs(p[1] - y) - w, b = Math.abs(p[2] - z) - h; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - .010; };
  const near = q => sel(q) && Math.abs(d(q)) < .03; split(m, p => d(p) - .0012, near, ['paint'], '~a'); split(m, p => -(d(p) + .0012), near, ['~a'], 'Seams', 'paint'); } }
