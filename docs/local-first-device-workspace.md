# TaskMesh Local-First Device Workspace

This document defines the first migration step away from server-owned workspace data and toward a device-owned TaskMesh workspace.

## Goal

Move TaskMesh toward this model:

- backend keeps auth, pairing, routing, and minimal presence
- connected device keeps the real workspace state
- website hydrates from device snapshots when the device is online

## Phase 1 Implemented Foundation

The connector now creates a local workspace directory next to its credential file and writes initial structured state there.

Current local workspace structure:

```text
<taskmesh app data>/
  credentials.json
  workspace/
    workspace-state.json
    activity/
      actions.jsonl
    snapshots/
      dashboard.json
      activity.json
    artifacts/
    logs/
```

## Current Files

### `workspace-state.json`

Stores lightweight device-owned state:

- `deviceId`
- `connectorVersion`
- `backendUrl`
- `deviceName`
- `platform`
- `architecture`
- `lastHeartbeatAt`
- `lastActionPollAt`
- `lastWorkspaceWriteAt`

### `activity/actions.jsonl`

Append-only local action history.

Each record stores:

- `id`
- `runId`
- `toolCallId`
- `toolName`
- `status`
- `outputSummary`
- `rawOutput`
- `occurredAt`

### `snapshots/dashboard.json`

Compact website-facing summary:

- connection status
- device identity
- connector version
- platform / architecture
- last heartbeat
- last action summary

### `snapshots/activity.json`

Compact website-facing activity feed:

- generated time
- recent actions

## Why This Matters

This is the first step toward removing server dependence for rich workspace state.

Instead of treating the backend as the source of truth for everything, the connector now has a real local place to persist:

- device runtime state
- action history
- precomputed summaries for the UI

## What Comes Next

### Phase 2

Move richer workspace state local:

- chats
- runs
- approvals
- local provider settings
- local memory metadata

Recommended implementation:

- `SQLite` for structured records
- `artifacts/` for generated files, code, screenshots, exports
- `snapshots/` for web hydration payloads

### Phase 3

Add device snapshot loading to the web app:

- empty dashboard before device connection
- select-device workspace once device is online
- chat/activity/dashboard hydrate from device snapshots

### Phase 4

Shrink backend state:

- keep auth
- keep device linking
- keep routing/presence
- remove rich workspace ownership from backend

## Design Principle

TaskMesh should become:

- web-first in control surface
- local-first in workspace data
- user-owned in model billing and sensitive state

That means the real workspace lives on the user's computer, and the website becomes the secure remote window into it.
