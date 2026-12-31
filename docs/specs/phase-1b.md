# Phase 1B | Component choices and local usage

## Goal

Give the builder control of the dive insert, dial, hands, case and strap while preserving the running watch and all previous designs. Use original geometry and finishes. Track local Claude usage separately from subscription limits.

## Acceptance criteria

1. Dive only shows primary insert color, optional split color with top and bottom halves, insert material and timing scale. Keep the gasket dark. Markings contrast on each half. Retain bezel metal, elapsed minutes, countdown and 24-hour GMT choices.
2. Add tintable Meteorite, Mother of pearl, Enamel, Skeleton, Aventurine and Waffle dial finishes. Skeleton needs real apertures with visible illustrative mechanics, clear of balance, date, hands and markers. Preserve printed art and existing finishes.
3. Add distinct Snowflake, Cathedral, Syringe and Skeleton hand profiles, true openings on Skeleton and independent optional hour and minute enamel colors. Keep second color, motion, metal edges and lume.
4. Add Diver, Vintage and Integrated lug and case profiles, crown guards and crown locations at 3, 4 and 9. Rotate crown and guards as one. Keep bracelet interfaces. Positions are illustrative and do not relocate dial apertures.
5. Add Rubber, NATO, Mesh and Beads of rice to the existing curved wrist path. Give straps an adjustable taper in mm of total width reduction, with the original taper when absent. Keep all clasp and link attachments coherent.
6. Improve contact shadows, reflections and rear movement finishing without a new render pass. Preserve live hands, lens, lighting modes and material disposal.
7. Install pinned ccusage locally for offline Claude project reports. Include project-only totals from nonpersistent Opus result files, separate from session reports. No prompt, secret, global session detail or private log in Git. Test aggregation on synthetic data.
8. Expose functional controls, summary, renderer invalidation, optional version 1 import validation, unit and Edge checks. Verify combinations, mobile width, invalid imports, old saves, performance and PNG output.

## Contract

Lead owns config, build validation and renderer keys. Add to existing union arrays in criteria order with exact capitalization. All new fields optional in Config. Dive insertColor hex default #12141a, insertSecond hex absent means solid, insertMaterial Ceramic or Aluminum or Sapphire default Ceramic, insertScale Elapsed or Countdown or GMT default Elapsed. Hour and minute colors hourColor and minuteColor are optional hex. crownPosition is number 3, 4 or 9 default 3. crownGuards boolean default false. taper number 0 to 6 inclusive whole millimetres. Rubber and NATO use c.leather as color. Mesh uses c.outerMetal. Beads of rice uses both link alloys. Skeleton is a valid value for both finish and hands.

## Relevant files

See the task claims, src/config.ts, src/watch/shared.ts and src/scene/studio.ts. Preserve geometry in mm with positive Y at twelve and Z toward the viewer.

## Real-result check

Customize a running NH38 with a two-color dive insert, inspect both sides in Edge, load the saved version and verify JSON and PNG. Show examples of every new part. Preserve the old Champagne Classic default.

## Tests

Run the unit suite, production build, Edge regressions, targeted screenshots, timing comparison and independent review.

## Constraints

Only T-15 changes dependencies. No production deployment, supplier fit claims, remote assets, generated credentials or private usage data in commits.

## Out of scope

Supplier compatibility, physical stem relocation, precise escapement simulation and official account quota reporting.
