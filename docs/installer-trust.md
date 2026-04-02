# TaskMesh Installer Trust Guide

## Goal

Make TaskMesh installers feel trustworthy to normal users on macOS, Windows, and Linux.

The product flow stays the same:

1. Download installer from TaskMesh
2. Open installer locally
3. Pair the computer to the account in the browser
4. Let the connector run quietly in the background

## Public Release Artifacts

Per connector release version, TaskMesh should publish:

- macOS: `TaskMesh-Connector-macos.pkg`
- Windows: `TaskMesh-Connector-windows.msi` or `TaskMesh-Connector-windows.exe`
- Linux: `TaskMesh-Connector-linux.deb`
- Release metadata: `release-manifest.json`
- Checksums: `SHA256SUMS.txt`

Raw connector binaries remain useful as build inputs and fallbacks, but they are not the primary public trust story.

## Signing Prerequisites

### macOS

- Apple Developer account
- Developer ID Application certificate
- Developer ID Installer certificate
- `notarytool` credentials for notarization

Recommended first milestone:

- perform signing and notarization from a manual release Mac
- move credentials into CI only after the release flow is stable

### Windows

- Windows code-signing certificate
- `signtool` or equivalent signing tooling on the release machine

Recommended first milestone:

- sign installer and connector binary manually on a trusted release machine
- document SmartScreen expectations for early releases

### Linux

- release signing key for detached signatures
- published checksum file
- documented verification commands

Recommended first milestone:

- publish a signed `.deb`
- publish checksums and detached signatures
- keep shell installer as a compatibility fallback only

## Secret Handling

Short term:

- use a manual release machine
- do not commit signing credentials into the repository
- keep certificates and notarization credentials in the system keychain or equivalent secure storage

Long term:

- move signing secrets into CI secret storage
- use a hardened release runner
- separate build jobs from signing jobs

## Platform Implementation

### macOS

TaskMesh already has the right install assumptions:

- connector binary installed into app support location
- LaunchAgent installed and refreshed
- browser handoff after install

Production trust flow:

1. Build connector binaries
2. Build `TaskMesh-Connector-macos.pkg`
3. Sign package with Developer ID Installer
4. Notarize package with Apple
5. Staple notarization ticket
6. Publish package and checksums

### Windows

Current flow already knows how to:

- install connector binary
- register startup task
- open browser completion/pairing page

Production trust flow:

1. Build connector binaries
2. Build signed `.msi` or signed installer `.exe`
3. Sign `taskmesh-connector.exe`
4. Publish installer and checksums
5. Test on fresh Windows machine with SmartScreen

### Linux

Current flow already knows how to:

- install connector binary
- write config
- install systemd user service
- open browser completion page

Production trust flow:

1. Build connector binaries
2. Build preferred `.deb`
3. Publish checksums
4. Publish detached signatures
5. Test install, uninstall, service status, and pairing

## Web Distribution Rules

TaskMesh should prefer packaged artifacts when they exist:

- macOS: `.pkg`
- Windows: `.msi`, then signed `.exe`, then fallback package
- Linux: `.deb`, then other signed package formats, then fallback installer

The website should not claim artifacts are signed or notarized unless the release metadata says so.

## Verification Checklist

### macOS

- package opens without unidentified developer warning
- notarization ticket validates
- LaunchAgent installs correctly
- browser pairing opens
- device appears in account

### Windows

- installer signature validates
- connector binary signature validates
- startup task installs correctly
- browser pairing opens
- device appears in account

### Linux

- checksum matches
- detached signature verifies
- package installs cleanly
- systemd user service starts
- browser pairing opens
- device appears in account

## Trust Messaging For Users

When signed artifacts are ready, public messaging should explain:

- macOS: signed and notarized by TaskMesh for smoother opening on Mac
- Windows: signed installer and signed connector binary
- Linux: signed package with published checksums and verification guidance
