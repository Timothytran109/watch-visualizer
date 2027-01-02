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

## Phase 1 | First visual study

The [spec](docs/specs/phase-1.md) covers the first pass. The tstack planner assigned four parallel rendering tasks and one integration task. Four Opus 5.6 Medium workers returned changes in isolated worktrees. All four claim range checks passed. A separate Opus review prompted matched narrow and lighting captures. The roughness data texture retains Three's default non-color interpretation.

The watch now starts on the device clock. The display time menu shows local time, supports a fixed time and retains the photography pose. Frame checks on the stationary default camera found motion in live mode and identical frames in photography mode. The NH38 balance still moves independently.

### Visual assessment

Compare [the baseline](docs/screenshots/phase-1/before.png) and [the updated opening](docs/screenshots/phase-1/open.png). Both use Emerald Open Heart, Macro, Studio and 10:10 on Edge at 1440 × 940. The balance oscillates, so spoke angle varies. The outer track now falls into deeper shade and the ruby has a polished setting. Closing the dial removes the hardware and its shading. The face retains its original markings. Brushed response and sapphire coverage changed subtly in the bracelet and side views. The rear movement is unchanged.

| Priority | Area | Score out of 3 | Follow-up |
| --- | --- | --- | --- |
| 1 | Balance, movement finishing and contact shadows | 1 | The rim reads more clearly. Bridge surfaces and the gear train still look flat. Compare with a real NH38 macro before revising them |
| 2 | Metal, case seams and bracelet | 2 | Distinct highlights remain on alternate links. Check end-link seating and scratch direction against a physical sample |
| 3 | Dial, typography and sapphire | 2 | Markings remain legible. [Stardust](docs/screenshots/phase-1/Stardust.png) is static. Check grazing highlights and [ring markings](docs/screenshots/phase-1/ring-Silver.png) at oblique angles |
| 4 | Proportions and lume | 2 | The overall silhouette and darkness preview are consistent. No measured emission or dimensional match |

These are provisional visual judgments. A score of 3 requires a matched reference. See [supplier references](docs/REFERENCES.md) for the design boundaries. The [narrow viewport](docs/screenshots/phase-1/mobile-parts.png) uses desktop Edge at 390 × 844. Physical phone and supplier fit checks remain open.

### Reproduction

Serve foundation d42c954 and the current production build on separate local ports. Run the current tests/phase1.mjs with URL pointing to the foundation and the --baseline flag, then target the current build without the flag. Compare test-results/before and test-results/after. Run tests/performance.mjs separately on each origin with PW_CHANNEL=msedge.

On Apple M2 Metal, production preview, 1280 × 800 viewport and 1227 × 980 buffer, the rotating default watch delivered 60.0 callbacks per second on both versions. The p95 interval was 16.8 ms before and 16.7 ms after over 100 samples following 20 warmup frames. The new default runs live. This short sample does not establish a speed improvement or measure idle power.

All 12 unit tests, the production build and the Edge browser, foundation, artwork and Phase 1 suites passed. The preset test now distinguishes both Glacier names. Creating a comparison checkout inside the development tree triggered a Vite reload that interrupted two runs. An overlapping browser launch also timed out. The production suites passed in isolation. The main minified bundle still triggers the Vite warning at about 932 kB.

## Phase 1B | Component options and local reporting

The [acceptance criteria](docs/specs/phase-1b.md) cover T-9 through T-16. The planner assigned separate worktrees to five graphics tasks, the dive insert, editor controls and local usage. Each passed its tstack range check. The explicit Opus model selection applied to all work, including the critical development dependency. Two separate static reviews covered the renderer and integration. The lead checked validation, browser behavior and captures.

- The [dive insert](docs/screenshots/phase-1b/dive.png) takes one or two custom colors. Markings pick light or dark ink on each half. The profile, gasket and bezel rim remain separate. GMT markings can be used with a three-hand watch for design purposes. Select NH34 to actually display a second time.
- Six finishes and four hand styles expand the dial options. The [Skeleton dial](docs/screenshots/phase-1b/skeleton.png) cuts apertures above illustrative gears. Those gears are static. The existing NH38 balance continues to oscillate. Hands use separately configurable enamel colors.
- Diver, Integrated and Vintage change case and lug contours. Crown placement and guard geometry do not establish stem or movement compatibility. Integrated retains the common end-link interface.
- Rubber, NATO, Mesh and [Beads of rice](docs/screenshots/phase-1b/rice.png) follow the wrist curve. The NATO style uses two halves to leave the back visible. It does not simulate a single pass under the case. The taper changes the modeled clasp width.
- [Rear movement](docs/screenshots/phase-1b/movement.png) finishing includes small contact shadows and shading below the rotor. These are approximations. The manual preview hides the rotor and its shadow.
- Local reports are documented in [README](README.md#local-usage-reports). The pinned CLI was tested offline with a synthetic 60-token session and a separate neighboring project. The exact-project report excluded the neighbor. Nonpersistent calls use the separate result report. No usage logs are tracked.

All 21 unit tests passed. The production build succeeded with a 950.5 kB minified main bundle and the existing Vite size warning. Edge passed the component, artwork, browser, foundation and Phase 1 suites. The component check covered selection, save and reload, JSON, a 3200-pixel PNG and 390-pixel layout. The rotating default at 1280 × 800 on M2 Metal measured 60.0 callbacks per second over 100 intervals and 16.8 ms p95, compared with 60.0 and 16.7 ms in Phase 1. This short test does not measure every combination or physical mobile performance.

## NH38 visual audit | Scored

2026-12-31. Emerald Open Heart, Studio light, 10:10, fixed animation phase, 1440 × 940, 36, 40 and 41 mm, open and closed. [The captures](docs/screenshots/nh38-audit/) come from headless Edge on Apple M2 Metal with Node 26.14.0. They show the build after T-17 to T-22. The stills from before the fixes are in commit `2feeaf8`. [One sheet](docs/screenshots/nh38-audit/compare-before-after.webp) compares both. No console errors.

```sh
DETAIL=1 SCENES=1 node tests/nh38-audit.mjs 40 test-results/nh38-audit open closed
```

**Capture defect fixed.** 12 of the 42 earlier stills had no watch: closed Front, Macro, Bracelet and Macro close-up at all three sizes. The renderer stops drawing a settled closed dial, and the script skipped every draw before the last frame. The script now draws every frame for a closed dial and fails when the final frame is empty. Forcing the old behavior makes it fail as intended. The app was not affected.

### Scores

Scale from 0 (broken) to 3 (reference match). These are provisional visual judgments. No authorized reference photo is available, so no gate can score 3. The scores were the same at 36, 40 and 41 mm.

| Gate | Open, before | Open, now | Closed, before | Closed, now | Reason for the current score |
| --- | --- | --- | --- | --- | --- |
| Proportions | 1 | 2 | 2 | 2 | One balance axis. The movement is 27.40 mm at every size. The case arches to the wrist and the strap loop is nearly round |
| Fit seams | 2 | 2 | 2 | 2 | End links, lugs, strap and clasp follow one curve without visible gaps |
| Machining | 1 | 2 | 1 | 2 | Bridge and rotor bevels give a continuous highlight and keep crisp corners |
| Metal response | 2 | 2 | 2 | 2 | Case flank, links and clasp show graded reflections from the side. The crown end face stays dark bronze |
| Lens readability | 2 | 2 | 2 | 2 | Unchanged |
| Dial details | 2 | 2 | 2 | 2 | Unchanged. The bronze seconds hand still has low contrast on green |
| Typography | 2 | 2 | 2 | 2 | Rotor letters are smaller for long or wide names, so that they stay apart |
| Lume | 2 | 2 | 2 | 2 | Unchanged. No measured emission |
| Shadows | 1 | 2 | 1 | 2 | The bezel shadow is soft. Shade around screws and jewels reads as contact |

### Ranked defects

Ranks 1 to 6 are fixed by T-17 to T-19. Rank 7 is open and is a preset color choice. The table records the state before the fixes.

| Rank | Defect | Where | Evidence and cause |
| --- | --- | --- | --- |
| 1 | The balance is in two places, 14.7 mm apart. It also has a different rim radius (3.11 and 3.53 mm) and turns in opposite directions on each side | Macro against Back | Confirmed in code. src/watch/openHeart.ts `aperture` uses the TMI drawing. src/watch/movement.ts `balance.position` does not |
| 2 | The movement grows with the case. The plate is 28.08 mm at 36 mm and 33.08 mm at 41 mm. TMI gives 27.40 mm | Back, all sizes | Confirmed in code. `r = d.dialR-.11` in src/watch/movement.ts |
| 3 | Curved bridge and rotor bevels break into light and dark dashes | Back, all sizes | Confirmed on the GPU. Smoothing the normals in a browser-only test [removed most dashes](docs/screenshots/nh38-audit/proof-bevel-normals.webp). Short dashes remain at the tightest curves |
| 4 | The fluted bezel casts a hard sawtooth shadow on end links and lugs | Bracelet, Perspective (the default view) | Confirmed. It disappears with shadows off. A map four times wider and taller keeps the same shape, so resolution is not the cause |
| 5 | Case flank, links and crown face are almost black from the side | Side, all sizes | Confirmed by T-19. The dark side card in `studioMap` (src/scene/light.ts) darkened the flank. The baked shade in `linkProfile` (src/watch/links.ts) darkened the links |
| 6 | Screw and jewel shading reads as a wide halo | Back, all sizes | Confirmed on the GPU. A narrower ring in a browser-only test [reads as contact](docs/screenshots/nh38-audit/proof-tight-seats.webp) |
| 7 | Bronze seconds hand is hard to see on green | Front | Visual judgment. Preset color, not a rendering fault |

The two proof stills show a different rotor position from the baseline still.

### Missing references

- Owned or authorized photos of a real NH38A: back with rotor at two positions, macro of the balance through an open dial, and bridge edges at close range.
- Photos of a real fluted bezel and bracelet under a known light, including the side view.
- Measured balance wheel diameter, rear balance and bridge positions, rotor diameter and holder ring dimensions. The TMI drawing used here gives the opening center, the movement diameter and the height only.
- Supplier case, dial, crystal and end-link drawings. Fit stays unknown.

### Round loop and curved case

The user asked for both on 2026-12-31 (T-22). The loop is about 0.9 times as deep as it is tall at every size. It was about 0.72. Case side photos and case drawings from an image search show lugs that arch down, with tips near the caseback plane. One 43 mm drawing places them about 1.4 mm below it. No published curvature values were found. Lug tips are now within 0.5 mm of the caseback plane. They were about 2.4 mm above it. The arch is a visual choice, not a supplier dimension.

### Verification

41 unit tests and the production build passed (959.5 kB main bundle, existing size warning). On the final code the Edge browser, artwork, Phase 1, component, foundation and performance suites passed one at a time. They include saved builds, JSON round trips and mobile. Frame pacing was 60.0 callbacks per second with a 16.7 ms p95, 1227 × 980 buffer, M2 Metal. It does not measure GPU completion. With vsync off, T-19 measured a median frame of 5.2 to 5.3 ms against 5.0 to 5.1 ms before the soft shadow.

All views were captured at 36, 40 and 41 mm, open and closed. The NH34, NH35, NH36 and Manual backs, the exploded view, seven straps and six case shapes were also inspected. Sol High and then Sonnet High reviewed each change. All confirmed findings were fixed. The last small fixes were checked by tests and captures, not by another review.

### Open issues

- A small bevel segment folds over at the hub end of each rotor window. It is not visible at 4x zoom.
- In Back view the polished case back ring and the lug edge near the crown are slightly brighter than before. They reflect the same card as the case flank.
- The wide holder ring around the movement at 40 and 41 mm has no supplier reference.
- The soft shadow replaces a block in the Three.js 0.188 shader. If an upgrade changes that block, the app logs a warning and uses the stock shadow.
- While Perspective rotates on a phone, the strap can leave the frame at some angles.
- Safari, Firefox and physical phones were not tested.

The user approved the [fixes](docs/specs/nh38-audit-fixes.md) on 2026-12-31.

## Rocket seconds hand

The user asked for the [Meridiano Found Rocket](https://parts.meridiano.fr/en-my/products/hand-rocket-second-hand) on 2027-01-01. **Hands > Seconds hand style** adds it as an option. The supplier gives 13.5 mm from center to tip. Other sizes are estimates scaled from the product photo. The hand keeps 13.5 mm on every dial. The body uses the hand pigment and glow. The supplier list of compatible movements does not name the NH38.

`secondHand` is an optional setting in version 1 files. Older builds load without it and keep the Classic hand.

Tests cover the 13.5 mm reach, tail, head size, minute hand clearance at every case size and hand style, and outlines that do not cross. Saved build validation is also covered. Open issue: the real hand was not measured, and its fit on an NH38 is not confirmed.

## Launch batch | 2027-01-01

Tasks T-23 to T-27 add autosave, share links, a faster first load, link previews and crash recovery. The [spec](docs/specs/launch-ready.md) lists the criteria. The site stays static and has no server code. Nothing is deployed.

- The undo history holds the design that autosave keeps. An opened link joins it only when edited, so it cannot replace earlier work.
- A link holds the name and design settings. Prices, product links, the recorded dial diameter and the dial image are left out.
- After a graphics loss the studio restarts with the same design and camera. A second loss within 30 seconds stops and offers **Try again**.
- Review and testing found cases where an opened link, a quick Undo, a late image upload or a second tab could replace a saved design. Each one has a regression test in `tests/launch.mjs`.

### Verification

All 58 unit tests, the production build and the seven Edge suites passed. The rotating default watch ran at 60 frames per second on an Apple M2, the same as `main` in alternating runs.

| First visit, simulated phone | Before | After |
| --- | --- | --- |
| First paint | 5.5 s | 0.24 s |
| Controls visible | 10 s | 2.6 s |
| First JavaScript file, compressed | about 270 kB | 91 kB |

The times are single runs on an uncompressed local server with a 1.6 Mbit/s connection, 150 ms latency and a 4x slower processor. The 3D code is a separate 183 kB file.

### Open issues

- 50 of 61 controls are smaller than 40 px on a phone.
- At 200 percent text size the phone header runs off the right edge.
- With several tabs open, the last edit wins. A crash can lose the edit that caused it.
- If a browser refuses to delete the autosaved design, **Start fresh** opens it again.
- Leaving the Dial section while an image is being prepared drops the image without a message. `main` does the same.
- A refresh returns from an unedited link to the visitor's own design.
- Physical phones, Safari, Firefox, screen readers and the system share sheet were not tested.
- Hosting, domain, name check, privacy page and contact link need decisions from the user.
