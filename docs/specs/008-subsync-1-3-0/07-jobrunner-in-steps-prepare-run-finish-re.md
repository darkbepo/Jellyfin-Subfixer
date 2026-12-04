# 07: JobRunner in steps (prepare, run, finish, restore)

Status: done
Blocked by: None
Milestone: M7
Goals: G1, G2

`JobRunner` in steps (prepare, run, finish, restore); `JobProcessor.RunQueueAsync`: back up before sending, send the next item at `listening` (at most two in SubSync), close stdin when empty, restart on changed settings.
