# NH38 audit fixes

| ID | What | Depends | Tier | Critical | Owner (provider/model/effort) | Folders | Zone | Done when |
|---|---|---|---|---|---|---|---|---|
| T-17 | Shared balance axis and fixed movement size per docs/specs/nh38-audit-fixes.md | - | 3 | no | Claude Opus 5.6 high | src/watch/movement.ts, src/watch/openHeart.ts, src/watch/movementLayout.ts, tests/movement.test.ts | part17 | criteria 1, 2 |
| T-18 | Smooth bevels and tight seats per docs/specs/nh38-audit-fixes.md | T-17 | 2 | no | Claude Opus 5.6 medium | src/watch/movement.ts, tests/movement.test.ts | part18 | criteria 3, 4 |
| T-19 | Bezel shadow and side light per docs/specs/nh38-audit-fixes.md | - | 3 | no | Claude Opus 5.6 high | src/scene/light.ts, src/watch/links.ts | part19 | criterion 5 |
| T-20 | Lighting and mobile audit captures per docs/specs/nh38-audit-fixes.md | - | 2 | no | Claude Opus 5.6 medium | tests/nh38-audit.mjs | part20 | criterion 6 |
| T-22 | Round wrist loop and curved case per docs/specs/nh38-audit-fixes.md | T-19 | 2 | no | Lead | src/watch/bracelet.ts, src/watch/case.ts, src/watch/links.ts, src/watch/shared.ts, src/scene/camera.ts, tests/bracelet.test.ts | part22 | criteria 8 and 9 |
| T-21 | Integration and rescoring per docs/specs/nh38-audit-fixes.md | T-17, T-18, T-19, T-20, T-22 | 2 | no | Lead | docs/screenshots/, PROGRESS.md, HANDOFF.md | part21 | criterion 7 |
