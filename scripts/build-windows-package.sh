#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="${CONNECTOR_VERSION:-v0.1.0}"
OUT="${ROOT}/public/releases/connector/${VERSION}"
WORK_DIR="${ROOT}/.tmp/taskmesh-windows-package"
ZIP_NAME="TaskMesh-Connector-windows.zip"
EXE_NAME="taskmesh-connector-windows-amd64.exe"
EXE_PATH="${OUT}/${EXE_NAME}"

if ! command -v zip >/dev/null 2>&1; then
  echo "error: zip is required to build the Windows package scaffold." >&2
  exit 1
fi

if [[ ! -f "${EXE_PATH}" ]]; then
  echo "error: missing connector binary at ${EXE_PATH}" >&2
  echo "run ./scripts/build-connector-release.sh first." >&2
  exit 1
fi

rm -rf "${WORK_DIR}"
mkdir -p "${WORK_DIR}/TaskMesh"

cp "${EXE_PATH}" "${WORK_DIR}/TaskMesh/taskmesh-connector.exe"
cp "${ROOT}/public/install/windows.ps1" "${WORK_DIR}/TaskMesh/TaskMesh-Installer.ps1"

cat > "${WORK_DIR}/TaskMesh/README.txt" <<'EOF'
TaskMesh Windows package scaffold

Contents:
- taskmesh-connector.exe
- TaskMesh-Installer.ps1

Public release goal:
- replace this zip-first fallback with a signed .msi or signed installer .exe
- sign both the installer and the connector binary
- verify SmartScreen behavior on a fresh Windows machine
EOF

(
  cd "${WORK_DIR}"
  zip -rq "${OUT}/${ZIP_NAME}" "TaskMesh"
)

echo ""
echo "Built Windows package scaffold:"
echo "  ${OUT}/${ZIP_NAME}"
echo ""
echo "Next steps for production:"
echo "  1. Build a signed .msi or signed installer .exe"
echo "  2. Sign taskmesh-connector.exe as well"
echo "  3. Validate SmartScreen behavior on a fresh Windows machine"
