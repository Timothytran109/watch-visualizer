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
