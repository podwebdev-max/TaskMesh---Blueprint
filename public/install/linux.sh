#!/usr/bin/env bash
# TaskMesh connector — Linux install (systemd user service).
# Usage:
#   curl -fsSL "https://YOUR_APP/install/linux.sh" | BASE_URL="https://YOUR_APP" bash
set -euo pipefail

BASE_URL="${BASE_URL:-}"
if [[ -z "${BASE_URL}" ]]; then
  echo "error: set BASE_URL to your TaskMesh site URL." >&2
  exit 1
fi
BASE_URL="${BASE_URL%/}"

VERSION="${CONNECTOR_VERSION:-v0.1.0}"
PAIRING_MODE="${PAIRING_MODE:-browser}"

ARCH="$(uname -m)"
case "${ARCH}" in
  x86_64) SUFFIX="linux-amd64" ;;
  aarch64|arm64) SUFFIX="linux-arm64" ;;
  *)
    echo "error: unsupported CPU (${ARCH})." >&2
    exit 1
    ;;
esac

BIN_DIR="${HOME}/.local/share/taskmesh/bin"
BIN_PATH="${BIN_DIR}/taskmesh-connector"
CFG_DIR="${HOME}/.config/taskmesh"
ENV_FILE="${CFG_DIR}/connector.env"
SYSTEMD_DIR="${HOME}/.config/systemd/user"
SERVICE_NAME="taskmesh-connector.service"
SERVICE_DST="${SYSTEMD_DIR}/${SERVICE_NAME}"
SERVICE_TEMPLATE_URL="${BASE_URL}/install/${SERVICE_NAME}.template"
BIN_URL="${BASE_URL}/releases/connector/${VERSION}/taskmesh-connector-${SUFFIX}"

mkdir -p "${BIN_DIR}" "${CFG_DIR}" "${SYSTEMD_DIR}"

echo "→ Writing ${ENV_FILE}"
umask 077
cat > "${ENV_FILE}" <<EOF
BACKEND_URL=${BASE_URL}
PAIRING_MODE=${PAIRING_MODE}
EOF
umask 022

echo "→ Downloading connector (${SUFFIX})…"
if ! curl -fsSL "${BIN_URL}" -o "${BIN_PATH}.download"; then
  echo "" >&2
  echo "error: could not download binary from:" >&2
  echo "  ${BIN_URL}" >&2
  echo "" >&2
  echo "Fix: run ./scripts/build-connector-release.sh from the TaskMesh repo." >&2
  rm -f "${BIN_PATH}.download" 2>/dev/null || true
  exit 1
fi
mv "${BIN_PATH}.download" "${BIN_PATH}"
chmod 755 "${BIN_PATH}"

echo "→ Installing systemd user unit…"
if ! curl -fsSL "${SERVICE_TEMPLATE_URL}" -o "${SERVICE_DST}.new"; then
  echo "error: could not download unit file from ${SERVICE_TEMPLATE_URL}" >&2
  exit 1
fi
sed -e "s|__BIN_PATH__|${BIN_PATH}|g" "${SERVICE_DST}.new" > "${SERVICE_DST}"
rm -f "${SERVICE_DST}.new"

systemctl --user daemon-reload
systemctl --user enable --now "${SERVICE_NAME}"

COMPLETE_URL="${BASE_URL}/install/linux/complete"
if command -v xdg-open >/dev/null 2>&1; then
  xdg-open "${COMPLETE_URL}" >/dev/null 2>&1 || true
fi

echo ""
echo "Done. The connector runs in the background and will try to open a browser tab to approve this Linux computer."
echo "If you need help, open: ${COMPLETE_URL}"
echo "Status: systemctl --user status ${SERVICE_NAME}"
echo "Logs:   journalctl --user -u ${SERVICE_NAME} -f"
