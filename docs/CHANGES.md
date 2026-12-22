# Changes from upstream

Baseline: `e1c1fc3ffa481506c2445fc639e16dba504b5920`. This is a substantial
local behavior patch set, especially the template builder; it is not only settings.
Deployment-specific profiles, endpoints, diagnostics and previous operator notes
are deliberately absent from tracked source.

| Group / source | Retained behavior and reason |
|---|---|
| `agent/action_manager.js`, `agent.js`, commands/actions | Settled serial action cancellation, definitive task stop, pending-response epoch invalidation and factual stop history. Stop must not revive a late command. A true uncancellable action still hits the existing 10-second watchdog. |
| `agent/history.js` | One in-flight summary; pending evidence remains visible until valid publication, ordered prefix removal/archive, invalid/error outputs retained, clear/load invalidates late results. Native 15/5/500 limits remain. This fixes ordering, not semantic truth. |
| `agent.js` restart branch | Suppress only the exact generic restart inference when loaded state is stopped. Active-goal resumption remains native. |
| `models/prompter.js`, `models/gpt.js` | Embedding-disabled setup, coding AbortController propagation/cleanup and signal preservation through adapter retries. Neutral current stopped-state context; active/paused goal text unchanged. Pending HTTP cancellation is tested; synchronous JS is not preemptible. I1 S0-lite: the request kind passed to `sendRequest` (entry below). |
| `agent/coder.js` | Generated-only lint permits synchronous code and rejects direct/literal `bot.chat`, directing output through `log`. Existing broader lint remains; this is not a general chat barrier or sandbox. |
| `commands/queries.js`, `npc/build_goal.js`, `npc/controller.js` | Typed structure info/build commands using native templates with bounded site/material checks, paired blocks, interruption/resume and final world verification. Substantial custom actuator behavior; no additional tiny-hut template. |
| `library/skills.js`, `world.js`, `skill_library.js` | Net inventory collection feedback, formatted multiargument code output, corrected top-air predicate and intended text docs fallback without embeddings. No new ranking algorithm. |
| `utils/mcdata.js` | Protocol initialization from loaded settings, logged negotiated protocol and removal of a conflicting movement wrapper. |
| `package.json`, lockfile, seven patch files | Locked official Mineflayer source and native dependency graph, material/enchantment and inherited dependency patches. See below. |
| Runtime migration | Optional `MINDCRAFT_RUNTIME_DIR` helper moves bot outputs, and since I1 S0-lite the shared `diagnostics/requests.jsonl` (`runtimePath`; unset, the operator's default `runtime/`). History/coder/prompter/vision and the `openai_tools` provider use it; source templates remain at root. No-env storage behavior and root `settings.js` stay upstream. Native `SETTINGS_JSON`/`PROFILES` supply ignored local config. |
| `operator/` | Shared config/control/explicit verified ViaProxy update; adapted existing Windows foreground helpers and Linux foreground ownership/cleanup. No boot service or silent updates. |

`process/agent_process.js` is carried since the pre-test fixes (the retry and the
one restart intent, last entry below); `self_prompter.js` is carried since
I1 S2b (the outage pause, below) and `modes.js` since I1 S2c (the tidy carry,
below; grown in I1 S2d by the `sleeping` mode and in the combat slice by the
`self_defense` branch).
Native retry: exit code >1 ends parent; otherwise a nonzero/non-SIGINT exit after
at least 10 seconds reloads memory and retries; an earlier one is tried again with a
growing delay (that entry). Full manual
Start defaults to memory disabled. This is distinct from an autostart service.

The lockfile pins official Mineflayer archive
`5a252e6d258882b042e60e21c37d552cdf3b3380` (package 4.39.0), minecraft-data
3.119.0, protocol 1.68.0, canvas 3.2.3 and gl 8.1.6. Seven patch files cover
Minecraft data, Mineflayer, pathfinder, PVP, prismarine-item, viewer and protodef.
The Mineflayer patch retains its material fix and exact upstream open PRs
[4195](https://github.com/PrismarineJS/mineflayer/pull/4195) at
`979b6fc36782fe5e2a6c9d11abac6170b416bdfa` and
[4196](https://github.com/PrismarineJS/mineflayer/pull/4196) at
`b18ba87cb5e4858ccd325af6a09749d275fd4906` for crafting-grid reconciliation.
They were not assumed merged. Runtime snapshots and patch-package application
were checked. Older water/rotation/500ms-placement patches were retired against
verified upstream behavior; the native 5-second placement wait remains.

Reapply with the committed lockfile and `npm ci` including postinstall; inspect
all seven patch results. Retire each carry only after equivalent behavior exists
in a selected upstream target and its focused regression/native smoke passes.
For storage, retire the helper only when upstream offers an equivalent configurable
output root. For operators, retain the smallest native process/config interfaces;
do not grow a second task controller. A source rollback does not undo world edits
or private history; preserve the stopped state and stop both hosts before cutover.

Generic examples demonstrate medium reasoning / 2048 thinking / 8192 output.
Those are request fields for a compatible endpoint, not upstream defaults or a
claim of better game performance. Actual private configuration is not published.
All-doc coding context can be selected with native `relevant_docs_count:-1`;
root defaults remain 5. The reviewed query-extraction candidate was not selected
or carried. Configuration changes require a full Stop/Start to refresh cached
MindServer settings unless the runtime setting is explicitly updated too.

C09/C12 changes deployed as `4fd27e5`: `library/skills.js` records
craft input/output inventory immediately before and after the native craft call,
including failures, instead of reporting final possession as crafting success.
`commands/index.js` skips quoted/code mentions while retaining bare inline
commands; `agent.js` uses the matching command's offset for display/translation.
An authorized agent-only restart loaded these changes; main app, proxy and
model/profile settings were retained. A guided live craft report and quoted
owner/model command mention passed. These are narrow checks, not a general
autonomous construction or reliability qualification.

Focused offline regression check, using Node 22 with installed dependencies:

```sh
node --experimental-test-module-mocks --test tests/action-reporting.test.mjs
```

The suite substitutes game data and a fixture bot, runs the actual command,
message-handler, crafting and action-manager methods, and makes no game/model
connection. It covers quote/code mentions, deliberate commands, pre-existing
stock, limited batches, no observed change and partial changes on failure.
Model truthfulness and server inventory durability still need separate evidence.

Subsequent autonomous house testing exposed two additional seams:

- `npc/build_goal.js`: qualify complete sites through Mineflayer's
  `useExtraInfo` filter before applying the result count. Nearby air cells can no
  longer consume the candidate budget before supported sites are considered.
  The existing footprint validator still decides validity; no terrain is changed.
- `commands/actions.js`: preserve generated-action partial output on interruption
  and timeout, matching native actions' interrupted-history behavior. Qwen still
  decides how to recover; successful code/result reports remain unchanged.

Run both focused suites with
`node --experimental-test-module-mocks --test tests/*.test.mjs`.
The first uncoached house trial remains incomplete; see C13/C14 and the qualification
limits in ISSUES. No model, profile, timeout, planner or backend change accompanied
these fixes.

`library/world.js` also resolves biome IDs through Mineflayer's negotiated server
registry, rather than static minecraft-data. Loaded registry IDs can be remapped
or custom; the old lookup supplied misleading environment labels to the model
and status UI. Tests exercise the installed registry decoder and missing data.

C16: the site validator now checks declared template cells rather than the entire
padded bounding box. The controller's square rotation padding and empty-string
cells are untouched by construction and must not reject sites or require support
for wholly unused columns. Required air cells, occupied-column support and resume
checks remain enforced. Rejections carry the first issue's coordinates, observed
block (null means unloaded) and required condition through the native build result.
This is observation, not clearance permission or an automatic terrain planner.
Regressions cover all rotations, unused cells, explicit air, missing support,
unloaded blocks, preservation of unrelated obstructions and builder propagation.

The third uncoached house trial, with corrected biome observations, stopped after
6m34s without construction. Three guessed sites were rejected and Qwen continued
travelling among remembered grass locations. This motivated C16; the padding bug
was reproduced offline, but is not established as the cause of those live
rejections. All 38 focused tests and the operator runtime-method check pass.

C17: `coder.js` now preserves the rejected assistant code before lint diagnostics
in its transient retry conversation, matching the existing runtime-error path.
Previously only diagnostic excerpts survived, so the model had no full candidate
to repair. Actual generator/ESLint regression reproduces that missing context
across successive failures and confirms only the valid candidate executes.
During trial4, a site-preparation request drifted into manual house construction
through two lint failures. Missing repair context is confirmed; its causal share
in that model drift and the behavioral benefit of this fix remain unqualified.

The C16 rejection wording is also shortened: its first live obstruction report
was 515 characters and the unchanged 500-character action-output limit split the
JSON. An actual command/ActionManager regression now confirms that this observed
case arrives intact. This is not a general guarantee for arbitrary long outputs.
All 40 focused regressions and the runtime-method check pass.

I1 S0-lite (REQ-OBS-1): `models/prompter.js` passes the request kind in the
existing `options` argument of `sendRequest`: `decision` from `promptConvo`,
`summary` from `promptMemSaving`, `coding` from `promptCoding` (beside its abort
signal) and `bot_responder` from `promptShouldRespondToBot`. The deprecated
`promptGoalSetting` and the vision path pass none. Why: the new `openai_tools`
provider logs one line per provider call to `$MINDCRAFT_RUNTIME_DIR/diagnostics/requests.jsonl`
and needs the kind to count model calls by kind. A line is one model call as the
bot sees it: the OpenAI SDK's own retries and back-off happen inside that call and
its line; GPT's shorter-context retry is a new call and a new line. Providers with
their own `sendRequest` that takes no options ignore the fourth argument; `gpt.js`,
and `azure.js` which inherits its `sendRequest`, forward it to the OpenAI client,
which ignores the unknown `kind` key (openai 4.104.0). The provider itself is a new file, and the
log root comes from a `runtimePath` addition to the fork's `utils/runtime_paths.js`
(unset, the operator's default `runtime/`). Reapply check: `tests/work-s0.test.mjs`
"the request kind reaches the provider from all four prompter paths". Retire when
upstream passes a request purpose to its providers.

I1 S2 (the task layer, `src/agent/work/`). The carries into upstream files, each
with its reapply check (a test in `tests/`) and retirement trigger:

- `agent/agent.js`: `startEvents(init_message)` builds `this.work` after
  `npc.init()`, and `start` passes the process's `init_message` through. Why: the
  task layer tells a crash restart (`'Agent process restarted.'`) from a fresh
  start (REQ-REC-7). Reapply check: `work-record.test.mjs` "agent.js startEvents
  builds the task layer with the process's init_message". Retire when upstream
  has a persistent task layer of its own.
- `models/prompter.js`: `$SELF_PROMPT` shows the task view whenever a task record
  exists (REQ-REC-10), else upstream's text; `requestOptions` adds the current
  task's id beside the request kind of S0-lite (REQ-OBS-1), and the
  `openai_tools` provider logs it as `task_id`. Reapply checks:
  `work-record.test.mjs` "$SELF_PROMPT shows the task view while a record exists,
  else the upstream text"; `work-s0.test.mjs` "every prompter path logs the
  active task id, and null when there is none (S2)". Retire with the task layer.
- `agent/commands/index.js`: the five task commands join the command list, so
  they parse, appear in `$COMMAND_DOCS` and obey `blocked_actions` like any other
  (REQ-TRN-13). Reapply check: `work-dsl.test.mjs` "the task commands appear in
  $COMMAND_DOCS with the grammar summary". Retire with the task layer.
- `agent/history.js`: the summary cap is the `memory_max_chars` setting, default
  1,000, instead of the literal 500 (REQ-REC-11). Reapply check:
  `work-record.test.mjs` "summary cap honours memory_max_chars (default 1000)".
  Retire when upstream makes the cap configurable.
- `agent/library/skills.js`: `pickupNearbyItems` skips item entities of a name
  the task layer dropped at a drop point, within 3 blocks of it and in its
  dimension, for 5 minutes (REQ-OBT-11); the `item_collecting` mode calls the
  same function. Without it the bot picks its drops straight back up. Changed in
  I1 S2e (one import line and its comment): the predicate `isGuardedJunk` moved
  from `work/resolve.js` to `work/inventory.js` and is keyed per drop point on the
  names dropped there (no global junk types); the call is unchanged. Reapply
  check: `work-resolve.test.mjs` "pickupNearbyItems skips junk near a drop point,
  still picks up other items there, and junk again after 5 minutes" (and
  `work-inventory.test.mjs` "the guard: …"). Retire when upstream's pickup can
  exclude items.
- `agent/library/skills.js`, `placeBlock` (S2 fix wave 1) and `breakBlockAt`
  (I1 cube-clearing trial, 2026-11-08): `placeBlock`'s break-in-the-way branch
  and `breakBlockAt` itself (which `placeBlock`'s `air` branch calls) ask the
  work module's protection predicate (`isProtectedForBot`, work/protect.js)
  before digging a non-air block and refuse with the reason; air, cave air,
  water and lava are skipped as before. Without it `!placeHere` on a chest, code
  placing `air`, or generated `!newAction` code clearing an area dug an owner's
  block through `breakBlockAt`, which no `safeToBreak` guards. Reapply check:
  `work-protect.test.mjs` "placeBlock never breaks a protected block in its way,
  nor removes one as air (F1)". Retire with the task layer, or when upstream's
  `breakBlockAt` consults the pathfinder's `safeToBreak`.
- `agent/library/skills.js`, `tillAndSow` (S2 fix wave 2): before it breaks the
  block above the soil (:1654) it asks the same predicate and refuses a protected
  block. Without it tilling under a slab or carpet broke it through
  `breakBlockAt`. Reapply check: `work-protect.test.mjs` "tillAndSow never breaks
  a protected block above the soil (G11)". Retire with the `placeBlock` carry.
- `agent/library/skills.js`, `collectBlock` (S2 live trial): after `equipForBlock`,
  a silk-touch tool is swapped for a plain one of the same kind (else the bare hand,
  else a refusal with the reason) when the block is not the type asked for and its
  normal drops differ from itself (stone for cobblestone, grass for dirt). Without it
  "16 cobblestone" dug about 195 stone with the owner's silk-touch pickaxe and got
  none. Reapply check: `work-runner.test.mjs` "obtain cobblestone with a silk-touch
  pickaxe and a plain one uses the plain one" and the two silk-touch tests after it.
  Retire when upstream's tool choice accounts for silk touch.
- `utils/mcdata.js`: `isHostile` also excludes `allay` and `copper_golem`, beside
  the iron and snow golems (owner ruling 2026-11-08: golems and allays are not
  hostile, and the base keeps several iron golems). Probe P11 found both classed
  hostile (registry type `mob`), which would make `self_defense` attack them and
  the resume check wait for them. `hoglin`, which the function misses, is
  Nether-only and left as is. Reapply check: `work-runner.test.mjs` "allays and
  golems are not hostile; zombies and creepers are (owner ruling, P11)". Retire
  when upstream excludes them.

No hook into upstream code beyond these: the `!goal`/`!newAction` guard wraps the
two commands' `perform` at work init, the `safeToBreak` patch is installed on
`Movements.prototype` by `work/protect.js`, and placements come from Mineflayer's
`blockPlaced` event. The tracked example profile `operator/examples/profiles/local.json`
gains the summariser wording (no coordinates other than build origins, no
quantities or step progress; under 1,000 characters) and examples that send
gathering and crafting to `!taskStart` (the default examples for those requests
swapped in place, the hand-run crafting goal dropped), with a fallback to the
existing commands when `!taskStart` answers "no method". Construction keeps its
default examples and `!buildStructure` stays unblocked until S3 brings `!build`.
Run the suites with
`node --experimental-test-module-mocks --test tests/*.test.mjs`.

I1 S2b (model outages, `!blockPositions`, movement settings; SPEC §7.8,
REQ-TRN-16). Why: in the cube-clearing trials a backend outage cost the goal
(ISSUES, cube analysis item 8): the coder counted each connection error as "no
code block", the self-prompter stopped after three replies without a command,
and the bot said "My brain disconnected" without telling the owner. Our own new
files are `agent/model_outage.js` (the outage state, the owner notices, the
back-off wait and the recovery probe loop) and the `outcome` seam in
`models/openai_tools.js` (a connection error, timeouts included, or HTTP 5xx sets
`outcome.unreachable`, with only an error code, "timed out", "HTTP <status>" or
"connection error" as the cause; the client's `timeout` and `maxRetries` come
from `work.model_timeout_s` (600) and `work.model_max_retries` (2, for every
call but decisions, which pass `maxRetries: 0` because `promptConvo` retries
them)); `gpt.js` is unchanged. The
four `work.model_*` keys are in `work/config.js`. `!blockPositions` lives in
`work/commands.js` with the complete search (`findAllBlocks`, which also reports
whether part of the radius was not loaded) that S2c's marker search reuses. The carries into upstream files, all new in S2b except where noted:

- `models/prompter.js` (grown): the constructor reads the model keys through
  `loadWorkConfig(profile.work)`, because the prompter is built before `Work`, and
  calls `configureClient` on the providers that have it; `requestOptions` adds an
  `outcome` object, and every path reports it to the outage state (`reachable`);
  `promptConvo(messages, self_prompt)` is a small wrapper that registers the
  turn with the outage state on entry and ends that registration with the turn
  (`try … finally`), around upstream's body, renamed `promptConvoTurn`, which
  sends decisions with `maxRetries: 0` and waits through an outage with back-off
  (5 s doubling to 60 s, up to `work.model_outage_wait_s` from the first
  unreachable reply, no request after it) without spending its 3 tries; it
  returns no reply when a newer message or the owner's `!stop` (`stop_epoch`)
  supersedes the turn (checked in the wait and again just before each request)
  or the wait ends, and only a self-prompted turn ending in its wait sets
  `model_outage.wait_ended`;
  `promptCoding` takes the coder's `outcome`; `probeModel` is the recovery probe
  (one short request with the profile's params, logged as kind `probe`).
  Providers that forward the options to the OpenAI client (`gpt.js`, `azure.js`)
  pass the unused `outcome` key along with `kind`; the client ignores both, and
  honours the decision's `maxRetries`. Reapply checks: `work-outage.test.mjs` "promptConvo
  waits through an outage with back-off …", "promptConvo gives up with no reply
  …", "promptConvo stops waiting when a newer message supersedes the turn",
  "provider: the prompter builds the client with the configured timeout and
  retries …", "promptConvo starts no request once the wait has run out …",
  "decision requests pass maxRetries 0 …", "a stop during the retry's cooldown
  or prompt preparation …", "a recovery while a turn's request is still in
  flight …". Retire when upstream's prompter handles an unreachable model itself.
- `agent/coder.js`: an unreachable model ends generation with "Action stopped: my
  model is unreachable (<cause>); no code was run." only when no execution began
  in that generation session; otherwise "… the code ran N times before that and
  no further code ran", with the last execution's output. The count rises just
  before `executionModule.main`, also for runs that throw. It never counts as a
  "no code block" failure. Reapply checks: `work-outage.test.mjs` "coder: …"
  (two tests). Retire with the prompter carry.
- `agent/self_prompter.js` (new carry): a goal whose own turn ended inside its
  outage wait (`model_outage.wait_ended`, reset before each turn) pauses as
  `PAUSED` with an `outage` flag (a new state would need every `isStopped()`
  consumer and `handleLoad` changed) and saves the history; a failed call
  elsewhere never pauses it, and the loop starts no goal turn while another
  turn is in its outage wait (it pauses instead, so the owner's waiting turn is
  not superseded). The recovery probe (`model_outage.watch`) runs every
  `work.model_outage_probe_s` and, if the goal's `goal_epoch` is unchanged and
  no other turn is still running, resumes it by clearing the flag and setting
  it `ACTIVE`: upstream's `update()` restarts the loop once the agent is idle,
  so an owner action is not cut short. `start()`,
  `stop()`, `pause()`, `setPromptPaused()` and `handleLoad()` clear the flag and
  advance the epoch, so an owner `!stop`, a new goal, a manual pause and `!stfu`
  (conversation.js `_resumeSelfPrompter` calls `start()`) end it; a turn whose
  epoch changed is not counted, and `start()` while a turn is in flight
  supersedes it (`prompter.most_recent_msg_time`), so a late reply for the old
  goal never runs. A loaded outage pause marks the outage state down with no
  notice. Reapply checks: `work-outage.test.mjs` "self-prompter: …" (nineteen
  tests). Retire when upstream's self-prompter tells an outage from a reply
  without a command.
- `agent/history.js` (grown): `save()` writes `self_prompt_outage` beside the
  self-prompter state. Reapply check: `work-outage.test.mjs` "self-prompter: the
  flag survives a save and load …". Retire with the self-prompter carry.
- `agent/agent.js` (grown): `start` creates `this.model_outage` after the
  prompter; `_setupEventHandlers` passes the loaded flag to `handleLoad`, so a
  loaded outage pause restarts the probe; `respondFunc`'s un-awaited
  `handleMessage` call gets a `.catch` that logs the rejected turn;
  `handleMessage` passes its self-prompt flag to `promptConvo`. Reapply
  checks: `work-outage.test.mjs` "self-prompter: the flag survives a save and load
  …", "a rejected handleMessage from respondFunc is caught and logged" and
  "self-prompter: while the owner's turn waits through an outage …". Retire
  with the self-prompter carry; the catch when upstream awaits or guards the call.
- `agent/library/skills.js` (grown): `goToGoal(bot, goal, configure = null)`
  applies `configure` to both of its `Movements` instances after its own
  defaults; before, a caller's movement settings were discarded. `goToPlayer`'s
  stray upstream third argument `true` (no such parameter existed) is dropped, as
  it would now be called. No existing caller passes `configure` yet: S2c's dig
  seam is the first. Reapply check: `work-positions.test.mjs` "goToGoal applies
  configure to both of its Movements instances …". Retire when upstream's
  `goToGoal` takes the caller's movements.

The work fixture (`tests/work-fixture.mjs`) gives its agent a real
`ModelOutage`, as agent.js does.

I1 S2c, part 1 (clearing an area, the placements ledger and the owner
question; SPEC §11.9, §11.10, REQ-REC-12). Why: the cube-clearing trials
(ISSUES, cube analysis) cleared by generated code with no record, no resume and
a false report, and the S2 ledger recorded task-time pathfinder blocks as `air`
(item 17), so the bot's own pillars stayed protected. Our own new files are
`work/ledger.js` (the placements ledger `bots/<name>/placements.json`: kinds
`station`, `scaffold`, `building`, `own`; recording from the placement attempt;
retirement, the `work.ledger_max` cap, forgetting old scaffold at process start
and on chunk unload, the tidy-dig `removing` / `removed_at` states),
`work/dig.js` (`digCell`, the dig seam), `work/steps/clear.js` (the `clear`
step), and `work/ask.js` (the owner-question core: parse and record). The
record no longer holds `placements`: on the ledger's first load the S2
stations migrate from `task.json` once and the key is deleted; the in-memory
list before the first task (`loose`), the station carry (`carryStations`) and
the `blockPlaced` listener in `work/index.js` are gone. The ledger records
through a runtime wrap of `bot.placeBlock` and `bot._placeBlockWithOptions`
installed at work init and removed with the module (no upstream patch). A
`!buildStructure` run's placements are `building` entries of that run through a
runtime wrap of the agent's `npc.build_goal.executeNext`, active only under the
`action:buildStructure` label: the command's `perform` cannot be wrapped,
because `runAsAction` finds its label by `perform` identity (actions.js:12).
The open owner question is disarmed by any other bot chat to the owner and by
an owner message that goes to the model, and posted again (armed once every
line is sent) after the turn that caused it, through runtime wraps of the
agent's `handleMessage` (each call a turn, carried by `AsyncLocalStorage`) and
`openChat` (REQ-REC-12); code reports go through one owner-output queue,
paced 1 s a line, and a question post stops once it is no longer current. The `safeToBreak`
patch and the dig checker add suspicious sand and gravel to the pathfinder's
falling blocks (`gravityBlocks`, movements.js:64-66), per Movements instance. The clear step's movements filter the
pathfinder's generated moves by their placement destination (a per-instance
`getNeighbors` wrap, not `exclusionAreasPlace`, which gets the feet cell for a
forward bridge, movements.js:412-413). `work.clear` (merged one level deep by
`loadWorkConfig`) and `work.ledger_max` join `work/config.js`.

- `agent/agent.js` (grown): in `handleMessage`, after the forced-command block
  and the translation and before the behaviour log and the history add, an
  owner message that answers the task's open `pending_question`
  (`work.answerQuestion`: owner username only, a short yes / no / "yes, chests
  too") is consumed and never reaches the model; anything else goes on as
  before. Why: an owner question costs no model call and the model can never
  answer it (REQ-REC-12). Reapply check: `work-clear.test.mjs` "the answer is
  consumed before the model; other owner chat goes to the model and the
  question stays; …". Retire with the task layer, or when upstream offers a
  hook before the model for code-owned replies.
- Tell A (REQ-OWN-3, not our carry): the recording relies on Mindcraft's
  pathfinder patch writing the predicted stone (`setBlockStateId(dest, 1)`)
  before it calls `bot.placeBlock` (`patches/mineflayer-pathfinder+2.4.5.patch`,
  index.js:580 → :584 since the S2c-fu pit-escape hunk). Check: `work-ledger.test.mjs` "the installed pathfinder
  writes the predicted stone before it calls bot.placeBlock (tell A guard,
  REQ-OWN-6)", a source check of the installed file. If it fails after a merge
  or a pathfinder bump, apply the dirt-only fallback of REQ-OWN-6 instead of
  dropping the test.

The work fixture gains `bot.setBlock` (a block change with Mineflayer's
`blockUpdate`), a `bot.dig` that writes the predicted air as a `blockUpdate`
first (digging.js:160), goto hooks that move the bot themselves (`'moved'`),
and `clearRecord` also removes the placements ledger; `ownerSays` calls the
agent's own `handleMessage` and `routeResponse` goes through `openChat` (as
agent.js:422 does), so the work layer's wraps run.

I1 S2c, part 2 (tidying the bot's own scaffold; SPEC §11.10 REQ-OWN-7 … 11,
`!tidy`). Why: the bot's pillars and fight blocks stayed in the world
(DECISIONS 2026-11-10, 2026-11-11: the lean version). Our own new file is
`work/tidy.js`: the sweep `tidyNear` (reachable live scaffold, no movement,
digs through `digCell`) and `Tidy`, which holds the active sweep, the
interrupted remainder, the launch checks of the three triggers and the owner's
`!stop` keep. The task-end sweep is scheduled from the runner's `finally`; the
in-task sweep of mode-placed scaffold runs at the start of the runner's next
unit (`runner.tidyAfterMode`). `!tidy` joins `work/commands.js`, `work.tidy`
(`enabled`, `announce`; merged one level deep) joins `work/config.js`, the
tidy line joins `work/report.js` and goes through the owner-output queue
(`postReport`). `digCell` gains `standing` (pillar-down digs the block the bot
stands on; other players still keep a cell), and the ledger gains `entryAt` and
`keep`. The owner's raw messages through MindServer are observed by a runtime
wrap of `agent.respondFunc` installed at work init (no upstream change); it
applies only the `!stop` keep (MindServer's web UI sends as `ADMIN`, filtered by
`only_chat_with`; the operator helper sends as the owner) and restores the
original only while it is still the installed function. A second runtime wrap,
of `agent.actions.runAction`, only records the label of each action started, so
a sweep knows whether a mode interrupted it (only then it keeps a remainder, for
at most 5 minutes). The `!stop` command wrapper keeps the sweep's rest when the
stop comes within 60 s of an owner message; a keep cancels the sweep's dig in
progress (`bot.stopDigging()`). `digCell` also gains `final` (the caller's
synchronous check right before the dig packet), and it now looks at the block
first and digs with Mineflayer's `'ignore'` look (digging.js:34), so nothing
awaits between the last checks and the packet; this applies to the clear
step's digs too, whose dig packet face is unchanged (the default top face, as
`dig(block, true)` already sent). A keep generation, raised by every owner keep
(also with nothing to keep), is captured when the mode-end and task-end triggers
are scheduled, so a raw `!stop` before their first check cancels them.
Retirement: the `respondFunc` wrap when upstream offers a raw-message hook; the
`runAction` wrap when upstream reports which action interrupted another.

- `agent/modes.js` (new carry): in `execute`, `should_reprompt` gains
  `interrupted_action !== 'action:tidy'`, and one line at its end,
  `agent.work?.onModeEnd(mode.name, code_return)`. Why: a fight that interrupts
  a tidy sweep must not cost a model call, and the scaffold a mode placed is
  tidied after it (REQ-OWN-8). Reapply check: `work-tidy.test.mjs` "a fight that
  interrupts a sweep prompts no model call; …" and "a fight pillar with no task
  is removed after the fight: …" (with its control, "a fight that interrupts
  another action does prompt the model"). Retire when upstream offers a quiet
  action flag and a mode-end event.

The work fixture's bot has `entity.onGround` (true), its `stopDigging` aborts
the dig in progress as Mineflayer's does (digging.js:167-192), its dig call
records the look argument, and the fixture loads `work/tidy.js` and
`work/report.js`.

I1 S2c-fu (quiet chat and remembered scaffold; SPEC §15.1 REQ-CHAT-1, 2 and
§11.10 REQ-OWN-1, 4, 5, 10). Why: "she talks too much in chat" and her scaffold
records should survive a restart, kept per world (DECISIONS 2026-11-11 "After
the S2c live trials", 2026-11-12). Our own new file is `work/chat.js` (the
`work.chat` switch read through `prompter.work_config`, the categories, the
turn's category). In our own files: the work layer's `handleMessage` wrap stores
the turn's voice (owner, the handed-over blocked report with whether its task
was the owner's, her own) and counts its shown lines, so an owner turn begun
while a goal ran that showed none leaves his answer pending for the next
model response; its
`openChat` wrap disarms a question only for a shown line; `deliver` and
`postReport` take a category; the done line, the second-block and death alerts,
`notify_done` and `blocks_by_step` in the record; the ledger file is version 2
with worlds (`worldId`, one quarantined fold of a version-1 file), keeps
scaffold with `gap_at`, retires mismatches on chunk load and flushes on exit;
the Protector's component guard decides old scaffold, and `scaffoldEligible`
is used by every tidy choice; `work.tidy.announce` is retired.
`agent/model_outage.js` (our own file) tags its two notices `alert`. The
carries into upstream files:

- `agent/agent.js` (grown carry): `openChat(message, category = 'detail')`
  drops a line quiet does not show as its first step (and logs it);
  `routeResponse` passes the category through, the bot-to-bot branch
  unchanged; `reply` on the raw owner command's "does not exist" and result and
  on a model reply with no command; in quiet a branch around the whole
  `show_command_syntax` dispatch sends only the text before the command, with
  the category from the turn's voice (`work/chat.js` `replyCategory`, taken
  for every response with a command, so it consumes a pending owner answer);
  `cleanKill` says "Restarting."/"Exiting." only when `detail` is shown (about
  15 lines). Why: one gate for every line, so nothing bypasses quiet (the
  owner's `show_command_syntax: "full"` sends at the `full` branch, so a gate on
  the last branch alone is not enough). Reapply check: `work-chat.test.mjs`
  (all of it; it drives the real `openChat` and `routeResponse`). Retire when
  upstream offers chat categories or a verbosity switch.
- `agent/self_prompter.js` (grown carry): the "did not use command … Stopping
  auto-prompting" line is an `alert` (one argument). Why: a goal that gave up
  must show in quiet. Reapply check: `work-chat.test.mjs` "the goal loop giving
  up is an alert, shown in quiet". Retire with the agent.js carry.
- `utils/mcdata.js` (grown carry): in `initBot`, beside the "[mcdata] Logged in"
  line, listeners on the client's `login` and `respawn` packets keep
  `worldState.hashedSeed` as `bot.game.hashedSeed` (three lines). Why: the
  placements ledger keys its records by world, and Mineflayer's game plugin
  drops the seed. Reapply check: `work-ledger.test.mjs` "the world id is
  seed:<hex> …" (its text check of the two listeners). Retire when Mineflayer
  keeps the hashed seed in `bot.game`.
- `patches/mineflayer-pathfinder+2.4.5.patch` (grown carry, the pit escape):
  in the jump-placement branch of `monitorMovement` (installed index.js:563)
  `canPlace = placingBlock.y + 1 < bot.entity.position.y` becomes
  `canPlace = placingBlock.y + 2 <= bot.entity.position.y`. Why: the old test
  fired at the first jump tick, while her body was still in the target cell,
  and the server refuses a block placed inside the player, so a 1-wide pit's
  tower out lost its last block every time and she stayed in the pit (ISSUES,
  S2c live findings; root cause and the live confirm round:
  `runtime/diagnostics/i1-build/s2cfu-review/pit-probe-report.md`, private).
  In the same branch (installed index.js:564-571), while `canPlace` is false,
  `resetPath('stuck')` and return at once when she stands on the ground with
  her feet in the reference cell (`plannedMidAir`: `bot.entity.onGround &&
  bot.entity.position.y < placingBlock.y + 0.8`, the planner's own 0.2
  tolerance from getMoveUp, so a tower from soul sand or farmland, where the
  planner starts one cell up, is not reset every tick: adversary r3 R1), or else after more
  than 3.5 s since the last node. Why: a tower planned from a mid-air cell
  (a path reset while she is airborne) can never clear, and the placing
  branch returned before the walking branch's 3.5 s futility check
  (index.js:663), so she jumped in place until the unstuck mode (adversary
  r1 D1; seen once live, 18 s). Standing with her feet in the reference cell
  shows such a plan at once, and the reset then replans from the ground; a
  reset on the 3.5 s rule alone could replan from mid-air again about half
  the time (adversary r2 A2). The 3.5 s rule stays for the rest (honey,
  cobweb). Reapply check: `grep -n "canPlace = placingBlock.y + 2 <=
  bot.entity.position.y\|const plannedMidAir = bot.entity.onGround\|if
  (!canPlace && (plannedMidAir || performance.now() - lastNodeTime > 3500))"
  node_modules/mineflayer-pathfinder/index.js` after `npm install`
  (patch-package): all three lines. Retire them when upstream places a 1x1
  tower block only once the player has cleared the cell.
  Landing wait (live trials after the S2c-fu deploy): a `towerSent` flag is set
  when a tower block is sent and cleared at the next node arrival and on a new
  goal; while it is set and she is airborne, the arrival at the last node and
  the empty-path goal check both wait for her to land, and the goal check also
  waits until the server has answered that block (`towerPending`, cleared when
  `placeBlock` settles: she can land on the predicted block 300 ms after the
  send, before a slow reply). Why: the goal was
  reported about 50 ms after the last tower block was sent, at her jump's
  peak, before the server's verdict (75–90 ms); a refused last block (seen when
  the block below was still the client's own prediction) then never retried,
  so a 2-block tower ended one short 4 of 4 times. Now she lands one short and
  the empty-path branch replans from the ground (the send-time
  `block_updated` reset already emptied the path), and she places again
  (live: 2-block towers 5/5, three with a second attempt; a goal ending in
  water after a tower did not hang). Check: `grep -n "towerSent\|towerPending"
  node_modules/mineflayer-pathfinder/index.js` shows eight lines. Retire with
  the lines above, or when upstream waits for the ground before a goal it
  reached while placing.

The work fixture's agent gets `prompter.work_config` with `work.chat: 'debug'`
(so the older suites keep testing today's output) and its bot a hashed seed
(`bot.game.hashedSeed`, built by `F.i64` with protodef's own i64 reader);
`F.ledgerEntries`
reads the current world's written entries.

I1 S2d (sleeping through the night; SPEC §7.9 REQ-SLP-1 … 10). Why: she
should sleep every night by default, also mid-task, and pick the bed straight
back up, without hurting the resume (DECISIONS 2026-11-11 "Sleeping through
the night (slice S2d)", 2026-11-12; design
`runtime/diagnostics/i1-build/sleep-council/recommended-design.md` r3 with the
junk design r7 §5 amendments). Our own new file is `work/sleep.js` (`Sleeper`:
when she sleeps, what sleep may cut, the `mode:sleeping` routine, the
`action:bed` pickup launched from `Work.tick`, the in-memory night record and
collection receipt, its constants `SLEEP`). In our own files: `work.sleep`
(`when`, merged one level deep) joins `work/config.js`; the `runAction` wrap
also records the turn's voice and whether a goal was ACTIVE (`work.lastStart`)
and tells the sleeper; `Work.isQuietAction`, `holdStall`/`releaseStall` (the
stall hold, REQ-RES-16) and the two interruption classifiers keep the step's
`last_cause` for the sleep labels; `Work.tick` reconciles the bed first;
`Protector.withOwnBed` exempts the routine's own bed for its pickup dig only,
and `digCell`/`safetyReason` take `ownBed`; the ledger's context kind names
`mode:sleeping` `own` first; the owner lines join `work/report.js` (`bedLine`)
and go through `postReport` (the S2c-fu chat gate, `alert` except the
unconfirmed wake); the task view gains the sleeping line; `tidy.js` exports
`fullCube`; `work.sleep.max_mode_cuts` (fix wave 1) caps the fights a night
allows; the ledger's `retire` calls its `onRetire` listeners (the sleeper
tells a bed broken by someone else as lost; fix wave 1). The carries into
upstream files:

- `agent/modes.js` (grown carry): the reprompt exclusion becomes
  `!agent.work?.isQuietAction(interrupted_action)` (`action:tidy`,
  `mode:sleeping`, `action:bed`), and one `modes_list` entry, `sleeping`, after
  `self_defense` (`interrupts: ['all']`, `on: true`), whose `update` executes
  `agent.work?.sleeper?.next()`'s routine. Why: the mode slot gives sleep the
  same interrupt-and-resume seam the fights use, and a fight that cuts a sleep
  or a pickup must not cost a model call. Reapply check: `work-sleep.test.mjs`
  "an idle night: she places …" and "a fight that cuts the sleep prompts no
  AUTO MESSAGE …" (and the tidy check above). Retire the entry when upstream
  sleeps by itself; the exclusion with the tidy carry.
- `agent/action_manager.js` (grown carry, beside the stop settlement in the
  table above): in `_executeResume`, a new resumable
  action stores its timeout as `this.resume_timeout` beside `resume_func`, and
  the resume runs with `this.resume_timeout ?? timeout` (two lines). Why:
  upstream's `resumeAction()` passes no timeout, so a follow started with −1
  and cut by a fight or a sleep resumed with the 10-minute default and was
  killed 10 minutes later (junk design r7 §5, amendment 2). It applies to every
  resumable action: a resumed task run (`action:task`, started with −1) also
  keeps −1 and no longer gets upstream's 10-minute cap (the runner's own 300 s
  run bound stays, REQ-RES-6). Reapply check:
  `work-sleep.test.mjs` "a cut follow resumes with timeout -1 …" (and
  "following at dusk …"). Retire when upstream passes the original timeout on
  resume.

The work fixture loads `work/sleep.js`, and `MODES_OFF` includes `sleeping`
(so the older suites keep their behaviour). The runner test's night check now
also asserts that `sleep` is the only night key and that she places and digs
nothing at night with no bed.

I1 S2e (inventory upkeep, part A; SPEC §9.4 REQ-OBT-11). Why: one item list
replaces the two junk keys, tasks and an idle cleanup share one planner and
one dropper, and the shipped in-task drop could toss the way she was already
looking (DECISIONS 2026-11-11 "Inventory upkeep (slice S2e, after S2d)";
design `runtime/diagnostics/i1-build/junk-council/recommended-design.md` r7).
Our own new file is `work/inventory.js` (the planner `planRemoval`, the
dropper `dropItems` with the look fix, the guard `isGuardedJunk`, the idle
cleanup `Upkeep` as the quiet action `action:items`, `!itemList`'s text, the
constants `INVENTORY`). In our own files: `work.inventory` (`items`, `idle`)
replaces `work.junk_items`/`work.junk_keep` in `work/config.js`, merged by item
name and validated (`mergeInventory`, `validKeep`); the runner's
`ensureFreeSlots` calls the shared planner and dropper (the old
`planJunkDrop`/`recordJunkDrop` and the global guard types are gone from
`work/resolve.js`); `Work` counts every `handleMessage` turn in flight
(`liveTurns`), records the action a turn starts (`turn.action`), bumps an
owner-message generation, holds the cleanup on the owner's raw `!stop`, lists
`action:items` in `isQuietAction` and runs the cleanup from `Work.tick` after
the bed; `Sleeper.mayCut` lets sleep cut `action:items` and the bed reconcile
waits for its latch (the shared maintenance latch); the owner lines join
`work/report.js` (`itemLine`); `!itemList` joins `work/commands.js`. No new
upstream carry: the `skills.js` guard carry changed (above), and the modes
carry's quiet-action check picks `action:items` up through `isQuietAction`.

The work fixture gains `bot.transfer` (a one-slot toss to −999, recorded as a
`toss` call), `bot.waitForTicks`, `bot.quickBarSlot` (0: slot 36 is held) and
`bot.entity.eyeHeight`, and loads `work/inventory.js`. The S2d full-bag tests
fill the bag with kept planks, so the item cleanup leaves them full.

I1 S2e-fu (inventory upkeep follow-up; SPEC §9.4 REQ-OBT-11; DECISIONS
2026-11-12 "After the S2e live trials (follow-up slice S2e-fu)"). In our own
files: junk in her hand, the throw over a one-block lip, the walk to a drop
spot, the blocked-report lines and the revised list (`work/inventory.js`,
`work/runner.js`, `work/report.js`, `work/config.js`; `work/sleep.js` exports
`NO_DIG`). One upstream carry:
- `agent/library/skills.js` (grown): `startDoorInterval`, the stuck-door
  helper `goToGoal` and `moveAway` start, opens no door, gate or trapdoor while
  the active movements (`bot.pathfinder.movements`) have `canOpenDoors ===
  false`, checked at each tick before activation. Why: the item walks forbid
  doors (nothing would close one behind her), and the helper opened them
  regardless (S2e-fu review r2, D4). Only callers that set `canOpenDoors =
  false` are affected; upstream's movements leave it true. Reapply check:
  `work-positions.test.mjs` "S2e-fu r2 (D4): goToGoal's stuck-door helper opens
  no door while the movements forbid doors". Retire when upstream's helper
  honours `canOpenDoors`.

The work fixture's `bot.setQuickBarSlot` records a `hotbar` call.

I1 gear slice (SPEC §9.5 REQ-GEAR-1, §9.4 REQ-OBT-11; DECISIONS 2026-11-12
(night) "The owner's gear and a one-stack cap", 2026-11-13 "The gear slice";
design `runtime/diagnostics/i1-build/gear/recommended-design.md` r5, probe
P17). Why: upstream ranks weapons by the registry's `attackDamage` and tools
by the material name, so the owner's unbreakable axe and his pickaxe copy
(custom components) lost to plain diamond items, armor-manager could replace
his armour with a picked-up piece, and nothing read the `tool` component, so
the copy was refused on obsidian. Our own new file is `work/gear.js` (the
readers, the ranking, `equipWeapon`, the block chooser, the armour
controller, the plugin `install`). In our own files: the cap, gear spares,
the component signature per operation, `due` and the `!itemList` lines
(`work/inventory.js`; `busy` moved to `gear.js`); the four
`work.inventory` keys (`work/config.js`); the done task's goods
(`work/index.js`); `ownHarvester` (`work/resolve.js`); `gear.canHarvest`
(`work/dig.js`); the `!itemList` description (`work/commands.js`). Upstream
carries:
- `utils/mcdata.js` (grown): `initBot` loads `mineflayer-tool` explicitly
  before collectblock (collectblock's own deferred load then skips: `bot.tool`
  exists) and the gear plugin last, so every member the plugin replaces exists
  when it injects; `mineflayer-armor-manager` is no longer imported or
  loaded. Reapply check: `work-gear.test.mjs` "initBot loads pathfinder, pvp,
  tool, collectblock, autoEat, then gear …". Retire when upstream ranks gear by item components (the
  gear plugin then goes and armor-manager may come back).
- `agent/library/skills.js` (grown): `attackEntity` and `defendSelf` call
  `gear.equipWeapon` (`equipHighestAttack` removed); `collectBlock` wraps its
  collection (`collectBlocksOf`) in `gear.intend(bot, { wanted })` with
  try/finally, its silk branch (the S2 carry above) shrinks to the refusal
  "Only a silk-touch tool can mine …" through `gear.silkChangesDrop` (the
  chooser already avoids silk; `hasSilkTouch` removed), and it binds the
  target block object's `canHarvest` to the held instance
  (`gear.bindHarvest`) before the harvest check, so collectblock's own check
  and dig wait accept the copy on obsidian; the harvest checks in
  `breakBlockAt` and `goToPosition` use `gear.canHarvest`; `giveToPlayer`
  tosses exact slots through `tossToGive` (of a gear name the spares first,
  the kept best last; other items by `discard` as before; nothing while an
  item is on the cursor or a container is open, re-checked before each
  slot, and a slot whose instance changed is skipped); `craftRecipe`
  keeps its `bot.armorManager.equipAll()` call, now served by the gear
  plugin. Reapply checks: `work-gear.test.mjs` (the weapon, the collectBlock
  binding and refusal, giving) and `work-runner.test.mjs` "obtain cobblestone
  with a silk-touch pickaxe and a plain one uses the plain one" and the two
  silk tests after it. Retire with the `mcdata.js` carry.
- No dependency patch: `bot.digTime`, the pathfinder's cost and collectblock
  stay native (design r5 §0). At load the gear plugin replaces members at
  runtime: `bot.tool.equipForBlock` and `getDigTime`,
  `bot.pathfinder.bestHarvestTool` (the original kept as the fallback on an
  error), `bot.pvp.meleeAttackRate` (an object with `getTicks`, which the
  carried PVP patch leaves untouched) and `bot.armorManager`; each replaced
  method is checked first, and a missing one is logged "[gear] STARTUP ERROR:
  <member> is missing" and left as it was. Reapply checks: `work-gear.test.mjs`
  "install: a missing member is a loud startup error …" and "fix wave 1, 3
  (Sol 4) …".
- `package.json` and `package-lock.json`: `mineflayer-tool` becomes a direct
  dependency at the installed 1.2.0 (it was already in the tree through
  collectblock; the lock entry is unchanged), and `mineflayer-armor-manager`
  2.0.1 is removed (the lock regenerated with `npm install
  --package-lock-only --ignore-scripts --offline`; only its entry and the
  root dependency list changed). `node_modules` still holds the
  armor-manager package until the next `npm install`/`npm prune`; nothing
  imports it. Retire with the `mcdata.js` carry.

The work fixture's `items()` uses the 36 slots 9–44 as Mineflayer does, and
it gains `Block`, `realItem` (prismarine-item from the item's network form,
with components and removed components) and `OWNER_GEAR` (the owner's items
as P17 logged them), and loads `work/gear.js`.

I1 ownblocks slice (SPEC §13 REQ-SAFE-12, 13; DECISIONS 2026-11-13 "His
blocks on request [...]", "Both designs answered"; design
`runtime/diagnostics/i1-build/ownblocks/recommended-design.md` r4). Why:
collectblock skips a block the patched `safeToBreak` refuses without a word
(CollectBlock.js:70), and `collectBlock` counted every attempt, so protected
obsidian was reported as "Completed 2 obsidian block operations" with nothing
dug, picked again each time, and taught her a false tool lesson; and the
owner's blocks could not be mined even when he asked. In our own files: the
grant and `grantable` in `work/protect.js` (the Protector also takes the work
config); `work.collect` (`placed_radius`, `question_s`, merged one level and
checked) in `work/config.js`; in `work/index.js` the raw marker on the turn
(`guardTurns`), `rawOwnerCommand`, `collectPlaced`, the mining question
(`blockAsk`: post, arm, disarm, one re-post, lapse), its answer at the
existing pre-model point (`answerQuestion`), the grant run and its one
hand-back, `stopBlocks` in the `!stop` wrap, `deliver`'s `record` option; the
summary reading in `work/steps/obtain.js` (the `/^Completed /` filter is
gone). Upstream carries:
- `agent/library/skills.js` (grown): `collectBlocksOf` answers findBlocks'
  palette pass (`position === null`, blocks.js:128-130) by name; protection
  wins over the obsidian allowance; one attempt (`attemptBlock`) counts only
  when her own dig of that cell completed (a `diggingCompleted` listener per
  attempt) and the loaded cell no longer holds the block or holds a block
  that fell into it, or the bucket filled (waiting up to 1 s for the slot
  update); a block dug by hand is re-read and re-checked right before
  `bot.dig`; a failed cell goes into `tried` with its reason (`failReason`);
  a rejected equip becomes a reason; when nothing was admitted one unfiltered
  search tells "No … nearby" from "ones I may not mine"; the
  silk, bucket and tool exits become reasons (the "Only a silk-touch tool can
  mine …", "Don't have bucket …" and "Don't have right tools …" lines are
  gone); a short, uninterrupted run counts the protected cells near its start
  with `findAllBlocks` (`protectedCount`: G grantable, K kept); the summary
  `Collected R of N <type>. … Inventory net change: ….` replaces "Completed N
  … block operations", and "No more … nearby" is gone; `autoLight` errors are
  logged instead of failing the attempt. New `collectGrantedCells` digs a
  frozen list through the same attempt, naming the cell it digs now to the
  grant (`focusGrant`), and returns the complete summary line (no doc
  comment, so the coder's docs do not list it). Reapply checks: `work-collect.test.mjs` (all) and
  `work-gear.test.mjs` "collectBlock: the silk rule shrinks to the refusal
  …". Retire when upstream's collect counts only real removals and reports
  skipped blocks (the grant part stays ours).
- `agent/commands/actions.js` (grown): the new `!collectPlaced(type, num)`,
  whose perform hands over to `Work.collectPlaced` (the typed path's
  `runAction('action:collectPlaced', …)` is its own: `runAsAction` finds its
  label by perform identity, actions.js:11-13). Reapply check:
  `work-collect.test.mjs` "both command forms run through executeCommand …".
  Retire never: the owner's grant is fork behaviour.

The work fixture's `findBlocks` calls the matcher on each palette name with a
null position first (blocks.js:122-131) and searches only the names it
admits; its `collectBlock.collect` uses the plugin's own Movements (both
hazard flags false), skips a changed cell, a block the patched `safeToBreak`
refuses or a held item that cannot harvest it (CollectBlock.js:70-78), and
returns on an interrupt as the plugin swallows PathStopped (:212); both dig
paths emit `diggingCompleted` with the new (air) block, as digging.js:208.

I1 combat slice (SPEC §7.10 REQ-CMB-1 … 9, §7.3 REQ-RES-8; DECISIONS
2026-11-13 "Combat starts late against skeletons", "Combat stays near where
it started", "Both designs answered", "Following him on the move"; design
`runtime/diagnostics/i1-build/combat/recommended-design.md` r10, probe P18).
Why: `self_defense` engaged a skeleton only within 8, after its arrows, and
chased mobs far from where the fight began; `isClearPath` replaced the path
she was walking and let towering count as clear. Our own new file is
`work/combat.js` (`Combat`: `pick`, `fight`, the anchor, the travelling
sampler, `threat`; `fightMovements`, `followPending`, `cutsFollow`, the
constants `COMBAT`). In our own files: `work.combat` (six keys, merged one
level) in `work/config.js`; `Combat` built in `Work.init`, and the follow target lookup
moved from the item cleanup to `Work.followTarget()` (one helper, one cache;
`work/inventory.js` exports `FOLLOW_LABEL` and calls it); the runner's resume
check calls `work.combat.threat()` (`HOSTILE_RADIUS` and the
`getNearestEntityWhere` + `isClearPath` pair are gone from `work/runner.js`).
Two upstream carries:
- `agent/modes.js` (grown carry): `self_defense.update`, when
  `agent.work.combat` exists, reads `agent.stop_epoch`, the cut action's
  label and whether the fight cuts the follow (`combat.following()`), asks
  `combat.pick()` and, with a target, says "Fighting …!" and executes
  `combat.fight(target, { epoch, cut, following })`; otherwise upstream's
  code runs unchanged. `defendSelf` is not changed. Why: the ranged rule, the
  leash and the walk back need one picker for the mode and the runner, and a
  fight routine with one movement owner (design §1, §4). Reapply check:
  `work-combat.test.mjs` "the self_defense carry: with the task layer the
  mode runs combat.fight on its pick, the stop epoch read first" and "§5 in a
  task: the fight walks back before idle, then the task resumes". Retire
  when upstream engages ranged mobs on aggro and bounds a fight's wandering.
- `agent/library/world.js` (grown carry): `isClearPath` sets
  `scafoldingBlocks = []` and `allow1by1towers = false` (`canPlaceOn` is not
  a Movements field, so placing was never off), calls
  `updateLavaAvoidance` as `getPathTo` did, and searches with
  `bot.pathfinder.getPathFromTo(movements, bot.entity.position, goal,
  { timeout: 40, tickTimeout: 40 }).next().value.result` instead of
  `getPathTo` (today's effective 40 ms). Why: `getPathTo` stores its search
  as the pathfinder's context, so her next tick continued the clear-path
  search and walked toward the mob, and a task's `goto` could stand until
  unstuck (design §1); and the gate's comment, SPEC and REQ-RES-8 always said
  "no placing". This also changes the hunting, item_collecting and cowardice
  gates. Reapply check: `work-combat.test.mjs` "§1 (REQ-CMB-2): isClearPath
  places nothing …" and "… leaves the path she is walking alone …" (both
  fail on the old code). Retire when upstream's `isClearPath` does both.

The pathfinder removed every `diggingCompleted` listener on a path reset
during a dig (`detectDiggingStopped` called `removeAllListeners(event, fn)`,
whose second argument Node ignores; fixed below) and Mineflayer still does on
death, so the fight counts her digs by wrapping `bot.dig` for its life instead.

Collect count follow-up (live trial 2026-11-13, REQ-SAFE-12):
`!collectBlocks("copper_ore", 1)` dug the ore (+4 raw_copper) after three dirt
on its path, yet reported "Collected 0 of 1 copper_ore. 1 could not be dug:
changed": a path reset during one of the pathfinder's own digs ran
`detectDiggingStopped`, which removed the attempt's `diggingCompleted`
listener too. Upstream carry:
- `patches/mineflayer-pathfinder+2.4.5.patch` (grown carry): in `index.js`
  `detectDiggingStopped` calls `removeListener` for its own two listeners
  instead of `removeAllListeners` (two lines; the intent of the upstream code).
  Every dig on a path triggered it (the block update resets the path while
  `digging` is still true), so any listener was gone after the first path dig
  until a respawn; this also keeps the task runner's progress `bump` listener
  (`work/runner.js`) alive.
  Reapply check: `work-collect.test.mjs` "the pathfinder carry:
  detectDiggingStopped removes only its own dig listeners". Retire when
  upstream mineflayer-pathfinder removes only its own listener there.
The work fixture gains `pvp.forceStop`, `pathfinder.getPathFromTo` (a
generator, as installed) and `pathfinder.isMining` and loads `work/combat.js`; the runner's two resume
check tests turn `self_defense` on, since the check now asks only while it
is on.

I1 travel slice (SPEC §7.11 REQ-TRV-1 … 6, §9.4 REQ-OBT-11; DECISIONS
2026-11-13 (evening) "Travel after the live trials"; design
`runtime/diagnostics/i1-build/travel/recommended-design.md` r4).
Why: a fight or `unstuck` that cut a walk sent the AUTO MESSAGE, so the
model spent a call to re-send the walk (or did not), and a re-send from
`moveAway`'s spot walked back into the same cave trap; a planning timeout
ended a long walk; a task that dug down with a full bag could not drop.
Our own new files are `work/travel.js` (`Travel`, the walk keeper: the
in-call restart loop, the cutter, the drops, the cap, the stuck rule, the
alert; the constants `WALK_LABELS`, `RESTART_AFTER`, `TRAVEL`) and
`work/climb.js` (`climbTarget`, `climbOut`, `CLIMB`; `passable` and
`LIQUIDS` moved here from `work/inventory.js`). In our own files:
`work.travel.resume_max` in `work/config.js`; `Travel` built in `Work.init`,
the `guardActions` wrap's `start` (records `work.lastRun`) and the hand-off
of a kept walk, `isUpkeep`, `isQuietAction` reading `travel.holds`, the
`!endGoal` drop and the fixed "OK, I'll leave them." reply in
`work/index.js`; the climb to drop in `dropItems` (`CLIMBS.task`,
`INVENTORY.climbMs`) in `work/inventory.js`; `climb` for `needsFreeSlots`
steps and the `junk_drops` give-back (at most `INVENTORY.maxReruns` per step,
`junk_givebacks`) in `work/runner.js`; the give step's
fast failure on a `false` result in `work/steps/give.js`.
Two upstream carries:
- `agent/library/skills.js` (grown carry):
  - `goToGoal(bot, goal, configure = null, { retry = true } = {})` retries a
    pathfinder `Timeout` once when `retry` is set and `bot.interrupt_code` is
    not, logging `[travel] path planning ran out of think time; one retry`;
    a second Timeout or any other error is thrown as before; the door
    interval is cleared in a `finally`. Why: the owner's "one automatic
    retry" (a long walk's plan ran out of think time in P19). Reapply check:
    `work-travel.test.mjs` "REQ-TRV-4: goToGoal retries a planning Timeout
    once …". Retire when upstream retries a planning timeout.
  - `moveAway` calls `goToGoal(…, null, { retry: false })`. Why: a retry
    could push `unstuck`'s `moveAway` past its 10 s kill watchdog. Same
    check; retire with the retry.
  - `goToPlayer` wraps its `goToGoal` in try/catch: on error it logs
    "Pathfinding stopped: …" and returns false (as `goToPosition` does), on
    success it returns true. Why: a cut `goToPlayer` threw `GoalChanged`
    into the ActionManager's catch, which cancelled a pending task's or
    follow's resume slot. Reapply check: `work-travel.test.mjs` "§3: a cut
    !goToPlayer no longer cancels a pending resume slot …". Retire when upstream's `goToPlayer`
    returns on a pathfinder error.
  - `giveToPlayer` checks both `goToPlayer` results and, on `false`, logs
    "Failed to give … could not reach them." and returns false before any
    toss. Why: with the catch above an unreachable player would get the items
    tossed where she stands. Reapply check: `work-travel.test.mjs` "§3 (S2):
    giveToPlayer with an unreachable player tosses nothing …". Retire with the
    `goToPlayer` catch.
- `agent/modes.js` (grown carry):
  - `unstuck` clears its 10 s `cleanKill` timer in a `finally` around
    `moveAway`. Why: an interrupted `moveAway` throws, the timer stayed set
    and killed the process 10 s later. Reapply check: `work-travel.test.mjs`
    "§3 (REQ-TRV-3, G1): an interrupted moveAway in unstuck clears its 10 s
    kill timer". Retire when upstream clears the timer on every exit.
  - `execute()` wraps the mode's function: an error is swallowed only while
    `bot.interrupt_code` is set, otherwise thrown as before. Why: an
    interrupted mode action threw into the ActionManager's catch and
    cancelled the pending resume (a follow after `unstuck` or
    `self_preservation`). Reapply check: `work-travel.test.mjs` "§3
    (REQ-TRV-1, S4): an interrupted mode action keeps a pending follow …"
    (the "own error … is still thrown" half was reversed in Reliability 2,
    below). Retire when upstream's interrupted mode actions return normally.
The kept walk's quiet check needs no change in `modes.js`: `should_reprompt`
already asks `agent.work?.isQuietAction`.

Reliability 1 (SPEC §7.11 REQ-TRV-2, §9.4 REQ-OBT-11; DECISIONS 2026-11-14
"Walks after sleeping; reliability before S3"). Why: after a near-death flee
a cut walk restarts only once it is safe, after the fire, lava and
falling-sand moves at once; split stacks merge before anything is dropped.
In our own files: the merges (`planMerges`, `mergeStill`, `mergeTook`, the
cursor put back after a failed merge, `slotLayout`) in `work/inventory.js`;
the merge-only give-back and the slot-layout line in `work/runner.js`; the
safety wait and the bed wait (`onNearDeath`, `safeThen`, `untilSafe`,
`bedStands`) in `work/travel.js`; the hold when the bag is back as before a
merge (`mergedFrom`) in `work/inventory.js`; `work.travel.safe_*` in `work/config.js`.
One upstream carry:
- `agent/modes.js` (grown carry): `self_preservation`'s near-death branch
  ("I'm dying!", its `moveAway(20)`) calls `agent.work?.travel?.onNearDeath()`
  right before its `execute`. Why: only that flee starts the safety wait;
  the mode's other branches (fire, lava, falling sand) share its label, so
  the label alone cannot tell them apart. Reapply check:
  `work-travel.test.mjs` "fix wave 1, S1 and D-B1: a hostile that chases her
  through a real near-death flee …" (fails without the line). Retire when
  upstream tells which branch a mode action ran.

Reliability 2, the I1 audit's fixes (ledger `docs/audits/i1_audit.md`; SPEC
§6.6 REQ-REC-11, REQ-REC-7, §7.2 REQ-RES-16, §9.3 REQ-OBT-9, §11.9 REQ-CLR-7,
§15.1 REQ-CHAT-1; DECISIONS 2026-11-14 "The I1 audit's fixes").
Why: on the one backend 61 of 132 decisions waited behind a memory summary
(33.5 s against 14.2 s), and summaries spent about three quarters of their
tokens on reasoning; the code's own lines brought summaries forward; and the
audit's smaller defects (below).
In our own files: `work.request_params` (`work/config.js`) and its merge into
the request body (`models/openai_tools.js`, `kind_params`); the one
empty-block test `isEmptyBlock` (`work/protect.js`) used by `climb.js`,
`sleep.js`, `dig.js`, `tidy.js`, `ledger.js` and the clear step's stand cell,
and the soft refusal's cause (`steps/clear.js`); `Ledger.placedSince` and
obtain's gain (`steps/obtain.js`); no persisted automatic recipe choice
(`steps/obtain.js` `graph`, the `resolve.js` comment); the no-dig short cut in
the `safeToBreak` patch and the start-up lock `lockBot`, `isLockedBot` (`work/protect.js`);
the give step's paused `unstuck` (`steps/give.js`); the stall rule's hold
(settled at an owner action's start and end, in the `guardActions` wrap) and
unrounded sum, `deliver`'s `code` option, the code-line re-posts and
`codeResult`/`isCodeResult` (`work/index.js`); the tidy line as a code line,
also when handed back (`work/tidy.js`); the summary's reasoning budget in the
`request_params` default and `summary_timeout_s` with its top-level check
(`work/config.js`); the task commands' lines through
`deliver` (`work/commands.js`).
Six upstream carries:
- `agent/history.js` (grown carry):
  - decisions first (I1-1): `startSummary` starts nothing while
    `agent.prompter.decisions` is above 0; `summarizePending` waits one
    macrotask (`setImmediate`) before its first request, so the decision
    `handleMessage` sends right after the crossing line registers first; each
    summary run has an `AbortController` (`summary_controller`), whose signal
    reaches the request; `yieldSummary()` aborts it; an aborted run publishes
    nothing, keeps every turn, logs "Memory summary yielded to a decision; it
    runs again after it." and calls `startSummary` again (which the decision
    gate holds until the prompter restarts it). The bound (fix wave 1):
    `summaryOverdue()` (`max_messages` + `summary_chunk_size` countable
    turns); an overdue summary starts beside a decision, `yieldSummary()`
    returns it instead of aborting it, and with a decision in flight or
    waiting the loop stops after one chunk (fix wave 2; a 95-turn backlog
    drained 16 summaries before the decision). Why: back-to-back query
    decisions aborted every summary (history 15 → 95 turns over 40
    iterations, Sol's probe). The carried invariants hold:
    one summary in flight, the pending evidence visible until a valid
    publication, ordered prefix removal and archive, invalid and error
    outputs retained, `clear`/`load` invalidating late results.
  - code lines (I1-5): `add(name, content, { code })` marks a turn `code`;
    `countable()` counts the others toward `max_messages`; `chunkEnd()` takes
    `summary_chunk_size` countable turns (then the assistant turns after them,
    upstream's rule); the summariser gets the chunk without its code lines,
    which leave history with it; `getHistory()` sends only `role` and
    `content`, so the flag never reaches a provider. A `memory.json` turn
    with the flag loads as a code line; one without it as before.
  Reapply check: `work-s0.test.mjs` "I1-1: …" (three tests) and "I1-1 fix
  wave 1: 40 query iterations back to back keep history bounded …", and
  `work-record.test.mjs` "I1-5: code lines are visible to the model, …".
  Retire when upstream schedules summaries around decisions and can keep
  lines out of its summary.
- `models/prompter.js` (grown carry): `decisions`, counted from
  `promptConvo`'s entry to its return; entry calls
  `agent.history.yieldSummary()` and waits for each overdue summary it
  returns (fix wave 1), at most `work.summary_timeout_s` in all, and returns
  '' with no request when the stop epoch or the newest entry changed during
  that wait (fix wave 2); the entry counter is also checked wherever
  `promptConvoTurn` checked `most_recent_msg_time` (`stale`), so an older
  response is dropped once a newer turn entered, and after a wait the
  history is read again (final ruling, build2 r3); the last return calls
  `agent.history.startSummary()` (I1-1). `promptMemSaving(to_summarize,
  signal)` checks the signal after the cooldown and after the prompt build
  and passes it to the request; an abort puts `last_prompt_time` back at
  once (an `abort` listener), so an aborted summary sets no cooldown (fix
  wave 1); the request has `maxRetries: 0`, `timeout` and an
  `AbortSignal.timeout` of `work.summary_timeout_s` (fix wave 2: the SDK's
  timeout stops at the headers, its retries tripled the wait); after a cut
  the next deadline doubles, capped by `work.model_timeout_s`, and resets
  once one completes (`summaryRequestMs`, final ruling).
  `requestOptions(kind)` adds `kind_params`,
  `work.request_params[kind]` when the profile (or the default) sets one
  (I1-2). Reapply check: `work-s0.test.mjs` "I1-1: …", "I1-1 fix wave 1: an
  aborted summary sets no cooldown …", the three "I1-1 fix wave 2: …" tests,
  the three "final ruling: …" tests and "I1-2: a summary request carries
  work.request_params.summary …". Retire with the history
  carry above; `kind_params` when the I2 provider sends per-kind params.
- `models/gpt.js` (grown carry): a `finish_reason` of `length` throws
  "Reply cut at max_tokens" instead of "Context length exceeded", so the
  shorter-context retry (which re-sent a reasoning run cut at `max_tokens`
  up to about 15 times, one turn fewer each) runs only on a real
  `context_length_exceeded` error; the cut call ends with the stand-in reply
  (I1-15). Reapply check: `work-s0.test.mjs` "I1-15: a reply cut at
  max_tokens …" and "gpt.js's shorter-context retry (a
  context_length_exceeded error) …". Retire when upstream tells a cut reply
  from a context overflow.
- `agent/agent.js` (grown carry):
  - `startWork(init_message)`, called where `startEvents` built `this.work`:
    a throw in `Work.init` is logged, the half-built instance disposed, every
    block protected in its place (`lockBot` from `work/protect.js`, fix wave
    1), `this.work` left null and the owner told once (`WORK_FAILED`,
    `alert`); she stays up with no tasks and no digging (I1-14). Why: the
    spawn handler's catch exits 0, which the process manager never restarts,
    and a non-zero exit there would fall under its 10 s rule; without the
    lock her modes and generated code could dig the owner's builds. Reapply
    check: `work-record.test.mjs` "I1-14: a throw in the task layer's start-up
    keeps her up without it: …, every block protected, …". Retire with the
    task layer.
  - the command loop's write of a command result passes `{ code:
    this.work?.isCodeResult?.(execute_res) }`, so a worded `!tidy`'s line
    handed back to the model stays a code line (I1-5, fix wave 1, Sol S3).
    Reapply check: `work-tidy.test.mjs` "quiet: the owner's raw !tidy is
    answered … (G2)". Retire with the history carry.
  - code lines (I1-5): the behaviour log, `cleanKill`'s line, the restart
    line added when a self-prompt is loaded, and `handleMessage`'s own add of
    the restart message (`RESTART_MESSAGE` from `work/index.js`) pass
    `{ code: true }`. Reapply check: `work-record.test.mjs` "I1-5: agent.js
    writes the behaviour log, the restart line and cleanKill's line as code
    lines …". Retire with the history carry.
- `agent/modes.js` (grown carry): `execute()` logs a mode function's own
  error ("Mode <name> failed: …") and swallows it, as it already did for an
  interrupted one, when the action it cut is the task run (`action:task`), so
  it never reaches the ActionManager's catch, which cancelled the task's
  resume slot (I1-9). Any other cut rethrows as upstream (fix wave 1: that
  cancel is the only stop for a follow resumed into a failing `unstuck`).
  Reapply check: `work-travel.test.mjs` "I1-9: unstuck failing on a task run
  is logged and keeps the task's resume …" and "I1-9 fix wave 1: unstuck
  failing on a follow is thrown as upstream …". Retire when upstream keeps a
  pending resume over a failed mode action.
- `agent/library/skills.js` (grown carry): `pickupNearbyItems` passes
  `m => { m.canDig = false; }` as `goToGoal`'s `configure` and drops its
  own `setMovements`, which `goToGoal` replaced, so the chase never dug
  (I1-12). Reapply check: `work-resolve.test.mjs` "I1-12: a
  pickupNearbyItems chase walks with canDig false". Retire when upstream's
  pickup walk keeps its movements. `placeBlock` refuses any target that is
  not empty by `isEmptyBlock` (air, cave air, void air) while
  `isLockedBot(bot)` (the start-up lock, I1-14 fix wave 2 and the final
  ruling), so a plant, snow or water is not replaced either. Reapply check:
  `work-protect.test.mjs` "I1-14 fix wave 2: under lockBot placeBlock
  refuses to replace short grass, snow or a fern …". Retire with the task
  layer.

I1 pre-test fixes (audit `docs/audits/pretest_audit.md`, PT-n; DECISIONS
2026-12-22 "The pre-test audit's fixes"). In our own files (`src/agent/work/`,
`models/openai_tools.js`, `operator/`): the goods record and the planner's
floors (PT-1), the resume after "none reachable" (PT-6), the wider-search advice
(PT-11), the called-away pause and its line,
also for a follow (PT-18), the steps named in the start and done
lines (PT-19), `outcome.failed` (PT-7), the fuller `requests.jsonl` line and the
times in the component logs (PT-13), `live.mjs start` (PT-12). Upstream carries:
- `utils/text.js` `strictFormat` (new carry): works on copies and a fresh filler
  turn, never on the caller's turns. Why: merging in place repeated a turn at
  every further pass over the same turns (an outage retry, the shorter-context
  retry) (PT-4). Reapply check: `work-s0.test.mjs` "PT-4 …". Retire when
  upstream's stops mutating its input.
- `models/gpt.js` (grown carry): on the `url` path the turns are formatted once,
  with no `***` appended, and `stop` is sent only when the caller or the
  profile's params name one, so the model-name test ("o1", "o3", "5") is gone; the
  Responses path keeps its marker. Why: `***` in code or markdown cut replies, and
  a model's name decided whether it did (PT-4, PT-5). A reply with no text but
  native `tool_calls` comes back as `<tool_call>…</tool_call>` text (PT-8).
  Reapply check: `work-s0.test.mjs` "PT-4 …", "PT-5 …", "PT-8 …". Retire when
  upstream drops the marker, and the last part when the I2 tool path lands.
- `models/_model_map.js` (new carry): the local→ollama fold applies only to
  `api: "local"`, or with no `api` named. Why: a served model whose name holds
  "local" was sent to ollama (PT-5). Reapply check: `work-s0.test.mjs` "PT-5 …".
  Retire when upstream drops the fold.
- `models/prompter.js` (grown carry): after an outage wait the retry sends the
  history as it is then (PT-4); a decision whose `outcome.failed` is set returns
  no reply and tells the owner once per cause (PT-7). Reapply check:
  `work-outage.test.mjs` "PT-4 …", "PT-7 …". Retire with the outage carry.
- `agent/history.js` (grown carry): `<tool_call>` text is no memory summary.
  Reapply check: `work-s0.test.mjs` "PT-8 …". Retire with the `gpt.js` part.
- `agent/commands/index.js` (grown carry): `matchCommand` passes over a command
  named without its arguments only for a later one with its arguments, or
  `!stop`, and lets nothing but `!stop` replace a malformed call (PT-9);
  `commandSlip` gives the hint for a call that cannot run; a wrapped command
  without arguments stays a mention (PT-8). Reapply check:
  `action-reporting.test.mjs` "PT-9: …", "D1: …", "PT-8: …". Retire when the I2 tools
  replace the text commands.
- `agent/agent.js` (grown carry): `handleMessage` hands a slip back whole with
  its hint, unseen by the owner, and ends the turn with one alert after three
  replies in a row that ran no command (PT-8); the death message has a catch
  (PT-27 A-17), and the death place its dimension (PT-10). Reapply check:
  `action-reporting.test.mjs` "PT-8: …", `work-record.test.mjs` "A-17, PT-10:
  …". Retire as above; the catch when upstream awaits its turns.
- `agent/modes.js` (grown carry): a catch on the un-awaited AUTO MESSAGE turn.
  Reapply check: `work-travel.test.mjs` "A-17: …". Retire as above.
- `agent/memory_bank.js` (new carry), with `!rememberHere`,
  `!goToRememberedPlace` (`commands/actions.js`) and `!stats`
  (`commands/queries.js`): SPEC §10.7 REQ-FIND-17 (PT-10). Why: the places were
  lost at every restart. `getJson` and `loadJson`, which nothing called, are
  gone. Reapply check: `session.test.mjs` "PT-10: …", `work-travel.test.mjs`
  "PT-10: …". Retire when upstream persists its places with the dimension.
- `commands/queries.js` `!searchWiki` (new carry): at most 4,000 characters and a
  note when cut (PT-20). Why: a whole page stayed in every later prompt. Reapply
  check: `action-reporting.test.mjs` "PT-20: …". Retire when upstream bounds it.
- `agent/library/skills.js` (grown carry): `collectBlocksOf` goes on until `num`
  blocks are collected, at most three tries more (PT-21); `goToPlayer` and
  `giveToPlayer` answer an unknown name instead of throwing (PT-27 B-6). Reapply
  check: `work-collect.test.mjs` "PT-21: …", "B-6: …". Retire when upstream does.
- `agent/connection_handler.js` (new carry): the raw disconnect reason goes to the
  console, since the short message can name another cause (PT-27 C-9). Reapply
  check: `session.test.mjs` "C-9: …". Retire when upstream logs it.
- `process/agent_process.js` (new carry): an exit within 10 s is retried with a
  delay (10 s doubling to 60 s, 10 in a row), and every start, stop and forced
  restart takes a new intent that a waiting retry or restart checks. Why: one
  failed login left her offline, and a Stop after a forced restart started her
  again (PT-12). Reapply check: `session.test.mjs` "PT-12: …". Retire when
  upstream retries and its stop is final.
- `mindcraft/mindserver.js` (new carry): `set-agent-settings`, `restart-agent`
  and `start-agent` share `restartAgent` (ask a connected agent, start one that
  is not running, never SIGINT a live one). Why: a restart of a dead agent went
  nowhere, and Start on a live one was a clean stop (PT-12). Reapply check:
  `session.test.mjs` "PT-12: set, restart and start …". Retire as above.
