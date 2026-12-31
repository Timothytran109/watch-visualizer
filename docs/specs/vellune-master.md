# Vellune master specification

**Decision record** Approved direction from five planning rounds. This document describes the intended product. [Progress](../../PROGRESS.md) records what actually runs. The [original brief](../PROJECT_BRIEF.md) remains the historical source. Its initial deadline and permissions have expired.

## Goal

Let a watch builder design a convincing watch, compare parts against documented measurements, and leave with a priced shopping list that identifies every unresolved fit question. Start with one real NH38 build. Keep visual quality and physical evidence independently testable. Preserve the ability to design without purchasing anything.

Vellune is the working platform name pending clearance. A watch can have custom branding or none. Keep the core experience local, usable without accounts and free of paid service requirements. Commercial launch is a future decision.

## Workspaces and behavior

All workspaces edit or reference one versioned design. A design includes selected components, appearance, candidate measurements, assets and part selections. Viewport controls and temporary calculations stay separate from saved design state. Undo a design change without losing the current camera.

| Workspace | User job | Acceptance scenario |
| --- | --- | --- |
| Studio | Explore a design in interactive 3D, then capture a still | Start with Champagne Classic, swap a part, inspect it from all angles, undo and export a matching image |
| Workbench | Associate actual parts with visual choices, review fit and budget | Replace a case, recompute only affected checks, retain the old selection in history, flag stale prices and export a shopping list |
| Collection | Save, duplicate, compare and organize watches | Reorder a named 12-slot box, compare two designs with synchronized lighting and camera, then edit a copy without changing the original |

Start in Free Design. Allow speculative combinations without blocking creativity. Build Mode uses the same design, highlights conflicting and missing evidence, and keeps unresolved checks visible in exports. Switching modes never discards work. A photorealistic render cannot certify compatibility.

## Design system and components

Open directly into the studio. Keep the watch dominant, the panel scrollable and the controls usable by keyboard, touch and mouse. Retain the warm neutral palette, minimal typography, meaningful swatches and accessible text labels. Maintain a usable layout on desktop Edge and small phone screens. Support reduced motion and independent camera control.

| Family | Distinct construction to model |
| --- | --- |
| Dress | Sculpted shoulders, fluted or smooth bezel, fitted five-link bracelet |
| Diver | Substantial case, marked rotating bezel, prominent lume, crown protection |
| Integrated sports | Faceted midcase, integrated first link and alternating metal finishes |
| Field | Brushed contours, legible Arabic track and fabric or leather attachment |

A lug outline alone does not constitute a new family. Parameterize each mounting interface in millimetres. Preserve +Y at 12, +Z toward the viewer and Z = 0 at the dial face. Maintain separate geometry for the case, crown and tube, back, bezel and insert, rehaut, crystal and magnifier, dial, indices, hands, movement, rotor where applicable, bracelet, end links and clasp. Each choice must change the preview or clearly identify itself as a planning measurement.

Support coordinated presets and independent controls for case shape, size, thickness, crown position, materials and finishing, bezel profiles and markings, optics, crown and engraving, individual hands including GMT, marker placement, day pigments and night emissions, movement decoration, back style and bracelet construction, taper and closure. Expose only functional controls. Distinguish simulated lume and illustrative movement motion from measured behavior.

Extend the existing raster overlay into a layer editor with ordering, visibility, opacity, positioning, rotation, scale, licensed fonts, curved text, logos, applied markers, minute tracks and calendar or balance cutouts. Persist an editable layer stack. A printable template must include a dimensional calibration mark and warn when physical dimensions are unknown. Validate size against a printed sample before claiming dimensional accuracy.

## NH38 reference build and evidence

1. Collect actual supplier links, variant identifiers, crown orientation, drawings, revisions, dated measurements and owned reference photos. Record missing data explicitly. The [technical notes](../REFERENCES.md) distinguish manufacturer data from modeled choices. No user-specific bill of materials or confirmed pairing was supplied at planning time.
2. Start with one matched case, holder, dial, movement and hands. Check the case seat, visible opening, dial feet, stem height, thread, crown position, hand mounting bores and stack, clearance at the crystal and caseback, lug and end-link fit. Check apertures relative to the hand axis. A no-date NH38 may use a closed dial or an open heart.
3. Store source, date, variant, units, tolerance and provenance with each value. Distinguish manufacturer drawings, seller claims, user measurements and design estimates. Re-evaluate when a dependent part or source changes. Preserve the prior evidence for audit.
4. Report **Confirmed** only for a documented match within required tolerances, **Conditional** for a documented modification or adapter, **Incompatible** for a demonstrated conflict and **Unknown** for missing or ambiguous evidence. A known conflict must remain visible even if other checks are unknown. Never promote a visual estimate to confirmation.
5. Start with manual supplier entries and product links. Track quantities, currency, prices, shipping, tax and dates. Show missing amounts separately from zero and avoid adding mixed currencies without a recorded conversion. Automate extraction only with permission, user review, source attribution and failure handling. No checkout or purchase automation.

The movement sequence covers NH34 GMT, NH35 date, NH36 day/date, NH38 closed/open heart, then NH39 and NH70-family studies, Miyota 8215 and 9015, PT5000 and Sellita SW200-1. Verify each exact variant before publishing technical rules. A generic hand-wound concept has no supplier identity.

## Architecture and delivery path

- Keep React, TypeScript, Vite and Three.js. Stabilize existing modules before restructuring. Separate design data, renderer, editor, evidence, asset storage and serialization. Version public data contracts. Reuse geometry, batch repeated hardware and release GPU resources.
- Interactive mode uses WebGL 2 as the baseline. Evaluate WebGPU only behind capability detection and a tested fallback. Prototype GPU path tracing separately for stills. Compare material parity, memory, runtime and device coverage before adoption. Blender is an optional offline asset and reference tool.
- Combine parametric parts and licensed GLB/glTF assets using documented scale, axes, mounting points and material slots. Validate geometry and external references before loading. Evaluate local STEP/STL conversion separately. Record version, origin and reuse rights for assets, reference images and fonts.
- Maintain version 1 JSON and existing browser collections during Phase 0. Later introduce IndexedDB for designs, components and evidence, browser file storage for large assets, and portable ZIP bundles with manifests. Test migration on copies, quota failure, rollback, missing assets and round trips before retiring any legacy path. PostgreSQL and synchronization are optional future work. No cloud dependency in the core flow.
- Keep file and URL inputs untrusted. Bound upload sizes, reject unsupported formats, validate at import and keep user designs and prices private. Never commit personal builds or credentials. Retain license notices.

## Phased backlog and exit criteria

| Phase | Deliverable | Exit evidence |
| --- | --- | --- |
| 0 Foundation | [Repair, review and workflow integration](phase-0.md) | Green build, regression checks, Edge captures, actual planner and hook checks, recorded limitations |
| 1 Photorealism | Metal, sapphire, contact shadows, dial response, movement finishing | Matched views against authorized references, ranked issues, before/after review and timing comparison |
| 2 Component library | Four distinct families, supported movement variants, modular attachment points | Swap and serialize combinations, inspect edge sizes and exploded assemblies, document geometry constraints |
| 3 Dial designer | Editable stack and calibrated output | Reload preserves layer order and transforms, printed scale measured against calibration mark |
| 4 Workbench | Parts, evidence, budget and modes | Fixtures for all four statuses, missing prices, changed parts, invalid imports and export |
| 5 Reference build | Reproduce the chosen NH38 assembly | Supplier and measurement ledger, match photos and report every remaining unknown before ordering |
| 6 Collection | Box, synchronized comparison, wrist estimates | Independent copies, persistent reorder, same-scale comparison and accessible controls |
| 7 Photography | High-resolution still pipeline | At least 3840 × 2160 landscape or corresponding portrait, consistent materials and clean fallback |
| 8 Commercial readiness | Accessibility, privacy, dependency, licensing and trademark review | Recorded review, device matrix, recovery plan and separate launch approval |

Start gathering reference evidence in Phase 0. Do not block visual experiments on missing supplier files. No phase implies authorization to deploy.

## Quality gates

Use deterministic fixtures, fixed time, identical camera, lighting and viewport for comparisons. Review front, perspective, side, exhibition back, dial macro, bracelet, daylight, dark studio, darkness and multiple presets on desktop and mobile. Score proportions, fit seams, machining, metal response, lens readability, dial details, typography, lume and shadows from 0 (broken) to 3 (reference match). Record reasons for regressions. Block visible clipping, floating parts, lost controls, unreadable time or critical regressions. Reviewed baselines are evidence, not automatic pixel tests.

| Target | How to evaluate |
| --- | --- |
| 60 FPS desktop, 30 FPS on named phones | Record hardware, browser, resolution, quality and frame intervals during motion after warmup. Report sustained rate and p95. Separate emulation from device evidence |
| Under 3 s local startup | Navigation to first usable watch in production preview, report cache state and median of five runs |
| Under 200 ms standard edits | Input to first updated frame across ordinary material and geometry swaps, report p95 separately from asset imports |
| No sustained memory growth | Repeat the same edit, load and removal cycle after warmup. Inspect heap, textures and geometries for a plateau |
| No application console errors | Capture browser console and page errors throughout the scenarios |

These are targets. Record what was measured. An animation callback rate alone is not a GPU benchmark.

## Delivery and authority

Astra leads architecture, integration and Edge verification. Use Claude for graphics and independent review, Codex for integration and tests, and Sol for bounded routine work. Assign one writer per file, separate worktrees for concurrent edits, and use another provider to review substantial changes. Start routine work at Medium, escalate difficult problems to High and reserve higher effort for unresolved decisions. Check available models and allowances, record observed usage where available, and identify missing telemetry. Do not silently substitute a provider.

Each feature needs scoped criteria, tests appropriate to risk, type checking, independent review, visual inspection for visible changes, saved-data compatibility and documented limits. Track decisions and handoffs in the repository. Feature commits, pushes and draft PRs are authorized. The user retains approval for merging, deployment, paid services, destructive changes, external publication beyond the agreed GitHub workflow and changes to the product vision.
