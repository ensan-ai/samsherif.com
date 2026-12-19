# Start here · Sam's Mac

One project, one repository. Sam's path is `$HOME/samsherifwebsite` (typically /Users/sam/samsherifwebsite). A cloud agent prepared and verified this handoff; it has not modified the physical Mac. Use the agent or Terminal on the Mac to sync it.

## Safe sync

If the directory does not exist:

```bash
git clone https://github.com/ensan-ai/samsherif.com.git "$HOME/samsherifwebsite"
cd "$HOME/samsherifwebsite"
git status --short --branch
```

If it exists and is a Git repository:

```bash
cd "$HOME/samsherifwebsite"
git status --short --branch
git remote -v
git fetch origin
git log --oneline --left-right HEAD...origin/main
```

Confirm origin is the correct GitHub repository and there are no local modifications or local commits that would be overwritten. Then, if main can fast-forward:

```bash
git switch main
git merge --ff-only origin/main
git rev-parse HEAD
```

If the directory is a non-Git folder or history diverged, inspect and preserve local work. Do not reset, delete it, overwrite assets or force-push. A new worktree or separate temporary clone can be used for comparison.

## Agent prompt

```text
Work in ~/samsherifwebsite. Verify Git remote and current branch; sync latest main without destroying local changes. Read AGENTS.md, MASTER-PLAN.md, STATE.md, docs/TASKS.md, docs/SYSTEM-TREE.md, docs/UI-UX.md, docs/BRAND-GUIDELINES.md and relevant contracts. The current UI is approved: preserve it and orbit hero, Cairo Arabic, Manrope Latin. The identity and starter avatars already live in public/identity and public/avatars. Start E01 from README with a fresh separate local D1 if needed. After E01 passes, implement B01 and E04 in order, following TASKS dependencies. Implement the backend and internal APIs using mock connectors until authorized providers are available. Use branches per task, tests and build, and checkpoint STATE. No paid/live services, public deploy, external sends or production migration. Stop only for a real dependency; progress on independent tasks. Do not ask Sam again to choose the accepted UI, font or image direction.
```
