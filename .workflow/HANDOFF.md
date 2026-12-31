# Integration

Read [the project handoff](../HANDOFF.md) and [Phase 1B](../docs/specs/phase-1b.md). The lead owns workflow setup, documentation, evidence and integration. Task rows describe scope. Check PROGRESS.md before assigning work again.

The app and tests run without tstack. Authorized maintainers can install the private planner and hooks locally in a fresh clone with no existing hooks. Check git config --get core.hooksPath and inspect .git/hooks first. Use the trusted tstack repository URL in TSTACK_URL.

```sh
git clone "$TSTACK_URL" .git/tstack
git -C .git/tstack checkout --detach 310e182ce469883fc15f9d91c3116f81491cac23
git config --local core.hooksPath "$PWD/.git/tstack/hooks"
python3 .git/tstack/scripts/plan.py --root "$PWD"
python3 .git/tstack/scripts/plan.py --root "$PWD" --brief T-9 --check
```

This is a local planner and hook integration. Keep the framework private. Feature task branch claims depend on the committed task table. Review the integration branch separately.
