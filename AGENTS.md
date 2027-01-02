# Vellune engineering

Commands: test `npm test` · lint `git diff --cached --check` · build `npm run build`

Read HANDOFF.md, docs/specs/vellune-master.md and the assigned spec. Check git status. Respect existing changes. Coordinate ownership in .workflow/TASKS.md and .workflow/claims.md before parallel work. Each builder uses a separate worktree on feat/<id>. Keep integration on a feature branch. Use the current user's authorization for commits and remote actions. Never push directly to main.

Use Node 26 and npm ci. Preserve the version 1 file and collection formats. Keep watch geometry in millimetres. Every visible change needs browser evidence and independent review. Record open issues and tests in PROGRESS.md.

Run the dev server with npm run dev -- --host 127.0.0.1 --port 5173. In a second terminal run these checks sequentially with Microsoft Edge installed.

```sh
export PW_CHANNEL=msedge
npm run test:browser
node tests/artwork.mjs
node tests/phase1.mjs
node tests/components.mjs
node tests/foundation.mjs
node tests/performance.mjs
node tests/launch.mjs
```
