# macOS `.pkg` packaging

TaskMesh now includes a first-pass macOS package scaffold so the product can move
toward a normal Mac installer flow.

## What exists now

- `scripts/build-macos-pkg.sh`
- a package payload template under `connector/packaging/macos/templates/`
- a `postinstall` script under `connector/packaging/macos/scripts/`
- a download route that prefers `TaskMesh-Connector-macos.pkg` when present

## What the package does

The generated package currently:

- installs `taskmesh-connector` to `/usr/local/libexec/taskmesh/taskmesh-connector`
- installs a LaunchAgent plist to `/Library/LaunchAgents/com.taskmesh.connector.plist`
- configures `BACKEND_URL` in that plist at build time
- tries to bootstrap the LaunchAgent for the current console user in `postinstall`

## Build it locally

Run these from the repo root on a Mac:

```bash
./scripts/build-connector-release.sh
BACKEND_URL="http://localhost:3000" ./scripts/build-macos-pkg.sh
```

That writes:

```bash
public/releases/connector/v0.1.0/TaskMesh-Connector-macos.pkg
```

Once that file exists, the app download route at `/api/download/package?platform=macos`
will serve the package instead of the preview helper installer.

## Still needed for production

- sign with Apple Developer ID Installer
- notarize with `notarytool`
- staple the notarization ticket
- decide whether to keep LaunchAgent-at-login or move to an app-bundle wrapper
- add a branded success screen and uninstall flow

The hosted shell installer at `/install/macos.sh` remains the development and
fallback path until signing and notarization are in place.
