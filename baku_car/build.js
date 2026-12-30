// Usage: ba --session mgcar script --root <work dir> --module_paths <this dir> --params '{"q":2,"save":"/abs/file.blend"}' build.js
import * as B from './body.js';
import { cutAll, chargeFlap, towCovers } from './cuts.js';
import * as T from './parts.js';
import * as DR from './doors.js';
import * as I from './interior.js';
import * as TG from './tailgate.js';
import * as HD from './hood.js';
import * as RF from './roof.js';
const t0 = Date.now(), log = {}, q = params.q ?? 1;
// base surface, cached by the text of body.js and resolution
const src = fs.read(params.src + '/body.js'); let h = 7; for (let i = 0; i < src.length; i++) h = (h * 31 + src.charCodeAt(i)) >>> 0;
const key = `base_${h}_${q}`; let base; const res = [200 * q, 45 * q, 75 * q];
if (fs.exists(key + '.p')) { const a = fs.read_bytes(key + '.p'), b = fs.read_bytes(key + '.f'), p = new Float64Array(a.buffer, a.byteOffset, a.byteLength / 8), g = new Int32Array(b.buffer, b.byteOffset, b.byteLength / 4); base = { P: [], F: [], R: [] }; for (let i = 0; i < p.length; i += 3) base.P.push([p[i], p[i + 1], p[i + 2]]); for (let i = 0; i < g.length; i += 4) { base.F.push([g[i], g[i + 1], g[i + 2], g[i + 3]]); base.R.push('paint'); } }
else { base = B.buildHalf(...res); fs.write_bytes(key + '.p', new Float64Array(base.P.flat())); fs.write_bytes(key + '.f', new Int32Array(base.F.flat())); }
log.base = Date.now() - t0;
await ba.session.reset({ width: 1600, height: 900, fps: 24 });
const sc = C.scene; for (const o of [...D.objects]) D.objects.remove(o); T.materials(); I.materials(params.src + '/tex');
const car = T.col('MG_S5_EV', sc.collection), cb = T.col('Body', car), cw = T.col('Wheels', car), ct = T.col('Trim', car), ci = T.col('Interior', car), cs = T.col('Studio', sc.collection);
// region: [depth along the normal (m), surface material, wall material]
const SPEC = { Cladding: [.0035, 'Cladding', 'Cladding'], ArchTrim: [.005, 'Cladding', 'Cladding'], Pillars: [-.003, 'PianoBlack', 'Gap'], WindowChrome: [.003, 'Chrome', 'Chrome'], Glass_FrontDoor: [-.006, 'Glass', 'Gap'], Glass_RearDoor: [-.006, 'GlassDark', 'Gap'], Glass_Quarter: [-.006, 'GlassDark', 'Gap'],
  ScreenFrit: [-.002, 'RoofBlack', 'Gap'], Windscreen: [-.002, 'Glass', 'Gap'], Cowl: [-.014, 'Gap', 'Gap'], RearFrit: [-.003, 'RoofBlack', 'Gap'], RoofFrit: [-.002, 'RoofBlack', 'Gap'], RoofGlass: [-.0025, 'GlassDark', 'Gap', -.002], RearWindow: [-.003, 'GlassDark', 'Gap'], Headlamp: [-.034, 'LampFloor', 'PianoBlack'], DRL: [-.012, 'LampWhite', 'LampLens', -.034], PodFrame: [-.010, 'LampDark', 'LampDark'], LampPod: [-.050, 'LampDark', 'PianoBlack', -.010], PodLED: [-.012, 'LampDim', 'LampDim', -.045], PodLens: [-.055, 'LampLens', 'Chrome', -.045],
  PodTrim: [-.026, 'LampLens', 'LampLens', -.045], GrilleStrut: [-.022, 'PianoBlack', 'PianoBlack'], Diffuser: [0, 'Diffuser', 'Diffuser'], GrilleFrame: [0, 'Paint'], AirCurtain: [-.045, 'Gap', 'Cladding'], Grille: [-.065, 'Gap', 'Cladding'], TailLamp: [-.028, 'LampDark', 'LampDark'], TailRed: [-.009, 'RedLens', 'RedLens', -.028], TailWhite: [-.012, 'LampSmoke', 'LampDark', -.028], Reflectors: [-.004, 'Reflector', 'Gap'], SilverTrim: [.0048, 'SillTrim', 'SillTrim'], HandleCups: [-.020, 'Paint', 'Paint'], Seams: [-.010, 'Gap', 'Gap'] };
// parts that sit inside a lamp housing, and the clear cover over each housing
const INSIDE = { DRL: 'Headlamp', PodLED: 'LampPod', PodLens: 'LampPod', PodTrim: 'LampPod', TailRed: 'TailLamp', TailWhite: 'TailLamp', RoofGlass: 'RoofFrit', LampPod: 'PodFrame', LampPodCover: 'PodFrame' }, COVER = { Headlamp: 'HeadlampCover', LampPod: 'LampPodCover', TailLamp: 'TailLampCover' };
for (const k in COVER) SPEC[COVER[k]] = [-.0015, k === 'TailLamp' ? 'TailCover' : 'LampCover', 'Gap'];
SPEC.LampPodCover = [-.0125, 'TailCover', 'Gap', -.010]; // the lower lens sits back inside its black frame
const out = new Map(), bucket = n => { if (!out.has(n)) out.set(n, { P: [], N: [], F: [], mi: [], c: new Map() }); return out.get(n); };
const PANELS = [['Bonnet', -1.6, .3, 1.0], ['Bumper_Front', -2.1, .4, .6], ['Door_Front', -.4, .9, .75], ['Door_Rear', .65, .9, .75], ['Tailgate', 2.2, .3, .9], ['Charge_Flap', 1.545, .85, .985], ['Fender', -1.2, .85, .95], ['Bodyshell', .8, .5, 1.5]];
// both sides share the same cuts and normals; only the left gets the charge flap
const raw = { P: base.P.slice(), F: base.F.slice() }, cutM = { P: base.P, F: base.F, R: base.R }; cutAll(cutM, 1); DR.cutDoors(cutM); TG.cutGate(cutM); log.hoodFaces = HD.cutHood(cutM); const nShared = cutM.P.length, nrmShared = new Map();
for (const s of [1, -1]) {
  const m = { P: cutM.P.slice(), F: cutM.F.slice(), R: cutM.R.slice() }; if (s < 0) chargeFlap(m); else towCovers(m);
  // paint islands become named panels
  const par = new Int32Array(m.P.length).map((_, i) => i), find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  m.F.forEach((f, i) => { if (m.R[i] === 'paint') for (let k = 1; k < f.length; k++) par[find(f[k])] = find(f[0]); });
  const isl = new Map(); m.F.forEach((f, i) => { if (m.R[i] !== 'paint') return; const r = find(f[0]); let e = isl.get(r); if (!e) isl.set(r, e = { n: 0, c: [0, 0, 0] }); e.n++; for (let k = 0; k < 3; k++) e.c[k] += m.P[f[0]][k]; });
  const used = new Set(); for (const e of [...isl.values()].sort((a, b) => b.n - a.n)) { const c = e.c.map(v => v / e.n); let best = 'Bodyshell', bd = 1e9; if (e.n > 25 * q) for (const [n, ...p] of PANELS) { const d = Math.hypot(...p.map((v, k) => v - c[k])); if (d < bd && (n !== 'Charge_Flap' || d < .09)) { bd = d; best = n; } } e.name = best; e.c = c; (log['isl' + s] ??= []).push([best, e.n, ...c.map(v => +v.toFixed(2))]); }
  const center = new Set(['Bonnet', 'Bumper_Front', 'Tailgate', 'Bodyshell', 'Windscreen', 'ScreenFrit', 'RearWindow', 'RearFrit', 'RoofFrit', 'RoofGlass', 'Cowl', 'Grille', 'GrilleFrame', 'TailLamp', 'TailRed', 'TailLampCover', 'Cladding', 'Seams', 'SilverTrim', 'Diffuser', 'GrilleStrut', 'TailWhite']), tag = s < 0 ? '_L' : '_R';
  const nrm = new Map(), N = v => { const c = v < nShared ? nrmShared : nrm; let n = c.get(v); if (!n) { n = B.grad(...m.P[v]).slice(0, 3); c.set(v, n); } return n; };
  const edge = new Map(); m.F.forEach((f, i) => { for (let k = 0; k < f.length; k++) { const a = f[k], b = f[(k + 1) % f.length]; edge.set(a * 4e6 + b, i); } });
  const mir = p => [p[0], p[1] * s, p[2]];
  const emit = (f, i, r, cover) => { const mid = f.reduce((a, v) => a.map((x, k) => x + m.P[v][k] / f.length), [0, 0, 0]), dk = DR.doorOf(mid, r), tg = TG.onGate(mid, r), pn = tg ? 'Tailgate' + (r === 'paint' ? '' : '_' + r) : dk && !r.startsWith('Glass') ? `Door_${dk}` + (r === 'paint' ? '' : '_' + r) : r === 'paint' ? isl.get(find(f[0])).name.replace(/^(Door_.*|Tailgate)/, 'Bodyshell') : r, [d, , wall, to = 0] = r === 'paint' ? [0] : SPEC[r], o = bucket(tg || center.has(pn) ? pn : pn + tag); o.r = r;
    const V = (v, lift, n, t) => { const p = m.P[v], mid = p[1] === 0, k = (mid && !t ? 'c' : s) + '_' + (mid && !t ? p.map(x => x.toFixed(6)).join() : v) + '_' + (t ?? '') + lift; let j = o.c.get(k); if (j === undefined) { j = o.P.length; const a = N(v); o.P.push(mir(p.map((x, q) => x + a[q] * lift))); o.N.push(mir(n ?? a)); o.c.set(k, j); } return j; };
    const g = f.map(v => V(v, d)).filter((v, k, q) => v !== q[(k + 1) % q.length]); // points that meet on the centre line merge; a face that repeats a point crashes Blender's custom normals
    if (g.length > 2) { o.F.push(s > 0 ? g : g.reverse()); o.mi.push(0); }
    if (d) for (let k = 0; k < f.length; k++) { const a = f[k], b = f[(k + 1) % f.length], j = edge.get(b * 4e6 + a); if (j === undefined ? m.P[a][1] === 0 && m.P[b][1] === 0 : cover ? (COVER[m.R[j]] ?? COVER[INSIDE[m.R[j]]]) === r : m.R[j] === r || INSIDE[m.R[j]] === r) continue; if (r === 'Pillars' && j !== undefined && m.R[j] === 'DoorGap') continue;
      const base = j !== undefined && m.R[j] === INSIDE[r] ? to : 0, A = m.P[a], Bp = m.P[b], n1 = N(a), e = [0, 1, 2].map(q => Bp[q] - A[q]), l = Math.hypot(...e) || 1, wn = [e[1] * n1[2] - e[2] * n1[1], e[2] * n1[0] - e[0] * n1[2], e[0] * n1[1] - e[1] * n1[0]].map(v => v / l * (d > base ? 1 : -1)); const w = [V(a, d, wn, 'w' + i + '_' + k), V(b, d, wn, 'w' + i + '_' + k), V(b, base, wn, 'x' + i + '_' + k), V(a, base, wn, 'x' + i + '_' + k)].reverse(); const flip = (d < base) !== (s < 0); o.F.push(flip ? w.reverse() : w); o.mi.push(1); } };
  m.F.forEach((f, i) => { const r = m.R[i]; if (r === 'hole' || r === 'DoorGap' || r === 'TailGap' || r === 'HoodGap') return; emit(f, i, r); if (r === 'TailWhite') emit(f, i, 'TailLamp'); /* smoked glass needs the lamp floor behind it */ const c = COVER[r] ?? COVER[INSIDE[r]]; if (c) emit(f, i, c, true); });
}
log.cut = Date.now() - t0;
for (const [n, o] of out) { const sp = o.r === 'paint' ? [0, 'Paint', 'Gap'] : SPEC[o.r]; const ob = T.mesh(n, o.P, o.F, [sp[1], sp[2] ?? sp[1]], cb, { mi: o.mi }); ob.data.normals_split_custom_set_from_vertices(o.N); }
log.body = Date.now() - t0; T.wheels(cw); T.trim(ct); I.interior(ci, params.src + '/tex'); log.roof = RF.openRoof(ci); DR.buildDoors(raw, cb, ci, I.doorTrim); log.hang = DR.hang(cb, cb); const gate = TG.buildGate(cutM, cb); log.gate = [gate.rim, gate.inner, TG.hangGate(cb, gate.half)]; I.bootTrim(ci, gate.half.seal); log.hood = HD.buildHood(cutM, cb); log.hood.ride = HD.hangHood(cb); T.studio(cs); sc.frame_start = 1; sc.frame_end = 60; log.doors = Date.now() - t0;
const cam = D.cameras.new('Camera'), co = D.objects.new('Camera', cam); cs.objects.link(co); cam.lens = 56; co.location = [-6.3, -4.7, 1.45]; co.rotation_euler = Vector([-.22, 0, .70]).sub(co.location).to_track_quat('-Z', 'Y').to_euler(); sc.camera = co;
sc.render.engine = 'CYCLES'; sc.cycles.samples = 128; sc.cycles.use_denoising = true; sc.cycles.device = 'GPU'; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast';
C.view_layer.update(); log.total = Date.now() - t0; if (params.save) await ba.session.save({ path: params.save });
return { log, objects: D.objects.length, faces: [...D.meshes].reduce((a, m) => a + m.polygons.length, 0) };
