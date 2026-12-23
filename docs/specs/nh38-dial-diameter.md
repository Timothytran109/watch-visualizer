# Persist proposed NH38 dial diameter

**Status** Proposed. No code changes included in this spec.

## User outcome

A builder comparing two NH38 cases can record a candidate dial diameter once and recover it when opening a saved design or importing its JSON. The value represents a user entry. It does not establish fit or change the 3D dial.

## Scope and ownership

One builder owns src/builds.ts, src/App.tsx, src/ui/Dialogs.tsx, src/ui/FitGuide.tsx, tests/builds.test.ts and tests/browser.mjs. Update the README for changed behavior. Coordinate any additional file ownership with the lead. Leave geometry, lighting, vendor rules and product pricing unchanged.

## Suggested contract

- Add an optional numeric field named `nh38DialDiameterMm` to Build. When absent, show the original 28.50 mm example without representing it as a measurement. Keep version 1 files and saved collections readable.
- Trace all object construction paths, including readBuild, toFile, collection loading, selection, duplication and history. Explicit field lists can silently drop a new property.
- Accept finite numbers from 1 through 60 mm, matching the existing calculator range. Support hundredths. A blank input can be temporary during editing. Never persist a partial or invalid edit. Reject invalid imported values without replacing the active build.
- Keep the entry when changing case size in a build. A fresh preset or reset starts with the example. Keep the calculator hidden for NH35 and NH36.
- Use the existing dimensions function. Radial overlap equals half the difference between proposed dial diameter and modeled opening diameter. Negative overlap indicates a gap. Label zero as no overlap.

## Acceptance checks

| Action | Expected result |
| --- | --- |
| Load an old version 1 build with the field absent | No error. NH38 shows the default example |
| Enter 28.50 mm in the 36 mm and 40 mm models | 0.10 mm overlap per side and 1.90 mm gap per side, respectively |
| Enter 28.30 mm in the 36 mm model | Zero overlap |
| Enter 29.15 mm, close and reopen, undo and redo | The value survives reopening and follows history |
| Save, reload, duplicate, edit the duplicate, export and import | Values round-trip and the original stays independent |
| Import null, a numeric string or an out-of-range value | Clear error, active design unchanged |
| Load NH35 and NH36 presets | Existing calendar and save behavior remains intact |

Run the [handoff checks](../../HANDOFF.md#verify-before-integration). Include desktop and mobile screenshots of a nondefault value. Record any unresolved supplier dimensions separately.
