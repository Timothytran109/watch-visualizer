# Launch readiness, first batch

| ID | What | Depends | Tier | Critical | Owner (provider/model/effort) | Folders | Zone | Done when |
|---|---|---|---|---|---|---|---|---|
| T-23 | Share link and draft modules per docs/specs/launch-ready.md | - | 2 | no | Claude Opus 5.6 medium | src/share.ts, src/draft.ts, src/ui/ShareDialog.tsx, tests/share.test.ts | part23 | criteria 1, 2 module contracts |
| T-24 | Session split and context events per docs/specs/launch-ready.md | - | 2 | no | Claude Opus 5.6 medium | src/session.ts, src/scene/, tests/session.test.ts | part24 | criteria 3, 5 module contracts |
| T-25 | Page shell, metadata and preview image per docs/specs/launch-ready.md | - | 2 | no | Claude Opus 5.6 medium | index.html, vite.config.ts, public/, scripts/preview-image.mjs | part25 | criteria 3, 4 |
| T-26 | Recovery screen and launch suite per docs/specs/launch-ready.md | - | 2 | no | Claude Opus 5.6 medium | src/ui/Recovery.tsx, src/main.tsx, tests/launch.mjs | part26 | criterion 5 and the suite |
| T-27 | Integration per docs/specs/launch-ready.md | T-23, T-24, T-25, T-26 | 2 | no | Lead | src/App.tsx, src/style.css, src/ui/Dialogs.tsx, README.md, PROGRESS.md, HANDOFF.md, CLAUDE.md, docs/ | part27 | criterion 6 |
