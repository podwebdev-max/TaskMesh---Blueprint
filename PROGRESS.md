# Progress tracker

This file is the “where we left off” source of truth for building from `cursor_master_instruction_file.md`.

## Phase 1 — Foundation (current)

- [x] Project scaffold files added (no runtime install in this environment)
- [x] App Router route groups: marketing vs app shell
- [x] Navigation shell layout + placeholder sections
- [x] Demo “pair a device” flow (no auth/DB): pairing code → connector register → heartbeat → devices list
- [x] Browser pairing + claim; connector saves credentials for restarts (background-ready)
- [x] Install scripts + macOS LaunchAgent / Linux systemd user unit; release build script → `public/releases/…`
- [x] Onboarding: OS-aware one-liner + optional pairing code
- [x] Prisma + Better Auth foundation files added (`prisma/`, `src/lib/auth.ts`, Prisma client)
- [x] Initial Neon migration completed
- [x] Sign-in / sign-up pages + app-route protection
- [x] Real Anthropic connection persistence for signed-in users
- [x] Real device pairing persistence migration applied
- [x] Onboarding flow pages wired to real state (auth + DB)
- [x] Real chat session + message persistence
- [x] First permission-aware agent action MVP (approved folder listing)
- [x] Downloads page + connector roadmap surfaced in app
- [x] macOS installer completion handoff page
- [ ] Design system primitives (shadcn/ui) + styling polish
- [ ] Auth (email/password or magic link)
- [ ] DB schema (Postgres + Prisma)

## Phase 2 — Providers

- [ ] Provider abstraction (`listModels`, `validateApiKey`, `streamChat`, error normalization)
- [ ] Provider setup UI (OpenAI / Anthropic / Gemini)
- [ ] Key validation + masked storage (encrypted at rest)
- [ ] Default model selection

## Phase 3 — Devices + connector

- [ ] Pairing token flow
- [ ] Connector daemon/service (outbound TLS)
- [ ] Device heartbeat + status in UI

## Phase 4 — Chat runtime

- [x] Sessions + messages persistence
- [ ] Streaming responses
- [ ] Orchestration loop with tool calls (basic)

## Phase 5 — Permissions + approvals

- [ ] Permission profiles per device
- [ ] Approval requests + resolution UX (shell by default)
- [ ] Audit activity logging

## Phase 6 — Dashboard + polish

- [ ] Mission-control dashboard
- [ ] Empty states + suggested prompts

## Phase 7 — Hardening

- [ ] Error handling + reconnection logic
- [ ] Tests + security review pass

