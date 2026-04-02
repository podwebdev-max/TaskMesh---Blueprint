# TaskMesh Connector Roadmap

## Goal

Make the local connector feel like a normal consumer install:

1. Download from the TaskMesh website
2. Open a familiar installer
3. Approve the computer in the browser
4. Let the connector run quietly in the background

The web app remains the control center for device visibility, permissions, provider setup, and chat.

## Current State

### macOS

- Connector binary exists
- Install script exists
- LaunchAgent background service exists
- Browser pairing exists
- Optional code pairing fallback exists
- macOS package build script exists
- macOS signing/notarization path is now scaffolded for manual release use

### Linux

- Connector binary exists
- Install script exists
- systemd user service exists
- Browser pairing exists
- Optional code pairing fallback exists
- Dedicated Linux completion screen exists
- Linux package download route exists with packaged-artifact fallback support
- Linux package scaffold exists for a preferred `.deb` path
- Release checksums/manifest can be published with the connector release

### Windows

- Connector install flow exists
- Browser pairing exists
- Dedicated Windows completion screen exists
- Windows package download route exists with packaged-artifact fallback support
- Windows package scaffold exists for a signed-installer migration path
- Release checksums/manifest can be published with the connector release

## Product Standard We Want

- No secret copying
- No manual token management
- No “which command do I run?” confusion
- Clear device approval in the user account
- Background reconnect after install
- Easy uninstall and reconnect flows

## Platform Plan

### Phase 1: Preview Installer Flow

This is where the project is now.

- The website explains setup
- The user can connect a device from onboarding
- Browser pairing is the default path
- macOS and Linux still use shell-based install steps under the hood

### Phase 2: Native End-User Packaging

#### macOS

- Build a signed `.pkg`
- Install the connector into the expected app support location
- Register or refresh the LaunchAgent automatically
- Show a branded success screen that opens TaskMesh for approval

#### Linux

- Keep the script installer for broad compatibility
- Add packaged options for common desktop distributions
- Preserve the same browser approval flow
- Document headless and SSH-specific pairing separately instead of mixing them into the main path
- Add friendlier repair and uninstall flows around the user service experience

#### Windows

- Build a standard installer
- Run the connector as a background service or startup task
- Launch the browser for account approval
- Match the same trust and reconnect behavior as macOS and Linux
- Add friendlier repair and uninstall flows around the Windows startup-task experience

## UX Work Still Needed

- Dedicated download page with platform-specific guidance
- OS detection and recommended download button
- Better “Connect this computer” onboarding copy
- Friendly success/failure states during install and pair
- Uninstall and repair flows in settings
- Clear device health and reconnect messaging in the dashboard

## Technical Work Still Needed

- Production release pipeline for connector binaries
- Real Apple Developer ID signing assets and notarization credentials
- Real Windows code-signing certificate and signed installer build
- Linux signature publication and broader package support beyond the first `.deb`
- Versioned installer metadata served from the web app
- Auto-update strategy for connector releases
- Better connector logs and diagnostics surface in the web UI

## Definition of Done

TaskMesh install feels complete when a non-technical user can:

1. Sign in on the website
2. Click download for their computer
3. Open the installer without reading docs
4. Approve the device in the browser
5. See that device appear in their account
6. Start using chat and permissions immediately

