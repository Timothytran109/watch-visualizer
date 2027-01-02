# Integration

Read [the project handoff](../HANDOFF.md) and [Phase 1B](../docs/specs/phase-1b.md). The lead owns workflow setup, documentation, evidence and integration. Task rows describe scope. Check PROGRESS.md before assigning work again.

## Resume as Claude lead

1. T-9 through T-16 in [phase-1b.md](phase-1b.md) are complete. T-17 through T-22 in [TASKS.md](nh38-audit.md) are also complete. Existing `feat/T-*` worktrees may still be present locally. Their changes were integrated by cherry-pick, so hashes can differ. Preserve those worktrees and use fresh IDs starting at T-28 after checking for newer assignments.
2. For a new batch, branch from the latest integrated tip. Archive the previous task table as `.workflow/phase-1b.md` when replacing it. Write the next numbered spec, update [claims](claims.md) and the task table together, and commit them before creating builder worktrees. Keep shared schema and renderer keys with one owner.
3. Run the planner and check each new brief using the commands below with the new task ID. Use a separate `feat/T-<number>` branch for each writer. Create worktrees outside the running Vite root. Adding another tsconfig inside the watched tree previously caused a full reload during browser tests.
4. From each builder worktree run `git hook run pre-commit -- --check-range <planning-commit>` after committing. Review the diff, integrate approved changes on the feature branch and run the [verification steps](../HANDOFF.md#verify-before-integration) sequentially. Record evidence and unresolved issues in PROGRESS.md.

The planner and hooks are local. This checkout previously used `.git/tstack`. Check `git config --local core.hooksPath` and the planner path before setup. Previous dispatch scripts and raw results under `.tmp/` are private, optional and absent from fresh clones.

The app and tests run without tstack. Authorized maintainers can install the private planner and hooks locally in a fresh clone with no existing hooks. Check git config --get core.hooksPath and inspect .git/hooks first. Use the trusted tstack repository URL in TSTACK_URL.

```sh
git clone "$TSTACK_URL" .git/tstack
git -C .git/tstack checkout --detach 310e182ce469883fc15f9d91c3116f81491cac23
git config --local core.hooksPath "$PWD/.git/tstack/hooks"
python3 .git/tstack/scripts/plan.py --root "$PWD"
python3 .git/tstack/scripts/plan.py --root "$PWD" --brief T-9 --check
```

This is a local planner and hook integration. Keep the framework private. Feature task branch claims depend on the committed task table. Review the integration branch separately.
