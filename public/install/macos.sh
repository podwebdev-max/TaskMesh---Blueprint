#!/usr/bin/env bash
# TaskMesh connector — macOS install (LaunchAgent background service).
# Usage:
#   curl -fsSL "https://YOUR_APP/install/macos.sh" | BASE_URL="https://YOUR_APP" bash
# Local dev:
#   curl -fsSL "http://localhost:3000/install/macos.sh" | BASE_URL="http://localhost:3000" bash
set -euo pipefail

BASE_URL="${BASE_URL:-}"
if [[ -z "${BASE_URL}" ]]; then
  echo "error: set BASE_URL to your TaskMesh site URL (same place you open in the browser)." >&2
  exit 1
fi
BASE_URL="${BASE_URL%/}"

VERSION="${CONNECTOR_VERSION:-v0.1.0}"
PAIRING_MODE="${PAIRING_MODE:-browser}"

ARCH="$(uname -m)"
case "${ARCH}" in
  arm64) SUFFIX="darwin-arm64" ;;
  x86_64) SUFFIX="darwin-amd64" ;;
  *)
    echo "error: unsupported CPU (${ARCH}). Use Apple Silicon or Intel Mac." >&2
    exit 1
    ;;
esac

INSTALL_ROOT="${HOME}/Library/Application Support/TaskMesh"
BIN_DIR="${INSTALL_ROOT}/bin"
BIN_PATH="${BIN_DIR}/taskmesh-connector"
PLIST_SRC_URL="${BASE_URL}/install/com.taskmesh.connector.plist.template"
PLIST_DST="${HOME}/Library/LaunchAgents/com.taskmesh.connector.plist"
BIN_URL="${BASE_URL}/releases/connector/${VERSION}/taskmesh-connector-${SUFFIX}"

mkdir -p "${BIN_DIR}"

echo "→ Downloading connector (${SUFFIX})…"
if ! curl -fsSL "${BIN_URL}" -o "${BIN_PATH}.download"; then
  echo "" >&2
  echo "error: could not download binary from:" >&2
  echo "  ${BIN_URL}" >&2
  echo "" >&2
  echo "Fix: from the TaskMesh repo run:" >&2
  echo "  ./scripts/build-connector-release.sh" >&2
  echo "Then restart your web app so files are served under /releases/…" >&2
  rm -f "${BIN_PATH}.download" 2>/dev/null || true
  exit 1
fi
mv "${BIN_PATH}.download" "${BIN_PATH}"
chmod 755 "${BIN_PATH}"

echo "→ Installing LaunchAgent…"
mkdir -p "${HOME}/Library/LaunchAgents"
if ! curl -fsSL "${PLIST_SRC_URL}" -o "${PLIST_DST}.new"; then
  echo "error: could not download plist template from ${PLIST_SRC_URL}" >&2
  exit 1
fi
sed -e "s|__BACKEND_URL__|${BASE_URL}|g" -e "s|__PAIRING_MODE__|${PAIRING_MODE}|g" \
  -e "s|__BIN_PATH__|${BIN_PATH}|g" \
  "${PLIST_DST}.new" > "${PLIST_DST}"
rm -f "${PLIST_DST}.new"

UID_NUM="$(id -u)"
if launchctl print "gui/${UID_NUM}/com.taskmesh.connector" >/dev/null 2>&1; then
  launchctl bootout "gui/${UID_NUM}" "${PLIST_DST}" 2>/dev/null || true
fi
launchctl bootstrap "gui/${UID_NUM}" "${PLIST_DST}"
launchctl enable "gui/${UID_NUM}/com.taskmesh.connector" 2>/dev/null || true
launchctl kickstart -k "gui/${UID_NUM}/com.taskmesh.connector" 2>/dev/null || true

COMPLETE_URL="${BASE_URL}/install/macos/complete"
if command -v open >/dev/null 2>&1; then
  open "${COMPLETE_URL}" >/dev/null 2>&1 || true
fi

echo ""
echo "Done. The connector runs in the background and will open a browser tab to approve this Mac."
echo "If you need help, open: ${COMPLETE_URL}"
echo "Check status: launchctl print gui/${UID_NUM}/com.taskmesh.connector"
echo "Logs: log show --predicate 'subsystem == \"com.taskmesh.connector\"' --last 5m   (if you add logging later)"
