# OpenClaw Capability Matrix For TaskMesh

This is the master checklist for making `TaskMesh` feel like `OpenClaw` and then go beyond it for the personal-computer use case.

Use this document as the source of truth for:

- what `OpenClaw` can broadly do
- what the `TaskMesh` equivalent should be
- what already exists
- what still needs to be built for parity
- what should be intentionally different because `TaskMesh` is web-first and account/device-centric

## Status Key

- `Done`: implemented in TaskMesh now
- `Partial`: some foundation exists, but not enough for real parity
- `Missing`: not meaningfully implemented yet
- `Intentional difference`: TaskMesh should not copy OpenClaw exactly here

## 1. Core Control Plane

### 1.1 Central control surface

- OpenClaw capability: one operational control UI for config, sessions, tools, and runtime state
- TaskMesh equivalent: the web dashboard as the single control center
- Status: `Done`
- Notes:
  - TaskMesh already has a central workspace with dashboard, chat, devices, permissions, activity, and integrations
  - This is one of the strongest existing alignments

### 1.2 Source of truth for routing and state

- OpenClaw capability: gateway is the source of truth for session routing, policy, tools, and runtime
- TaskMesh equivalent: web app plus database as source of truth for account, device, provider, approvals, activity, and runs
- Status: `Partial`
- What still matters:
  - make run state more explicit
  - track per-step execution state in a more queryable way
  - surface run ownership by chat and device more clearly

### 1.3 Install and onboarding flow

- OpenClaw capability: guided onboarding for runtime, model, daemon, channels, and policy
- TaskMesh equivalent: account, device, provider, permissions, chat onboarding
- Status: `Done`
- Notes:
  - TaskMesh already has the right shape here
  - TaskMesh is intentionally more consumer-facing

## 2. Session And Routing Model

### 2.1 Persistent sessions

- OpenClaw capability: persistent sessions across channels, senders, and threads
- TaskMesh equivalent: saved chat sessions tied to a user account
- Status: `Done`

### 2.2 Explicit target routing

- OpenClaw capability: route by sender, channel, thread, group, workspace, agent
- TaskMesh equivalent: route by account, chat session, selected device, provider, and eventually automation
- Status: `Partial`
- Missing for parity:
  - first-class run timeline per chat
  - clearer active tool-step state
  - more formal routing model for future automations and multi-device orchestration

### 2.3 Multi-session isolation

- OpenClaw capability: strong isolation between conversations and execution contexts
- TaskMesh equivalent: each chat session should own its own runs, tool steps, and active target
- Status: `Partial`
- Missing for parity:
  - stronger step history tied to one session
  - better visibility into unfinished runs
  - cleaner handling of stale device swaps mid-session

## 3. Tool Runtime

### 3.1 Typed tools

- OpenClaw capability: tools are typed capabilities, not just raw prompts
- TaskMesh equivalent: typed file tools, session/device status tools, shell tool
- Status: `Done`
- Current TaskMesh tools:
  - `session_status`
  - `device_status`
  - `list_directory`
  - `read_file`
  - `write_file`
  - `append_file`
  - `replace_file`
  - `shell`

### 3.2 Model-driven tool selection

- OpenClaw capability: model selects tools based on typed interfaces
- TaskMesh equivalent: Anthropic chooses tools in a bounded loop
- Status: `Done`

### 3.3 Multi-step tool runs

- OpenClaw capability: model can chain multiple tool steps before answering
- TaskMesh equivalent: bounded multi-step run loop with reinjected tool results
- Status: `Done`
- Remaining polish:
  - step-by-step UI timeline
  - stronger repetition detection
  - retry controls

### 3.4 Broad shell execution

- OpenClaw capability: runtime-level shell or command execution under policy
- TaskMesh equivalent: connector shell execution as a high-power tool
- Status: `Done`
- Remaining hardening:
  - safer allowlist mode
  - better shell result normalization
  - streaming output for long-running commands
  - interrupt or cancel support

### 3.5 File system operations

- OpenClaw capability: filesystem interaction as first-class tool category
- TaskMesh equivalent: read/list/write/append/replace in approved scopes
- Status: `Done`
- Missing for fuller parity:
  - delete/move/rename/copy
  - directory create/remove
  - file search by name/content
  - stat/metadata tool
  - large-file chunking

### 3.6 Runtime introspection

- OpenClaw capability: inspect runtime/tool availability and environment
- TaskMesh equivalent: capability snapshot, device status, supported tools, connector diagnostics
- Status: `Partial`
- Missing for parity:
  - richer capability advertisement
  - OS-specific execution affordances
  - versioned capability contracts

## 4. Permission And Policy Model

### 4.1 Named tool profiles

- OpenClaw capability: profiles like `minimal`, `coding`, `messaging`, `full`
- TaskMesh equivalent: named permission presets like `Safe`, `Coding`, `Power user`
- Status: `Done`
- Missing for parity:
  - save custom named profiles
  - account-level defaults
  - assign preset per chat or per automation

### 4.2 Per-category policy

- OpenClaw capability: categories like runtime, fs, web, ui, messaging
- TaskMesh equivalent: file system, shell/runtime, browser automation, future app integrations
- Status: `Partial`
- Missing for parity:
  - make category model explicit in stored policy
  - policy by group instead of only booleans
  - clearer category UI and enforcement model

### 4.3 Allow vs ask vs disabled

- OpenClaw capability: readable allow/deny/ask policy
- TaskMesh equivalent: shell mode plus approval toggles
- Status: `Partial`
- Missing for parity:
  - consistent mode model across every tool class
  - per-tool policy storage
  - provider-specific restrictions

### 4.4 Scope-limited access

- OpenClaw capability: restricted tool scopes and policy overlays
- TaskMesh equivalent: approved read scopes and approval-gated writes
- Status: `Done`
- Missing for parity:
  - custom folder scopes
  - write scopes separate from read scopes
  - shell working-directory restrictions
  - network policy restrictions

## 5. Approval And Audit

### 5.1 Approval queue

- OpenClaw capability: risky actions pause for explicit approval
- TaskMesh equivalent: activity approval queue
- Status: `Done`

### 5.2 Exact action preview

- OpenClaw capability: clear preview of what the tool is about to do
- TaskMesh equivalent: command preview and file content preview in approvals
- Status: `Done`
- Missing for parity:
  - diff preview for replace operations
  - path preview beyond just filename
  - better explanation of why the model chose the tool

### 5.3 Full audit trail

- OpenClaw capability: readable system history for actions and approvals
- TaskMesh equivalent: activity feed plus structured device snapshots
- Status: `Partial`
- Missing for parity:
  - group all steps under one run
  - searchable audit history
  - exportable run transcripts
  - exact before/after state for file mutations

## 6. Device And Node Model

### 6.1 Managed execution node

- OpenClaw capability: nodes as execution surfaces
- TaskMesh equivalent: paired connector running on the user computer
- Status: `Done`

### 6.2 Multiple devices

- OpenClaw capability: multiple nodes and surfaces
- TaskMesh equivalent: multiple paired computers per account
- Status: `Done`

### 6.3 Dynamic capabilities per node

- OpenClaw capability: nodes advertise capabilities
- TaskMesh equivalent: connector heartbeat reports supported tools and diagnostics
- Status: `Partial`
- Missing for parity:
  - capability negotiation
  - version compatibility checks
  - richer node health metadata

### 6.4 Mobile or remote node surfaces

- OpenClaw capability: broader node and surface model
- TaskMesh equivalent: future phone/browser/remote agents
- Status: `Missing`

## 7. Browser And UI Automation

### 7.1 Browser automation tools

- OpenClaw capability: browser tools are first-class
- TaskMesh equivalent: browser automation as a permissioned runtime class
- Status: `Partial`
- What exists:
  - policy placeholder in permissions
- Missing for parity:
  - actual connector/browser tool runtime
  - DOM navigation/action tools
  - browser session/state handling
  - approval model for browser actions

### 7.2 Visual/UI interaction

- OpenClaw capability: UI-facing tooling surfaces
- TaskMesh equivalent: future desktop/browser interaction tools
- Status: `Missing`

## 8. Channels And Integrations

### 8.1 Multi-channel inbound messaging

- OpenClaw capability: channels like WhatsApp, Telegram, Discord, iMessage, and others
- TaskMesh equivalent: inbound messaging surfaces beyond the web app
- Status: `Intentional difference`
- Notes:
  - TaskMesh does not need to copy OpenClaw’s channel-first product strategy for v1
  - If added later, it should be secondary to the main web workspace

### 8.2 External app integrations

- OpenClaw capability: broad integration surface
- TaskMesh equivalent: future app connectors like email, calendar, notes, cloud drives, project tools
- Status: `Missing`

### 8.3 Provider plurality

- OpenClaw capability: broader model/provider support
- TaskMesh equivalent: Anthropic first, more providers later
- Status: `Partial`
- What exists:
  - provider connection model
  - Anthropic working path
- Missing for parity:
  - OpenAI
  - Gemini
  - provider-aware tool policy overlays

## 9. Memory And Automation

### 9.1 Memory layer

- OpenClaw capability: memory and session continuity concepts
- TaskMesh equivalent: account-level memory store
- Status: `Partial`
- What exists:
  - `MemoryItem` model scaffold
- Missing for parity:
  - memory write/read pipeline
  - retrieval into agent runs
  - memory controls in UI

### 9.2 Scheduled or background jobs

- OpenClaw capability: cron and agent automation
- TaskMesh equivalent: scheduled jobs against devices or prompts
- Status: `Partial`
- What exists:
  - `AutomationJob` model scaffold
- Missing for parity:
  - scheduler runtime
  - recurring task UI
  - approval policy for scheduled actions

### 9.3 Background long-running work

- OpenClaw capability: daemon/gateway style long-lived operations
- TaskMesh equivalent: connector heartbeat and future persistent run workers
- Status: `Partial`
- Missing for parity:
  - resumable jobs
  - cancellation
  - progress reporting

## 10. Observability And Operations

### 10.1 Runtime health

- OpenClaw capability: operator-visible runtime health
- TaskMesh equivalent: device state, heartbeat freshness, connector diagnostics
- Status: `Done`

### 10.2 Run-step observability

- OpenClaw capability: you can understand what the system is currently doing
- TaskMesh equivalent: run/step timeline in chat and activity
- Status: `Partial`
- Missing for parity:
  - per-step status rail in chat
  - currently-running tool indicator
  - exact queued/running/completed step timeline

### 10.3 Failure diagnostics

- OpenClaw capability: diagnose why something failed
- TaskMesh equivalent: capability snapshot, error summaries, stale device guidance
- Status: `Partial`
- Missing for parity:
  - richer connector stderr capture
  - better action failure classification
  - one-click recovery suggestions per failure type

## 11. Security And Trust Boundaries

### 11.1 Authenticated operator boundary

- OpenClaw capability: explicit operator and gateway boundary
- TaskMesh equivalent: authenticated account plus paired device plus provider plus permissions
- Status: `Done`

### 11.2 Sender/channel gating

- OpenClaw capability: allow or deny who can reach the agent based on sender/channel rules
- TaskMesh equivalent: not required for the core web-first product
- Status: `Intentional difference`

### 11.3 Strong high-risk gating

- OpenClaw capability: risky capabilities are policy-controlled
- TaskMesh equivalent: shell/file approval model
- Status: `Done`
- Missing for parity:
  - broader destructive action classes
  - network and browser gating
  - optional step-up confirmations for especially risky commands

## 12. TaskMesh “Beyond OpenClaw” Targets

These are the places where TaskMesh should not just copy OpenClaw, but beat it for this use case.

- better install/link/reconnect UX
- clearer consumer-friendly trust explanations
- cleaner account-linked device model
- richer chat-device-provider routing visibility
- better file and shell approval UX in plain language
- more polished runtime status inside chat
- stronger personal-computer workflow focus instead of generic gateway complexity

## 13. Parity Summary

### Already strong

- central web control plane
- device-based execution node
- typed local tools
- Anthropic-driven tool selection
- multi-step tool loop
- approval queue
- shell as a first-class high-power tool
- multi-device support

### Partially there

- formal routing model
- tool policy depth
- browser automation
- audit richness
- node capability advertisement
- memory
- automation jobs
- runtime observability
- provider breadth

### Still missing

- real browser automation runtime
- broad app integrations
- custom named profiles and policy overlays
- richer filesystem tool surface
- memory retrieval runtime
- scheduled/background execution system
- cancellable long-running runs
- exportable run transcripts
- visual UI automation

## 14. Practical Build Order

If the goal is "everything meaningful OpenClaw can do that fits TaskMesh", the best order is:

1. Deepen filesystem tools and approval previews.
2. Add true run-step timeline and live runtime observability in chat.
3. Expand policy from booleans into per-category and per-tool rules.
4. Add browser automation as the next major runtime class.
5. Add memory retrieval and writeback.
6. Add automation jobs and scheduling.
7. Add app integrations.
8. Revisit broader inbound channels only if they still fit the product.

## 15. Definition Of “We Have OpenClaw-Level Capability”

TaskMesh should count as OpenClaw-level for this product direction when:

- the model can plan and complete multi-step runs across file, shell, browser, and status tools
- the user can understand the exact active device, run, step, and approval state
- policies are explicit, named, and composable
- audit trails are detailed enough to trust
- connector capabilities are dynamic rather than assumed
- memory and scheduled automation are first-class
- the experience still feels simpler and more polished than a gateway-operator product

## 16. OpenClaw Risk Checklist

This section is the inverse checklist: the common reasons people dislike or distrust OpenClaw, and how `TaskMesh` should avoid those same failures.

### 16.1 Unpredictable autonomy

- Reported OpenClaw problem:
  - loops too much
  - reinterprets goals mid-task
  - calls tools unnecessarily
- TaskMesh rule:
  - keep bounded runs with strict max-step limits
  - prefer the least powerful tool first
  - show the active run and current step clearly
  - add repetition detection and stop conditions before expanding autonomy further
- Current status: `Partial`

### 16.2 Quiet failure and false confidence

- Reported OpenClaw problem:
  - says tasks are done when results are partial, flawed, or unverified
- TaskMesh rule:
  - never mark an action complete without real connector/tool evidence
  - distinguish `queued`, `awaiting approval`, `running`, `completed`, `failed`
  - make the assistant explicitly say when it is waiting rather than pretending success
  - require validation steps for sensitive workflows
- Current status: `Partial`

### 16.3 Over-permissioned by default

- Reported OpenClaw problem:
  - users grant broad access just to make it work
- TaskMesh rule:
  - safe defaults first
  - explicit per-device policy
  - approval-first shell and file mutation behavior
  - clear scope boundaries in plain language
- Current status: `Partial`
- Remaining gaps:
  - custom scopes
  - clearer destructive classes
  - stronger default restrictions for future browser and integration tools

### 16.4 Weak sandboxing and oversized blast radius

- Reported OpenClaw problem:
  - broad filesystem or runtime power without enough isolation
- TaskMesh rule:
  - no direct model-to-machine path
  - keep TaskMesh as policy gate
  - typed tools wherever possible
  - shell stays visibly high-risk
  - add allowlist and working-directory restrictions before broadening shell further
- Current status: `Partial`

### 16.5 Poor auditability

- Reported OpenClaw problem:
  - hard to tell what the agent actually did during long runs
- TaskMesh rule:
  - every risky action should be visible in approvals and activity
  - every run should be traceable to session, device, provider, and tool steps
  - exact command and file previews should be shown before execution
- Current status: `Partial`
- Remaining gaps:
  - per-step timeline
  - exportable run trace
  - diff-style previews for file replacement

### 16.6 Setup friction

- Reported OpenClaw problem:
  - too much environment and sandbox configuration before usefulness
- TaskMesh rule:
  - preserve install -> link -> permissions -> chat flow
  - keep web-first setup and recovery paths
  - hide operator-style complexity from normal users
- Current status: `Done`

### 16.7 High resource usage and token waste

- Reported OpenClaw problem:
  - too many loops, retries, and verbose reasoning for simple tasks
- TaskMesh rule:
  - keep runs short
  - avoid repeated file reads and unnecessary tool calls
  - prefer typed direct tools over broad shell where possible
  - add cost-aware guards before expanding memory and browser loops
- Current status: `Partial`

### 16.8 Hard debugging

- Reported OpenClaw problem:
  - debugging means guessing at prompts, reasoning, tools, and state at the same time
- TaskMesh rule:
  - make runtime state inspectable
  - preserve structured run/tool records
  - expose connector capability and failure summaries
  - keep the system understandable from the UI, not just from logs
- Current status: `Partial`

### 16.9 “Bigger than reality” product claims

- Reported OpenClaw problem:
  - the use case story sounds broader than what works reliably
- TaskMesh rule:
  - only market capabilities that are actually operational
  - clearly separate:
    - working now
    - preview
    - planned
  - do not imply real-world reliability until visibility, audit, and policy are strong enough
- Current status: `Partial`

## 17. Practical TaskMesh Guardrails

If we want OpenClaw-level power without OpenClaw-level backlash, these guardrails should stay mandatory:

- always-visible device target
- always-visible provider target
- explicit run state instead of silent background “magic”
- approval-first defaults for shell, writes, browser, and integrations
- typed tools before broad shell whenever possible
- no silent success claims without real tool output
- clear distinction between queued, running, approved, blocked, completed, and failed
- readable audit trail for every high-risk action
- consumer-friendly setup without hidden operator traps
