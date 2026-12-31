# Phase 0 | Stabilize Vellune

## Goal

Integrate interrupted style work and establish a repeatable baseline for the [master specification](vellune-master.md). Keep Champagne Classic and existing collections intact. Start from the eight TypeScript errors in the preserved work.

## Acceptance criteria

1. The production build succeeds. Classic, Cushion and Octagonal cases, Linen and Guilloché dials and Leaf and Pencil hands work in the inspector, 3D view, save and export flows.
2. NH34 adds a 24-hour scale, arrow and date. A whole-hour offset from -12 to +14 changes the second time relative to the main hands. Manual shows three hands without a date, lens, automatic label or visible rotor. NH38 keeps its optional opening.
3. Legacy version 1 builds still load with Classic and zero offset implied. Reject invalid new fields. Test collections, NH38 measurements, artwork and portable exports.
4. Exercise desktop and narrow viewports in Edge. Record visual evidence, console failures, frame pacing, remaining gaps and the next review action.
5. Validate the local planner, task briefs and branch protection. Document how to reproduce checks with and without private tooling.

## Real-result check

Open a saved NH34 build after refresh. Compare the offset, hands and case in the rendered view and exported file. Inspect Manual from both sides with a previously enabled lens. Open an NH38 preset and reload a measured dial.

## Constraints

Keep local operation and version 1 storage. Treat all dimensions as illustrative unless a source establishes them. Preserve user files. Keep private tooling outside tracked files.

## Relevant files

- src/config.ts and src/builds.ts define options and import validation.
- src/ui/ and src/App.tsx present and save selections.
- src/scene/studio.ts determines which assemblies rebuild. Each new input must invalidate its dependent geometry.
- src/watch/ builds parts, markings, optics and animation. Review the dial printing cache and hand stack together.

## Tests

Run npm test and npm run build. With the dev server on port 5173 run the Edge suites in AGENTS.md. Review captures manually and compare with existing docs/screenshots.

## Out of scope

Production launch, commercial clearance, physical compatibility approval, full movement CAD, automatic time zones, daylight saving rules, storage migration and the Phase 1 rendering overhaul.
