# Session log

## 2026-12-17: Usability pass on the page (D54)
- By: Claude Code · cloud · 2026-12-17
- Done: Used the page in mock mode as several kinds of user (spec 014). Check audio, Sync again and Get no longer move the explorer; search shows a spinner and "Searching for …" at once; Back returns to a search (cached); newest navigation wins; refresh in place after the queue or a check ends; Cancel confirms and the admin label is right. Added tests/web/page-ux.js. UI.md, TESTING.md, DECISIONS D54, ROADMAP/MILESTONES M12.
- Done (later): Start keeps the place too (owner's pick); a ✕ per queue row cancels one item (D55); 0.8.0.0 is on main, built and tested (CI green). Releases now run from GitHub: Actions > Release > Run workflow (D56, .github/workflows/release.yml); its dry run on main passed (586 tests, zip and manifest built). Cloud sessions may not push tags or create releases, so the owner presses Run for 0.8.0.0. Made the late-download Bazarr test wait longer; it timed out on the Windows runner.
- Next: owner runs the 0.8.0.0 release from Actions; owner checks M12 on the real server; decide the backlog items (scoped search, phone header).
- Blockers: None. (.NET 10 and PowerShell were installed in the cloud session; build, 586 tests and the page checks pass.)
- Spec status: 12 of 14 specs done.

## 2026-12-04: Plans moved into docs/ for the progress board
- Done: Wrote docs/GOALS.md, MILESTONES.md, specs and BACKLOG.md from docs/ROADMAP.md, MOVIES-PLAN.md and BAZARR-PLAN.md. Open owner checks are gathered in M11.
- Next: pick the next milestone with the owner; keep ticket and milestone status current while working.
- Blockers: None
- Spec status: 11 of 13 specs done.
