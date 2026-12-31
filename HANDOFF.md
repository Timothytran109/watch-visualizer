# Vellune handoff for the next lead

The app is a working, local React and Three.js watch configurator. The immediate user goal is to plan a real NH38 build in Microsoft Edge. Preserve the 36 mm Champagne Classic default and the existing NH35 and NH36 designs.

Read the [master specification](docs/specs/vellune-master.md) for current decisions. Check the [Phase 1B criteria](docs/specs/phase-1b.md), [workflow](.workflow/HANDOFF.md) and latest progress entry before starting a task.

## Claude lead checkpoint

Resume from **`feature/vellune-phase-1b`**. The last application and evidence checkpoint is `3f84b02`. All seven Phase 1B areas and the shared controls are integrated. No implementation task was in flight at handoff. Check `git status -sb`, `git worktree list` and the current PR bases before building. Review the stack in dependency order.

| Draft | Head | Base at handoff | Contents |
| --- | --- | --- | --- |
| [#1](https://github.com/Timothytran109/watch-visualizer/pull/1) | `feature/vellune-foundation` | `main` | Master spec, NH38 diameter, artwork, NH34 and Manual |
| [#2](https://github.com/Timothytran109/watch-visualizer/pull/2) | `feature/vellune-phase-1` | `feature/vellune-foundation` | Live time, NH38 presets, dial finishes, chapter rings and optics |
| [#3](https://github.com/Timothytran109/watch-visualizer/pull/3) | `feature/vellune-phase-1b` | `feature/vellune-phase-1` | Dive inserts, hands, cases, straps, dial options, movement detail and usage reports |

The third branch includes the earlier two. Recheck the stack if a PR has since merged. Feature commits, feature pushes and draft PRs are authorized. Get user approval before merging, deploying, paying for services or performing destructive operations.

**Last verified run.** All 21 unit tests, the production build and the Edge suites passed. The M2 delivered about 60 animation callbacks per second on the rotating default watch. The main bundle triggered a size warning at 950.5 kB. Phone evidence uses a narrow desktop viewport. See [Phase 1B captures](docs/screenshots/phase-1b/) and [progress](PROGRESS.md) for details.

**Model and usage.** Claude leads. Prefer Opus 5.6 Medium for routine work and review, High for complex graphics. Keep Codex use low. The previous CLI warned about the model name while completed calls reported `claude-opus-5-6`. Check returned model metadata. Use `npm run usage` for local worker results and `npm run usage:claude` for saved sessions in this checkout. The reports can overlap and cannot show remaining subscription allowance. See [usage instructions](README.md#local-usage-reports).

## Suggested next task | NH38 visual audit

1. Start with Emerald Open Heart in Edge. Select **Display time > Photography · 10:10**, Studio lighting and a 1440 × 940 viewport. Compare open and closed dials in Front, Macro, Side, Back and Bracelet views. The balance keeps moving independently.
2. Check aperture edges, hand clearance, end-link seams, reflections and movement shading. Compare with [existing captures](docs/screenshots/phase-1/) and [reference boundaries](docs/REFERENCES.md). Repeat at 36 and 41 mm. Record the preset, view, light, size and reproduction steps for each defect.
3. Rank findings by visibility and impact. Use the [master quality gates](docs/specs/vellune-master.md#quality-gates). The first deliverable is a scored comparison with a proposed fix for the highest priority issue. Document missing reference photos or measurements. Supplier fit remains unknown.
4. For implementation, scope a new task in tstack. Verify the fix at the same poses, check saved builds and compare frame pacing. Preserve live time on launch. A true integrated bracelet, a single pass NATO strap and moving skeleton gears remain future work.

## Original vision

Read the [original project brief](docs/PROJECT_BRIEF.md) for the full vision, visual quality criteria and feature priorities. Its deadline, usage limits and permissions applied to the initial session. Follow current instructions for each new session. NH38 support was requested after the brief and is now a priority. Use [progress](PROGRESS.md) and the [roadmap](ROADMAP.md) to distinguish implemented features from future work.

## Start here

1. Read [README](README.md) for controls and architecture, [reference boundaries](docs/REFERENCES.md) for sourced dimensions and [progress](PROGRESS.md) for prior checks.
2. Run `git status -sb`. Use Node 26 and npm 12. In a fresh checkout run `npm ci`, then `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort`. Open [the studio](http://127.0.0.1:5173/).
3. Select Emerald Open Heart and open Build summary. Expand NH38A dimensions & dial clearance. Enter 29.15 mm, close the dialog and reopen it. The active build should retain the diameter. Save the build and load it after a refresh to check persistence.
4. Review the [implemented diameter contract](docs/specs/nh38-dial-diameter.md) before changing build data. The next [roadmap](ROADMAP.md) priority is a visual audit. Collect NH38 supplier evidence in parallel.

## Coordinate work

| Owner | Files or responsibility | Integration dependency |
| --- | --- | --- |
| Lead | Agree on data contracts, assign files, integrate and inspect the resulting diff | Give one writer ownership of shared files in each batch |
| Build and UI builder | Build schema, persistence and inspector controls | Own the state changes end to end, including the tests |
| Researcher, in parallel if supplier references are available | Record part numbers, drawing revisions, source URLs, units and unknowns in a separate research note | No fit conclusions without a specific case and dial |
| Graphics builder, for later visual tasks | Geometry in src/watch and lighting and rendering in src/scene | Coordinate changes to shared.ts and studio.ts with the lead |
| Reviewer | Reproduce the issue on the base, then check the integrated change on Edge and report findings by severity | Review actual saves, exports and screenshots |

Use separate worktrees and different server ports for concurrent builds. Pass the matching origin through the URL environment variable. Local storage is specific to the browser profile and origin. Export a JSON copy before switching origins. Use synthetic test builds and keep personal product lists out of Git.

## Preserve these contracts

- One unit is one millimetre. Twelve points toward +Y, the viewer toward +Z, and the dial face is at Z = 0. The NH38 opening center stays fixed relative to the hand axis. The visible dial radius changes with case size.
- The NH38 can have a closed or open dial. Neither has a date or date magnifier. Geometric overlap alone cannot establish real hardware compatibility. No supplier catalog or confirmed pairings are bundled.
- Keep local saves and version 1 JSON readable. Validate imports at the data boundary. Design history, saved builds and temporary camera settings have distinct lifetimes.
- For new visual settings, check the rebuild keys in src/scene/studio.ts. Verify resources are disposed on changes and stationary views redraw when required. All runtime assets should work locally.

## Verify before integration

Run these from a second terminal with the server running. The browser commands use an isolated profile and require an installed Edge browser.

```sh
npm test
npm run build
PW_CHANNEL=msedge npm run test:browser
PW_CHANNEL=msedge node tests/artwork.mjs
PW_CHANNEL=msedge node tests/phase1.mjs
node tests/components.mjs
PW_CHANNEL=msedge node tests/foundation.mjs
PW_CHANNEL=msedge node tests/performance.mjs
git diff --check
```

Frame pacing is device-specific. The browser suite writes captures under test-results. Compare them manually with [the saved views](docs/screenshots/), including mobile, macro, back and mixed lume. The saved views are visual references. The suite does not compare pixels automatically.

Return the changed files, checks run and any skipped checks, before and after evidence, remaining uncertainties and the next action. Keep publication and deployment decisions with the user.
