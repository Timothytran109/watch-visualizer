# Launch readiness, first batch

**Status** Built on 2027-01-01 and waiting for the user's review. Results are in [progress](../../PROGRESS.md#launch-batch--2027-01-01). Do not deploy or publish. The live table is [.workflow/TASKS.md](../../.workflow/TASKS.md).

## Goal

A visitor keeps their design, can share it, sees something at once, and can recover from a failure. The site stays a static app with no server. Version 1 JSON, saved builds and all controls stay unchanged.

## Acceptance criteria

1. **Autosave.** A refresh restores the current design, its parts and its dial image. A damaged draft is ignored and never blocks the app. When storage is full or blocked the app still works and says once that autosave is off. Saved builds are never touched.
2. **Share link.** A link opens the same design on another browser with no server. It holds the name and design settings only. Prices, product links, the recorded dial diameter and the dial image are left out, and the dialog says so. Links are untrusted: bad, huge or compressed-bomb input shows a message and keeps the visitor's design. Opening a link does not overwrite the visitor's autosaved design until they edit. Undo returns to it.
3. **Fast first paint.** The page shows the brand and a loading message before any JavaScript runs. The controls load without Three.js. The 3D code is a separate chunk. A spinner covers the stage until the first watch frame is drawn.
4. **Link previews.** Title, description, Open Graph and card tags, icons, web manifest and a 1200 x 630 preview image. Absolute URLs come from the `SITE_URL` environment variable at build time, because no domain is chosen. Without it the build works, omits tags that need an absolute URL and prints a note.
5. **Recovery.** A render error shows a recovery screen with Reload, Download my design and Start fresh. A lost graphics context restarts the studio with the same design and view. A second loss within 30 seconds stops the loop and shows a message with a Try again button. A failed 3D download shows the same message style.
6. **Integration.** Unit tests, build, all Edge suites and the new launch suite pass. Frame pacing is not worse than main on the same machine.

## Contracts

The lead alone edits `src/App.tsx`, `src/style.css` and `src/ui/Dialogs.tsx`. Workers deliver modules with exactly these exports.

```ts
// src/share.ts (T-23). No React, no Three.js. Runs in Node and the browser.
export const shareLimit: number                       // longest accepted code, in characters
export function encodeShare(build: Build): Promise<string>     // base64url of deflate-raw JSON {v:1,name,config} without artwork, artScale, artRotation
export function decodeShare(code: string): Promise<Build>      // validated through readBuild, blank parts. Throws Error on any bad input
export function shareCode(hash: string): string | null         // '#d=<code>' to code, otherwise null
export function shareUrl(code: string, base: string): string   // base without its hash or query, plus '#d=' + code
// src/draft.ts (T-23)
export const draftKey = 'vellune:draft:1'
export function loadDraft(storage?: Storage): Build | null     // null when missing or invalid
export function saveDraft(build: Build, storage?: Storage): boolean   // false when storage refuses
export function clearDraft(storage?: Storage): void
// src/ui/ShareDialog.tsx (T-23). Content only. The lead wraps it in Modal.
export function ShareDialog(props: { build: Build }): JSX.Element

// src/session.ts (T-24). No Three.js import, direct or indirect.
// Moves here: qualities, Quality, Session, newSession, environments, Environment, LightOptions, defaultLight, backdrop, views, View
// src/scene/studio.ts (T-24)
new Studio(canvas, zoom: (n:number)=>void, events?: { ready?: () => void, lost?: () => void })
// ready fires once, after the first frame with a configured watch is drawn.
// lost fires once on webglcontextlost. The instance stops rendering. The lead disposes it and makes a new one on a new canvas.

// src/ui/Recovery.tsx (T-26)
export class Recovery extends React.Component<{children: ReactNode}>   // error boundary, wraps App in main.tsx
```

## Out of scope

Deployment, domain, analytics, privacy page, touch target sizes, preset gallery and name clearance.

## Tests

`npm test`, `npm run build`, the Edge suites in [AGENTS.md](../../AGENTS.md) one at a time, then `node tests/launch.mjs`.
