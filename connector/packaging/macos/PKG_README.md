# macOS `.pkg` (signed / notarized) — later step

The hosted **one-liner installer** (`/install/macos.sh`) is the fast path for development and early users.

For a consumer-grade Mac install, ship a **signed and notarized** package that:

- installs `taskmesh-connector` under `/usr/local/libexec/taskmesh/` (or an app bundle)
- installs a **LaunchAgent** plist under `/Library/LaunchAgents/` (system) or guides the user to a **LaunchAgent** in `~/Library/LaunchAgents/` (per-user)
- runs `taskmesh-connector` with `BACKEND_URL` and `PAIRING_MODE` from a small config file the installer writes

Typical build tools on macOS:

- `pkgbuild` + `productbuild` to assemble the `.pkg`
- Apple Developer ID signing + `notarytool` for Gatekeeper

This repo keeps those steps out of CI until you have signing certificates.
