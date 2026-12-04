# 02: Stop-after-3-consecutive-crashes rule, timeouts, log hygiene. Each finished…

Status: done
Blocked by: None
Milestone: M4
Goals: G1

Stop-after-3-consecutive-crashes rule, timeouts, log hygiene. Each finished item logs one line (status, name, item id, seconds; warning level for failed and check), and every queue stop logs its reason. SubSync's output is logged only when it fails. The Bazarr key travels in a header and is never logged.
