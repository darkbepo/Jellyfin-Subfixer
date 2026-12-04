# Goals

| ID | Goal | Metric | Target |
|----|------|--------|--------|
| G1 | Re-time English and Danish subtitles from inside Jellyfin | Episodes and movies picked and synced from the Subtitle Fixer page, served right after | _TBD_ |
| G2 | Never lose a subtitle | Subtitles lost or damaged after a failure, cancel or crash | 0 (fault-injection tests pass) |
| G3 | No repeated work | Unchanged, already-synced videos processed again | 0, unless Sync again is chosen |
| G4 | Works on a big library | Pages a ~40,000-episode library without loading it whole | _TBD_ (timings in docs/ARCHITECTURE.md) |
