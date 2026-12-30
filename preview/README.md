# MG S5 EV – interactive Three.js preview

## Open
Serve this folder and open http://localhost:8080:
```sh
python3 -m http.server 8080
```
To open `index.html` by double-click instead, first run `python3 make_offline.py`. It writes `model-data.js`, a 55 MB Base64 copy of the model that is not kept in Git. You need a browser with WebGL 2. No internet connection is needed.

To test on a phone on the same network, use the computer's LAN IP address and port 8080.

## Features
- Orbit, zoom, pan and camera presets.
- Independent front/rear doors, bonnet and tailgate with eased hinge rotation, plus open/close all.
- Click/tap a moving panel to toggle it.
- Four interchangeable 3D scenes: studio, parking garage, residential carport, beachfront.
- Responsive controls, offline rendering, static-frame rendering when idle.
- Screen decals and cabin geometry from source model.

The bonnet follows the source hinge (47 degrees with 30 mm forward and 45 mm upward travel). A single folding prop rod and two moving hinge links follow the bonnet. The reference-based bay and panoramic roof come from baku_car/bay.js and baku_car/roof.js.

## Model
`mgs5.glb` is generated from `../MG_S5_EV.blend`, preserving original base mesh positions and six animated hinge pivots. The source Blender file is not changed. The exporter reads the Blender 5.x file format directly, so it does not need Blender. Procedural Blender shaders, evaluated modifiers, and custom split normals are approximated or omitted; the viewer is a realtime preview, not a final render. Scene environments are lightweight procedural meshes, not photogrammetry. The original six pivot groups are retained but other meshes are batched by material for realtime performance. Model still has about 1.92 million triangles; low-end mobile devices may need further mesh optimization.

## Refresh from new source model
```sh
python3 export_preview.py
python3 make_offline.py
```
The exporter reads `../MG_S5_EV.blend`. Because that file is compressed, it needs the `zstd` command (`brew install zstd` or `apt install zstd`). The second command is only needed for the double-click version.

## Code
`src/main.js` contains app logic, `src/environments.js` the four scene builders. `app.js` is the bundled self-contained Three.js app. To rebuild, use esbuild with the installed three package; e.g. `npx esbuild src/main.js --bundle --format=iife --minify --outfile=app.js` from this directory after installing the dependencies in the local project. Three.js MIT license is included.

## Uji jalan
Enter **Uji jalan** to close the panels and start a straight, camera-following drive. The road scrolls past the vehicle. Selecting a different surface resets the run. The smooth road supports 0–120 km/h and the rough course 0–40 km/h. The lower cap is a simulation choice. Select Kabin for a body-mounted view. Use Jeda to freeze, Gerak lambat for quarter speed, and Rem to bring the speed target to zero. Select Parkir to restore the original environment.

The seven vertical degrees of freedom are body heave, pitch, roll and four individual wheel heights. The fixed 240 Hz integrator uses effective wheel rates, asymmetric damping, anti-roll coupling, travel stops, static preload and unilateral tire contact. Wheel angle comes from distance and the nominal 225/55 R18 radius. The original Blender tire mesh is retained (approximately 336 mm visual radius and 225/50 sidewall lettering). Calipers travel with the hubs. The procedural road repeats every 96 m. The same function drives the road mesh and contact inputs.

Sources: [MG Indonesia](https://www.mgmotor.id/mgmodels/mgs5ev) and the [Magnify brochure](https://assets.mgmotor.id/contents/userfiles/mgmodels/brochure/202608/ea5db44173eb12c3faff144777cc63fe.pdf). Wheelbase 2730 mm, 47:53 static load split, MacPherson front and five-link rear represented by effective vertical rates. Estimated mass 1650 kg, 44 kg unsprung per corner, CG height 0.52 m, pitch/roll inertia 2480/635 kg m², tire stiffness 214 kN/m. See `src/ride.mjs` for other estimates. This model does not resolve linkage geometry, drivetrain torque, steering, slip, collisions or soft-body damage. Numerical outputs are illustrative and have not been calibrated against real ride tests.

Run node test-ride.mjs from preview with Three installed, or set THREE_DIR to the absolute three package folder. The test loads the actual GLB, stubs texture decoding, verifies motion, braking, road continuity and reset, and checks numerical bounds. It does not test GPU rendering.
