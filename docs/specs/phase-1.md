# Phase 1 | NH38 visual study and configurable parts

## Goal

Improve dial depth, finish separation and optics on the original open-heart build. Add a first set of independently selectable parts inspired by the supplied supplier catalog. Use original procedural art.

## Acceptance criteria

1. Stardust, Frost and Stone are deterministic, tintable dial finishes. Preserve artwork, minute track, date and NH38 cutout. Limit shader aliasing and avoid expensive per-frame procedural noise.
2. A separate chapter ring offers Original, Black, Silver and Blue with a printed minute track on alternate rings. Preserve crystal, hand and aperture clearance across all sizes and exploded mode.
3. Improve NH38 aperture contact shading and balance finishing without changing its center, motion or the closed dial.
4. Refine surface response on brushed metal and sapphire. Preserve legibility and existing optical features without extra render passes.
5. Hands run from local time by default. Preserve the fixed photography pose. Controls, summary and version 1 persistence cover the options. Verify old saves, malformed fields and exports. Compare fixed Edge views and frame pacing with the foundation build. Record remaining risks.

## Real-result check

Inspect Emerald Open Heart with and without the opening, then reload a customized build. Check macro, side, back, bracelet, narrow viewport and dark lighting. Compare against the foundation at the same camera and time.

## Constraints

Keep the default preset and local operation. No supplier artwork, trademarks, prices or claims of compatibility. No dependencies. The lead owns integration, data contracts, evidence and documentation.

## Tests

Run AGENTS.md checks and node tests/phase1.mjs with Edge. Inspect matched images before integration.

## Out of scope

Purchasing, catalog mirroring, certified dimensional models and migration of the parts list.

## Relevant files

Read src/config.ts, src/watch/shared.ts and the files named by your claim. Check src/scene/studio.ts for invalidation.
