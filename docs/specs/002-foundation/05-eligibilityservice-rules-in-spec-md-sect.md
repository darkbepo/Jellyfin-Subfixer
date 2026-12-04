# 05: EligibilityService (rules in SPEC.md section 4) and SelectionValidator (hard…

Status: done
Blocked by: None
Milestone: M1
Goals: G1, G4

`EligibilityService` (rules in `SPEC.md` section 4) and `SelectionValidator` (hard rules 1, 2, 4). Series resolution lives in `ILibraryFacade.GetNode` (every node carries its `SeriesId`), so there is no separate `SeriesResolver`.
