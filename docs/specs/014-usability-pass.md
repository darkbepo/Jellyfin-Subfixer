# 014: Usability pass

Status: done
Blocked by: None
Milestone: M12
Goals: G1

From the owner (2026-12-17): Check audio jumped back to the start, and a search gave no sign it was running. The page
was then used in mock mode (`?mock=1&slow=1`, desktop and phone width) as several kinds of user to find more. Fixed
items are in `docs/ROADMAP.md` M12 and D54; the ones that need the owner's call or server work are in `docs/BACKLOG.md`.

## Personas and what they hit
- **Movie collector, untagged audio** (Movies, letter picker, Check audio): the check sent them to the top with the
  letter reset and the library folded; a finished check reloaded the folder from page 1. Fixed (D54 (1), (5)).
- **Looks up one episode by name on a big library** (search, open result, Back): no sign the search was running;
  Back from the result went to the top level, so the slow search had to be typed again. Fixed (D54 (2), (3)).
- **Impatient clicker** (opens a library, types a search before it loads; Esc during a search): the folder answer
  replaced the search results, and Esc mid-search did nothing. Fixed (D54 (4)).
- **Bazarr user** (Find subtitles, Get): a 1-3 minute search showed one unchanging line; a Get moved them away from
  the series they were working through. Fixed (D54 (1), (2)).
- **Admin sharing the server** (Cancel): "Cancel mine" cancelled everyone's items when the admin had their own queued,
  with no confirmation. Fixed (D54 (6)).
- **Season-by-season fixer** (Start on season 1, then season 2): Start sent them to the top every time. The owner
  chose to keep the place on Start too (D54 (1)).
- **Changed their mind about one film** (owner, 2026-12-17): Cancel took every item they had queued. Each row now has
  its own ✕ (D55).
- **Phone user**: the footer plus a note take a large share of the screen; the note now goes after 12 s. See backlog.
