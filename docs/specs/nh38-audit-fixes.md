# NH38 audit fixes

**Status** Complete. Approved by the user on 2026-12-31. Results are in [progress](../../PROGRESS.md#nh38-visual-audit--scored). The live table is [.workflow/TASKS.md](../../.workflow/TASKS.md).

## Goal

Fix the ranked defects from the [NH38 visual audit](../../PROGRESS.md#nh38-visual-audit--scored). One balance must exist in one place. Keep version 1 JSON, saved builds and all current controls unchanged. No new Config field is needed.

## Acceptance criteria

1. **One balance axis.** Dial opening and rear balance use one shared constant, x -6.827 and y -0.558 mm in watch coordinates. The rear group is rotated 180 degrees about Y, so its local position is x +6.827, y -0.558. Both sides use the same rim radius (3.11 mm now on the dial side, 3.53 mm on the back) and turn the same way in watch coordinates. The same angle is applied in both local frames today, so the two sides turn in opposite directions. Wheels and bridges clear the balance. A visible bridge carries its jewel.
2. **Fixed movement size.** The movement main plate is 27.40 mm in diameter at every case size. A separate plain holder ring fills the space to the case. Jewels, wheels and screws stay on the plate. At 36 mm the plate is 28.08 mm today and at 41 mm it is 33.08 mm.
3. **Smooth bevels.** Curved bridge and rotor bevels show a continuous highlight in the Back close-up at 36, 40 and 41 mm. Corners stay crisp.
4. **Tight seats.** The shade around screws and jewels ends within about 0.25 mm of the part. Rotor shade is unchanged.
5. **Bezel shadow and side light.** The fluted bezel shadow has a soft edge on end links and lugs in Perspective and Bracelet. In Side view the case flank and links show a graded reflection instead of near black. Front, Macro and Back exposure stay visually unchanged in Studio. Check the other six environments for regressions.
6. **Audit coverage.** `tests/nh38-audit.mjs` also captures Perspective, Daylight, Dark studio, Darkness and a 390 px viewport, with a fixed clock.
7. **Integration.** Unit tests, build, all Edge suites and frame pacing pass one at a time. Before and after captures use the same poses. Saved builds and JSON load unchanged. Scores are updated.
8. **Round wrist loop.** Requested by the user on 2026-12-31 with a reference photo. In Side view the strap loop, from crystal to clasp, is at least 0.85 times as deep as it is tall at 36, 40 and 41 mm (about 0.72 before). The curve has no flat side and no kink at the lugs or clasp. All seven strap types follow it, and Side and Perspective keep the whole loop in frame on desktop and mobile.
9. **Curved case.** Requested by the user on 2026-12-31. Case drawings and side photos show lugs that arch toward the wrist, with tips about level with the caseback. All six case shapes follow one arch. Lug tips end within 0.5 mm of the caseback plane (about 2.4 mm above it before). End links, spring bars and straps follow without gaps. The bezel seat, crown, movement and plan outline do not change.

## Tasks

| ID | What | Depends | Tier | Critical | Owner (provider/model/effort) | Folders | Zone | Done when |
|---|---|---|---|---|---|---|---|---|
| T-17 | Shared balance axis and fixed movement size per docs/specs/nh38-audit-fixes.md | - | 3 | no | Claude Opus 5.6 high | src/watch/movement.ts, src/watch/openHeart.ts, src/watch/movementLayout.ts, tests/movement.test.ts | part17 | criteria 1, 2 |
| T-18 | Smooth bevels and tight seats per docs/specs/nh38-audit-fixes.md | T-17 | 2 | no | Claude Opus 5.6 medium | src/watch/movement.ts, tests/movement.test.ts | part18 | criteria 3, 4 |
| T-19 | Bezel shadow and side light per docs/specs/nh38-audit-fixes.md | - | 3 | no | Claude Opus 5.6 high | src/scene/light.ts, src/watch/links.ts | part19 | criterion 5 |
| T-20 | Lighting and mobile audit captures per docs/specs/nh38-audit-fixes.md | - | 2 | no | Claude Opus 5.6 medium | tests/nh38-audit.mjs | part20 | criterion 6 |
| T-22 | Round wrist loop and curved case per docs/specs/nh38-audit-fixes.md | T-19 | 2 | no | Lead | src/watch/bracelet.ts, src/watch/case.ts, src/watch/links.ts, src/watch/shared.ts, src/scene/camera.ts, tests/bracelet.test.ts | part22 | criteria 8 and 9 |
| T-21 | Integration and rescoring per docs/specs/nh38-audit-fixes.md | T-17, T-18, T-19, T-20, T-22 | 2 | no | Lead | docs/screenshots/, PROGRESS.md, HANDOFF.md | part21 | criterion 7 |

T-17, T-19 and T-20 can run in parallel. T-18 waits for T-17 because both edit movement.ts. Sol at High reviews each diff read-only before integration.

## Design for T-17

- Put the axis, the plate radius, wheel positions and radii, and screw and jewel positions in `src/watch/movementLayout.ts`. It holds plain numbers and no Three.js import, so Node unit tests can load it.
- Moving only the balance does not work. At the shared axis the current 3.53 mm rim overlaps the second and third wheels by 1.01 and 4.14 mm. Start by mirroring the rear layout left to right and turning it about 39 degrees. That puts the balance at the correct angle. Then move it inward from 8.31 to 6.85 mm and respace the nearest wheel.
- Unit test: both sides resolve to the same watch coordinate, the rotation signs oppose in local frames, no wheel or screw overlaps the balance rim, and every part lies within the 13.70 mm plate radius.
- All movements share these rear parts, so NH34, NH35, NH36 and Manual change too. The layout stays illustrative.

## Relevant files

src/watch/movement.ts, src/watch/openHeart.ts, src/watch/case.ts, src/watch/shared.ts, src/scene/light.ts, src/scene/studio.ts, tests/nh38-audit.mjs and [reference boundaries](../REFERENCES.md).

## Tests

`npm test`, `npm run build`, then the Edge suites in [AGENTS.md](../../AGENTS.md) one at a time. Recapture the audit at 36, 40 and 41 mm.

## Out of scope

Real NH38 bridge shapes, escapement simulation, supplier fit and a second-hand color change in the preset.

## Risks

- The rotor covers the lower half at rest, so it will hide part of the balance at its new position. This matches the geometry and is not a defect.
- Side light shares one environment map with every view. Changes can shift Front highlights.
