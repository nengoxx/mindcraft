# Pre-test audit ledger — ID prefix PT

The whole project as a new backend model would meet it. The task layer's own ledger is `i1_audit.md` (I1-3 and I1-7
stay open there).

## Status
| ID | Title | Sev | Status |
|---|---|---|---|
| PT-1 | Goods made for the owner are dropped later in the same task, and the report still says she has them | H | fixed |
| PT-2 | The documented model swap is lost at the next full start and hands over the old model's memory | H | fixed |
| PT-3 | The step 3 table cannot be the other side of a comparison | H | open |
| PT-4 | Conversation text is repeated and reordered in most prompts; `***` is added to every message | M | fixed |
| PT-5 | A "5", "o1", "o3" or "local" in the model's name changes behaviour | M | fixed |
| PT-6 | `!taskResume` walks back to where a gather found nothing | M | fixed |
| PT-7 | A cut reply or any 4xx is spoken as "My brain disconnected, try again." | M | fixed |
| PT-8 | Slips in a reply's command format loop without end, or reach the owner as chat | M | fixed |
| PT-9 | A command named in a sentence wins over the real call after it | M | fixed |
| PT-10 | Saved places are lost at every restart, matched exactly, and never shown to the model | M | fixed |
| PT-11 | The "none reachable" report does not name the search that would solve it | M | fixed |
| PT-12 | One failed login within 10 s leaves her offline; `restart` and `set` cannot bring her back | M | fixed |
| PT-13 | A test run cannot be reconstructed: served model, params, reply and event times are not recorded | M | fixed |
| PT-14 | The trial start state cannot be staged, because she is not op | M | open |
| PT-15 | Decisions carry the current model's reasoning settings and no sampling values | M | open |
| PT-16 | The prompt's two examples rarely fit the request | M | open |
| PT-17 | The memory cut drops the newest events | M | open |
| PT-18 | A walk asked for during a task is undone as soon as she arrives | M | fixed |
| PT-19 | Task lines hide a wrong count, and nothing says `count` is the total held | M | fixed |
| PT-20 | `!searchWiki` puts a whole page into history | M | fixed |
| PT-21 | The last item of a gather retries one unreachable block, then blocks | M | fixed |
| PT-22 | A superseded decision keeps the backend busy | M | open |
| PT-23 | `!smeltItem` ends the process after a success | M | open |
| PT-24 | Decision latency mixes prompt reading, cache hits and the model's speed | M | open |
| PT-25 | A proxy update keeps no copy to go back to | M | open |
| PT-26 | The session layer and the choice of profile and memory have no tests | M | open |
| PT-27 | Small findings (list below) | L | open |

## Runs
### 2026-12-22 — whole project before a new model is tested, standard
Scope: the model and conversation path, the task layer and world, operations, measurement and docs. Out: the template
builder, S3 and later, the Windows helpers, the web UI. Commissioned by the owner: "make sure that we have a solid
product, and try to audit for bugs and issues that might bite us before starting any kind of test."
Baseline: develop `fe0684f`, clean; gate 682/682, operator checks pass. The bot had been offline since 2026-11-14 21:57;
the game server and the model backend did not answer, so nothing was checked live.
Lanes: the main seat (provider probe, request log), three Opus lanes by area, then one Opus adversary on all of it. The
main seat checked the H and M findings in the code, the logs or by its own run, except PT-18, PT-21, PT-24, PT-25 and
PT-26, which rest on the lanes' own work. Reports, probes and briefs: the ignored `runtime/diagnostics/i1-build/pretest/`.
Coverage: read and not-read lists are in each lane report. Not read in full by any lane: `work/sleep.js` (sleeping is
off), `work/record.js`, `conversation.js`, parts of `skills.js` and `mcdata.js`, the web UI.
Stopped because: scope done. Findings are not exhaustive.
- non-risk: the installed dependencies are exactly the lockfile plus `patches/` (549 packages compared file by file).
- non-risk: a backend that is down or answers 5xx is waited out, with no stand-in text (`prompter.js:promptConvoTurn`).
- non-risk: combat held up in the logs (about 620 fights, median 2 s, no error).
- dismissed: "goods lose protection when the next task starts" as a defect — the owner's ruling (DECISIONS 2026-11-13,
  "30 minutes or until the next task"). Whether to change it is a question for him.
- dismissed: the example shown as the cause of trials T1r1 and T1r6 — the same example stood in runs that did search.
- dismissed: a UI stop then start as a cleaner model swap — it loads the saved memory (`agent_process.js:77,81`); PLAN §7
  calls it a fresh start, which is true for the task only.
- question: whether PT-4 ever changed a decision: a replay of logged prompts, with and without the copies, settles it.
- question: whether the current model can still be served as it was; a comparison needs it.

### 2026-12-22 — the fix slice (post-flight review)
Spec reviewed by Sol before the build; the diff by Sol and an Opus adversary, two fix waves, both end at SHIP. Gate 772/772, operator
checks pass; nothing was run live. Records: the ignored `runtime/diagnostics/i1-build/pretest-fix/`.
- PT-15, 16, 17: prepared in the private profile (twelve fitting examples, all shown; summaries newest first, under 800
  characters); the test backend accepts the present params. Open until a trial with the model.
- PT-27: A-13, A-17 and C-9 are fixed, B-6 for `!goToPlayer` and giving. Not for `!followPlayer`: with the same guard the
  resumable follow would restart without end, where today the error ends it.
- residual (L): a give's pickup after its 30 s window, or lost in a crash, keeps too many of that item for at most an hour.
- residual (L): a second small task for the same item starts the hour again for the larger count.
- residual (L): some malformed replies still reach the owner as chat (a fenced call followed by a sentence, bare JSON); a
  slip during a goal shows him nothing.
- residual (L): a child that ignores SIGINT is never killed by a forced restart; the operator's stop is the way out. After
  eleven quick exits in a row (about nine minutes) she stays offline.
- residual (L): "my house" and "your house" are one saved place; `!savedPlaces` lists the newest 20.
- residual (L): `work.pause()` failing on a full disk loses the walk's reply.

## Findings

### PT-1 — Goods made for the owner are dropped later in the same task, and the report still says she has them
Severity: H
Location: `src/agent/work/index.js` `neededItems()`; read by `work/runner.js` (the junk drop) and `work/inventory.js`
Trigger → consequence: a step obtains an item that is not her best of its kind, or more than a stack, and a later step of
the same task runs short of slots → the item is thrown away, and the task ends "have 1 stone_pickaxe". The same when the
task is blocked, paused or cancelled at a later step. Silent.
Evidence: reproduced (lane B and the adversary: step 1 done, "junk drop 1: 1 stone_pickaxe", count 0, the report says 1);
staged. The drop at the next task was seen in game four times.
Fix direction: the obtain targets of a live record's done steps stay needed. Test: that sequence keeps the pickaxe. What
happens after the task is the owner's rule.

### PT-2 — The documented model swap is lost at the next full start and hands over the old model's memory
Severity: H
Location: `docs/HANDOFF.md` "To compare models"; `docs/PLAN.md` §7; `src/mindcraft/mindserver.js` `set-agent-settings`
Trigger → consequence: the model is changed with `live.mjs set` → a later full start (a power cut, an operator crash)
loads the disk profile and the old model, silently; and the new model starts on the old one's summary and turns.
Evidence: read; a full start in the middle of a trial set was seen in game (2026-11-14).
Fix direction: one written procedure: edit the disk profile, full Stop, move `memory.json` away, Start, then check
`last_profile.json`. Correct PLAN §7's "fresh start".

### PT-3 — The step 3 table cannot be the other side of a comparison
Severity: H
Location: `docs/ISSUES.md` "Step 3 trials"; the step 3 trial report; `src/agent/work/steps/obtain.js` (held totals)
Trigger → consequence: the set is rerun on a new model and compared with the table → her bag (30 oak logs, a chest, a
furnace), the emptied boxes and the lost saved places make some requests end "done" with nothing done; the baseline
mixes two memory states; several failures were decided by code, not by the model.
Evidence: reproduced (30 held, "obtain oak_log count=20" → done, nothing collected); seen in game (T2r3).
Fix direction: run both models from one written start state, the same day; count outcomes the model decides apart from
those the code decides.

### PT-4 — Conversation text is repeated and reordered in most prompts; `***` is added to every message
Severity: M
Location: `src/models/gpt.js` `sendRequest` (two `strictFormat` passes over the same objects), `src/utils/text.js`
Trigger → consequence: two messages in a row with the same role → the first pass merges them in place, the second sends
the merged text and the originals. 303 of 321 logged decisions; about 5 % of all prompt text, up to 18.8 k characters
after outage retries (one more copy each, with the old conversation). An older line can stand after the newest: in T5r3
the owner's earlier "no" came after his new request. The effect on decisions is unproven.
Evidence: reproduced (the real provider against a fake endpoint); seen in the request log. Also upstream.
Fix direction: copy the turns, format once, add no marker; take the history again on a retry. Retire the carry when
upstream #842 or its like lands. Test: two user messages in a row are sent once, in order, also on the third retry.

### PT-5 — A "5", "o1", "o3" or "local" in the model's name changes behaviour
Severity: M
Location: `src/models/gpt.js` `sendRequest` (the `stop` deletion); `src/models/_model_map.js` `selectAPI`
Trigger → consequence: a "5" anywhere in the name → no `stop` is sent and the reply is not cut, so the `***` taught by
PT-4 reaches chat and history; "local" in the name → the provider becomes ollama and the name is rewritten, although the
profile names the api: no request log, no outage handling. Silent.
Evidence: reproduced for both.
Fix direction: goes with PT-4 for the first; an explicit `api` wins for the second. Test: both names.

### PT-6 — `!taskResume` walks back to where a gather found nothing
Severity: M
Location: `src/agent/work/runner.js` (the return to `work_pos`); `src/agent/work/index.js` `resumeTask`
Trigger → consequence: a gather blocks "none reachable", she searches and walks to a tree, then resumes → she walks back
to the old spot and blocks again. It cost most of T1r3's 10 calls. Whether a run passes depends on whether the model
picks resume or revise.
Evidence: reproduced; seen in game (task tmwgkup6h, twice).
Fix direction: forget the work position after a "none reachable" block only; after fights, pauses and a full bag the walk
back is wanted. Test: block, move to a tree 70 blocks away, resume → collects there.

### PT-7 — A cut reply or any 4xx is spoken as "My brain disconnected, try again."
Severity: M
Location: `src/models/gpt.js` `sendRequest` (the catch); `src/models/openai_tools.js` `unreachableCause`
Trigger → consequence: a model that thinks past `max_tokens`, refuses a parameter or overflows its context → the stand-in
text is her answer to the owner, with no cause. llama.cpp's overflow error does not match the shorter-context retry.
Evidence: reproduced (fake endpoint: `length`, and a 400 of type `exceed_context_size_error`).
Fix direction: report these apart from an outage, with the cause in the log and one plain line to him.

### PT-8 — Slips in a reply's command format loop without end, or reach the owner as chat
Severity: M
Location: `src/agent/commands/index.js` `matchCommand`, `parseCommandMessage`; `src/agent/agent.js` `handleMessage`;
`src/models/prompter.js` `promptConvoTurn`
Trigger → consequence: single quotes or named arguments → "was given 0 args", history keeps only the command's name, and
the loop has no limit; a fenced or backticked command → whispered to the owner, nothing runs, the model is not told; a
native tool call → three identical requests, then silence. The docs text forbids these forms and the current model rarely
uses them, so a new model would look incapable for a formatting reason.
Evidence: reproduced (staged; one tool call in 297 logged decisions).
Fix direction: one line back to the model with the expected form, and an end after a few identical failures. Quoted
commands stay mentions (a test fixes that).

### PT-9 — A command named in a sentence wins over the real call after it
Severity: M
Location: `src/agent/commands/index.js` `matchCommand`
Trigger → consequence: `I'll use !taskStart to get the logs.` and then the full call → "given 0 args"; the real call is
lost and does not appear in history.
Evidence: reproduced (the adversary and the main seat, the real parser).
Fix direction: skip a bare mention of a command that needs arguments when a complete call follows. Test: that reply
starts the task; a bare `!stop` still works.

### PT-10 — Saved places are lost at every restart, matched exactly, and never shown to the model
Severity: M
Location: `src/agent/memory_bank.js`; `src/agent/agent.js` (created at each start); `src/agent/commands/actions.js`
Trigger → consequence: any restart (a server drop, a deploy) empties them; "the pit" does not find "pit"; the failure
line lists no names; the arrival line gives coordinates and no name, and she then denied the place existed (T3r3).
Evidence: reproduced; seen in game.
Fix direction: persist them with their dimension (REQ-FIND-17, pulled forward), match without case or article, list the
names on a miss, name the place on arrival.

### PT-11 — The "none reachable" report does not name the search that would solve it
Severity: M
Location: `src/agent/work/report.js` `blockedReport`
Trigger → consequence: a gather finds nothing within 64 blocks → the report says to tell the owner, then revise, resume or
cancel; `!searchForBlock` with a wider range, which found an oak in T1r3, is not named → she asks him instead (T1r1, T1r6).
Evidence: read; seen in game. The cause of her choice is inferred.
Fix direction: name the wider search and then the resume, for this reason only. Needs PT-6.

### PT-12 — One failed login within 10 s leaves her offline; `restart` and `set` cannot bring her back
Severity: M
Location: `src/process/agent_process.js` (the 10 s rule); `src/mindcraft/mindserver.js` (two unchecked `socket.emit`);
`operator/live.mjs` (no start action)
Trigger → consequence: the server drops her and the next login fails → she is not started again (seven times in the logs;
it ended the last session). A requested restart within 10 s of a start does the same. Then `restart` or `set` prints
success and does nothing, or stops MindServer and the operator.
Evidence: reproduced (lane C and the adversary, the real MindServer); seen in game.
Fix direction: a bounded, growing retry; a `start` action in `live.mjs`. Test: a short-lived exit is retried, with an end.

### PT-13 — A test run cannot be reconstructed: served model, params, reply and event times are not recorded
Severity: M
Location: `src/models/openai_tools.js` `requestRecord`; `operator/linux.mjs` (the bot log)
Trigger → consequence: two models' runs are compared afterwards → the request log does not say which model answered (the
backend ignores the requested name), with what settings, or what it replied; the bot log has no times.
Evidence: read; lane C recomputed the decisions but not the times to done.
Fix direction: add the requested and served model, the params and the reply to each line; a time on each bot log line.

### PT-14 — The trial start state cannot be staged, because she is not op
Severity: M
Location: `docs/ISSUES.md` "Step 3 trials", last row; `docs/HANDOFF.md`
Trigger → consequence: PT-3 needs the same bag, place, time and blocks before each run → `/give`, `/tp`, `/time` and
`/setblock` do nothing for her.
Evidence: read; seen in game (step 3).
Fix direction: the owner ops her for staging or runs the commands himself; otherwise a smaller set.

### PT-15 — Decisions carry the current model's reasoning settings and no sampling values
Severity: M
Location: the private profile's `model.params`; `work.request_params` (the summary's switch)
Trigger → consequence: a new model under the same profile → `reasoning_effort` and `reasoning_budget_tokens` may be
refused (every decision fails, PT-7) or ignored (long thinking); temperature and top_p are the backend's defaults.
Evidence: read; theoretical until the backend is up.
Fix direction: at the swap, set the model card's values and send one decision-sized and one summary request first.

### PT-16 — The prompt's two examples rarely fit the request
Severity: M
Location: `src/utils/examples.js`, `src/utils/text.js` `wordOverlapScore`; the private profile's `conversation_examples`
Trigger → consequence: the score counts every word of the whole history → the longest examples win: "20 birch logs" in 164
and "build a house" with another bot in 139 of 321 decisions. Six examples teach calls the parser refuses or the
deployment blocks. T1r4's refused first plan matches its example.
Evidence: reproduced; recounted by the main seat.
Fix direction: configuration only: about ten fitting examples, all shown (all 35 are only 6 k characters).

### PT-17 — The memory cut drops the newest events
Severity: M
Location: `src/agent/history.js` `summarizeMemories`; the private profile's `saving_memory`
Trigger → consequence: a summary over 1,000 characters is cut at its end, where the latest events are. A wordier model
loses more.
Evidence: reproduced; about 75 of 203 logged summaries are at the cap.
Fix direction: a higher `memory_max_chars`, or a target below the cap; cut at a sentence. The cap is the owner's setting.

### PT-18 — A walk asked for during a task is undone as soon as she arrives
Severity: M
Location: `src/agent/agent.js` (`idle`), `src/agent/action_manager.js` `_executeResume`, `src/agent/work/runner.js`
Trigger → consequence: "come here" or "go back to the pit" during a gather → she arrives, says so, and about a second
later walks back to work.
Evidence: reproduced (staged). SPEC §7.2 has the task resume after such an action.
Expected: ? — the owner's choice: stay until told, or say that she goes back to work.

### PT-19 — Task lines hide a wrong count, and nothing says `count` is the total held
Severity: M
Location: `src/agent/work/index.js` (`Task started`), `src/agent/work/report.js` `doneLine`, `src/agent/work/commands.js`
`DSL_HELP`
Trigger → consequence: "10 oak logs" with `count=12` → both lines say 10; "10 more" while holding 9 → one is gathered.
Evidence: read; seen in game (T1r3).
Fix direction: the lines show what the steps do; one clause in the help text.

### PT-20 — `!searchWiki` puts a whole page into history
Severity: M
Location: `src/agent/commands/queries.js` `!searchWiki`; `src/agent/agent.js` `handleMessage`
Trigger → consequence: one call → 20 k to 108 k characters re-sent with every decision; past the context, decisions and the
summary that would remove it both fail.
Evidence: read, page sizes fetched by lane A; theoretical (never called in the logs).
Fix direction: block the command now (configuration); later one cap for every command result.

### PT-21 — The last item of a gather retries one unreachable block, then blocks
Severity: M
Location: `src/agent/library/skills.js` `collectBlock` (`tried`), `src/agent/work/steps/obtain.js`
Trigger → consequence: one item left and the nearest block cannot be reached → the same block three times, then "failed 3
times" at, say, 19 of 20.
Evidence: reproduced by lane B (staged).
Fix direction: remember the failed cells in the step until a gain.

### PT-22 — A superseded decision keeps the backend busy
Severity: M
Location: `src/models/prompter.js` `promptConvoTurn` (no abort signal)
Trigger → consequence: a newer message or `!stop` during a decision → its reply is dropped but it runs to its end, and the
new one waits: 14 of 297 decisions, median 40 s. None in the step 3 window.
Evidence: recounted by the main seat; seen in game.
Fix direction: abort it, as summaries are.

### PT-23 — `!smeltItem` ends the process after a success
Severity: M
Location: `src/agent/commands/actions.js` `!smeltItem`
Trigger → consequence: "smelt 8 iron and make a bucket" → the process restarts half a second after the smelt; the rest of
the request and the answer are lost.
Evidence: read; theoretical (never run in the logs).
Fix direction: a live check whether 26.1 still needs the restart.

### PT-24 — Decision latency mixes prompt reading, cache hits and the model's speed
Severity: M
Location: PLAN §2.3; the step 3 totals
Trigger → consequence: medians are compared → about 74 % of an uncached decision is prompt reading (a fit), and cached
ones take 5.3 s against 14.6 s; the same model read prompts 2.3 times faster on one day than on another.
Evidence: reproduced from the request log.
Fix direction: report cached and uncached apart, with output tokens; both models on the same day.

### PT-25 — A proxy update keeps no copy to go back to
Severity: M
Location: `operator/update.mjs`
Trigger → consequence: a game server past 26.3 needs ViaProxy 3.5.x and a new `targetVersion` → `update` overwrites the
working 3.4.14, and only the latest can be fetched.
Evidence: read; theoretical.
Fix direction: copy `runtime/proxy/` first; later keep the previous jar and its configuration, with a rollback action.

### PT-26 — The session layer and the choice of profile and memory have no tests
Severity: M
Location: `tests/`, `operator/test/`
Trigger → consequence: a regression passes the gate: ten single edits did, among them a base profile that overrides the
private one, memory not loaded at a restart, and the owner check removed.
Evidence: reproduced by lane C.
Fix direction: tests come with the fixes of PT-2, PT-10 and PT-12.

### PT-27 — Small findings
Severity: L
One line each; details under the lane label in the lane reports.
- C-6: the server kicks her after 30 minutes idle (30 times); harmless once PT-10 and PT-12 are fixed.
- C-9: the disconnect reason reads "[object Object]" or is misnamed. C-13: a 3 s minimum between decisions.
- C-11: two tests fail under CPU load. C-14: three operator checks need an existing `runtime/`. C-15: the minecraft-data
  patch changes nothing any more.
- B-6: an unknown player name throws a raw error. B-7: a follow does not survive a restart. B-8: self-defence stays paused
  after a give step until the run ends. B-9: gates she opens on a walk stay open.
- A-10: thinking inside the reply text is handled in only some paths (M if the new model does it). A-13: a refused step
  offers `build`. A-14: "yes, go ahead" is not taken as a yes. A-15: a question asked during a goal ends the goal. A-17: an
  error in a system-started turn ends the process. A-18: the model is offered `!clearChat` and `!restart`.
- ADV-5: the system prompt is sent as a user message. Leave it until after a comparison.
