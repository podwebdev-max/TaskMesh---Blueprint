# TaskMesh — Web-first Personal AI Agent Platform

This repository is being built **section-by-section** from the product spec in `cursor_master_instruction_file.md`.

## Prerequisites

- Node.js (LTS recommended) for the web app
- Go (1.22+) for the demo connector (temporary; later we’ll ship a non-dev installer)

## Install

```bash
npm install
```

## Run

```bash
npm run dev
```

Then open `http://localhost:3000`.

## Demo: connect this computer (no auth/DB yet)

1) Build connector binaries (so the website can serve downloads):

```bash
./scripts/build-connector-release.sh
```

2) Run the web app and open `http://localhost:3000/onboarding`.

3) Open the app’s `Downloads` page or onboarding flow. For the current preview build, TaskMesh can generate a small installer helper for macOS or Linux, which then installs the connector in the background and uses **browser pairing** by default.

4) Approve the device in the browser when prompted, then check `http://localhost:3000/devices`.

### Developer quick run (no installer)

```bash
cd connector
BACKEND_URL="http://localhost:3000" PAIRING_MODE="browser" go run ./cmd/taskmesh-connector
```

Pairing code mode:

```bash
BACKEND_URL="http://localhost:3000" PAIRING_MODE="code" PAIRING_CODE="PASTE_CODE" go run ./cmd/taskmesh-connector
```

After a successful pair, credentials are saved under the OS-specific path (see connector logs: `saved credentials:`). The next start skips pairing unless you set `FORCE_PAIRING=1`.

### Linux notes

- **Headless servers** (no browser): use **pairing code** — put `PAIRING_MODE=code` and `PAIRING_CODE=...` in `~/.config/taskmesh/connector.env` before `systemctl --user enable --now`, or run the connector once interactively.
- To run the user service before login on some distros: `sudo loginctl enable-linger $USER`.

Notes:
- This is a **local-first demo mode** using an **in-memory store** (restarts reset state).
- Hosted deploy will use the same flow; `BASE_URL` becomes your production domain. **Signed macOS `.pkg`** replaces `curl | bash` when you are ready (see `connector/packaging/macos/PKG_README.md`).
- The app now includes a `Downloads` page and connector roadmap so the install story is presented as a product flow, not just a developer command.

## What’s implemented so far

See `PROGRESS.md`.

