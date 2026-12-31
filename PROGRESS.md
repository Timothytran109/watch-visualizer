# Vellune watch studio

## Dec 22, 2026 | Setup
- Initialized Vite, React, Three.js and TypeScript locally. Component contract in src/watch/shared.ts uses millimetres, +Y at 12 and +Z toward the viewer.
- Geometry, dial and bracelet under development in separate modules. Studio renderer and controls next.
- Include NH38 with optional open heart per follow-up. Visual models only, no unverified parts matching.
- Resume with npm ci then npm run dev. Validate with npm run build, npm test and npm run test:browser when ready.

## First integrated render, 14:19 PST
- Three component assemblies are in the shared rendering scene with a procedural HDR environment, a directional shadow map, pointer orbit and zoom. Headless Chrome using Playwright's Node API rendered successfully. The CLI browser had a local Metal compiler permission issue.
- Initial review priorities in order of impact: overexposed steel, weak interior shading on bracelet, flat lugs, disappearing hour hand, low dial contrast, crowded camera framing, end-link gaps, faint text, weak brushing, lack of grounding shadow. Refine with before/after captures.

## Integrated studio, 14:25 PST
- Inspected desktop and mobile after revising the HDR cards, curved lugs, inside bracelet shade, shadow seams, hands, print and dial shader. Both rendered without browser warnings. Production build passed with a large JS chunk warning.
- Added inspector, presets, lighting, camera tools, versioned local collection and costs. Browser workflow tests and final review next.

## Verified studio, 14:28 PST
- Reviewed the front, perspective, side, back, macro, bracelet, daylight, dark studio, darkness, mobile, NH38 and multiple presets. Added a rear reflector and a compact title in close-ups. The rear no longer loses its gears in shadow.
- npm test passed 4 tests. npm run build passed with the Three.js bundle size warning. npm run test:browser passed twice in Google Chrome with no console warnings or errors. Validated parts, saved builds, reload, rename, duplication, history, JSON, 3200 px PNG, environments, camera views, presets, touch tap and mobile layout.
- On an Apple M2, a Chrome requestAnimationFrame sample during automatic rotation averaged 60.0 FPS over 100 frames after 20 warmup frames at 1227 × 891 drawing buffer. This is a single local timing sample, not a device guarantee.
- Full scope and known limitations in README.md and docs/REFERENCES.md. Keep hardware compatibility unverified. Future work in ROADMAP.md.

## Final verification, 14:32 PST
- Added NH38 reference and geometric dial overlap calculation, side-by-side wrist sizing, movement finishing and full viewport coverage under the control bar. Updated saved screenshots in docs/screenshots.
- Final npm run build, npm test (4 passing) and npm run test:browser passed. The last browser run additionally covered wrist sizing, NH38 overlap and gap values, mixed-color lume, fullscreen and branding. The production preview loaded Emerald Open Heart without external requests or browser errors. Vite warns about the 917 kB minified JS bundle (253 kB gzip).
- Repeated node tests/performance.mjs after the viewport change. A 1227 × 980 buffer on Apple M2 delivered 60.0 animation callbacks per second, 16.67 ms p95 interval, over 100 intervals after 20 warmup frames. The test does not measure GPU completion.
- Dev server address is http://127.0.0.1:5173/. Use the same origin to access saved builds. No external publish or push. For the next session, start with ROADMAP.md and recheck the illustrated geometry against real part drawings.

## 2026-12-29 | NH38 persistence and custom dials

- NH38 diameter now follows history, case changes, saved builds and JSON. Legacy files still show an example when the dimension is absent. The comparison remains a model estimate.
- Added three NH38 designs, five dial colors, five leather shades and four diameter shortcuts.
- Dial accepts local PNG, JPEG and WebP images. The centered overlay supports scale and rotation. Saved copies and exports embed a size-limited PNG. Browser quotas can limit the number of saved images.
- Eight unit tests, build, Edge browser suite and Edge artwork test passed. Verified a transparent PNG on the dial after reimport and local save/reload. JPEG and WebP were not separately tested. The Vite bundle size warning remains. See docs/screenshots for artwork and desktop and mobile diameter captures.

## Phase 0 | 2026-12-30

The [master specification](docs/specs/vellune-master.md) sets the phase sequence. The [foundation spec](docs/specs/phase-0.md) describes this integration. The saved work at cebfad1 had eight type errors because renderer options were missing from Config. The integrated branch wires those styles through the inspector, build validation, summary, assembly rebuild keys and exports.

- The new case choices reshape the lugs around the original circular seat. They are early variations within one family. The hand-wound option hides the rotor on the existing illustrative movement. NH34 adds a central GMT hand and scale. Neither preview supplies physical fit evidence.
- Claude contributed the GMT geometry and reviewed compatibility, hand clearance and label handling. Review led to independent Manual text, a matching decorative rule and more space at the date lens. The dial print cache now keys on the rendered label. Case shape only affects the case assembly. Offset changes currently rebuild the dial assembly.
- The optional local planner produced three ordered tasks and all three brief checks passed. Simulated pre-push input blocked main and allowed a feature branch. Only Vellune task files are tracked. See [setup](.workflow/HANDOFF.md).

### Verification

Node 26.14.0, npm 12.2.3, headless Edge 159.0.4402.72 on Apple M2 Metal. All 11 unit tests and the production build passed. Vite reported a roughly 927 kB minified JavaScript bundle. The Edge browser and artwork suites passed, including NH38 measurements, collection reload, history, camera, preset, narrow layout and artwork import/export.

- The rotating default watch at a 1280 × 800 viewport and 1227 × 980 buffer delivered 60.0 animation callbacks per second over 100 intervals after 20 warmup intervals. The 95th percentile interval was 16.7 ms. This measures callback pacing only.
- A local production smoke check seeded the original dcfb726 starter in five fresh browser contexts. Each loaded it from My builds. Navigation through visible canvas and collection control plus two animation frames took 808, 434, 519, 442 and 428 ms. Median 442 ms. This proxy does not establish interaction latency or GPU completion.
- Still open are physical device tests, sustained memory and edit latency measurements, calibrated material comparisons and actual NH38 supplier evidence. The next audit should lock an NH38 preset, compare open and closed dials at identical poses, rank geometry and contact defects, then evaluate metals, crystal and shadows against authorized photos.

The final production preview passed the Edge foundation suite with no console warnings or errors. It exercised all four case sizes, movement switching, independent Manual text, save and reload, JSON round trips, a 3200-pixel PNG and the 390-pixel viewport. Visual inspection showed the GMT numeral clear of the date lens at 36, 40 and 41 mm. The Manual back had no rotor and clearing the secondary text removed its underline.

[GMT macro](docs/screenshots/foundation-octagonal-gmt-macro.png) · [Manual back](docs/screenshots/foundation-cushion-manual-back.png) · [Cleared caption](docs/screenshots/foundation-manual-no-caption.png) · [Narrow viewport](docs/screenshots/foundation-mobile.png)
