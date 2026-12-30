// Daylight cabin renders from the Cabin_* cameras. The lighting is temporary: nothing is saved to the .blend.
// Usage: ba --session NAME script --root <out dir> --params '{"blend":"/abs/car.blend","out":"/abs/dir","views":"Dash,Driver"}' cabin_views.js
await ba.session.open({ path: params.blend });
const sc = C.scene, area = (l, e, s) => { const d = D.lights.new('CabinFill', 'AREA'), o = D.objects.new('CabinFill', d); d.energy = e; d.size = s; sc.collection.objects.link(o); o.location = l; o.visible_glossy = false; o.visible_camera = false; };
area([0, 0, 1.50], 5, 1); area([1, 0, 1.5], 4, .8); for (const o of [...D.collections.get('Studio').objects]) o.hide_render = true;
const w = sc.world; w.use_nodes = true; const b = [...w.node_tree.nodes].find(n => n.type === 'BACKGROUND'); for (const l of [...w.node_tree.links]) if (l.to_node.name === b.name) w.node_tree.links.remove(l); b.inputs[0].default_value = [.80, .87, 1, 1]; b.inputs[1].default_value = 2.4;
sc.view_settings.exposure = 1.75; sc.cycles.samples = params.samples ?? 160; sc.cycles.use_denoising = true; sc.cycles.device = 'GPU'; sc.render.resolution_x = params.width ?? 1600; sc.render.resolution_y = Math.round((params.width ?? 1600) * 2 / 3); sc.render.resolution_percentage = 100; sc.frame_set(1);
const out = []; for (const n of params.views.split(',')) { sc.camera = D.objects.get('Cabin_' + n); const p = `${params.out}/${n.toLowerCase()}.png`; await ba.render.frame({ path: p }); out.push(p); } return out;
