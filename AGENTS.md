# Instructions for AI agents (any tool)

Project context, rules and commands are in `CLAUDE.md`. It is written for Claude Code but applies
to every tool: read it first and follow it. This file adds the shared workflow for the owner's
progress board and for several AI sessions working on this repo at once. Claude Code imports it
from `CLAUDE.md`.

- No AI attribution in commits, PRs or files (no co-author or session trailers, no "generated with"
  lines). The one exception is the `Claimed by:` and `- By:` lines below.
- Pull before you start, and again before you claim a ticket. A branch you create is named
  `<tool>/<short-topic>` (for example `codex/fix-login`), so the board can tell which tool works on it.

## Progress board

The owner's progress board reads `docs/` from the most recently pushed branch. Goals are in
`docs/GOALS.md`, milestones in `docs/MILESTONES.md`, work in `docs/specs/NNN-<slug>.md` with tickets in
`docs/specs/NNN-<slug>/NN-<slug>.md`, ideas in `docs/BACKLOG.md` (`- [source, YYYY-MM-DD] item`, newest
at the top). Keep them current while you work, not only at the end:
- Starting a spec or ticket: set `Status: in-progress` and commit. Finishing: `Status: done` and commit.
  Statuses: `ready-for-agent` | `in-progress` | `done` | `wontfix`. Keep `Blocked by:` (`NN, NN` or `None`) current.
- Several AI sessions may work here at once. Before starting a ticket, read its `Claimed by:` line;
  if another session claimed it in the last few hours, pick another or ask the owner. When you set
  `Status: in-progress`, add `Claimed by: <tool> · <PC name, or cloud> · <YYYY-MM-DD HH:MM>` under
  `Blocked by:` (for example `Codex · cloud · 2026-12-04 14:05`) and commit and push at once; remove it when done. Session log entries get a `- By:`
  bullet in the same format.
- New work gets a spec (and tickets if it has steps) naming its `Milestone:` and `Goals:`.
- A milestone starts or is met: set its `- Status:` (`planned` | `active` | `done`) in the same commit.
- Push after each of these commits.
- Session end with a ticket unfinished: remove your `Claimed by:` from it and say where you
  stopped under `- Next:`.
- At session end, add an entry at the top of `docs/SESSION_LOG.md`: `## YYYY-MM-DD: <title>`, then
  `- By:`, `- Done:`, `- Next:`, `- Blockers:` and `- Spec status:` bullets.
Milestone detail stays in `docs/ROADMAP.md` (its M7 Danish section is M9 here, Movies and Bazarr are M10, the owner checks are M11); tick both in the same commit.
