#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="${CONNECTOR_VERSION:-v0.1.0}"
OUT="${ROOT}/public/releases/connector/${VERSION}"
WORK_DIR="${ROOT}/.tmp/taskmesh-linux-package"
PKG_NAME="TaskMesh-Connector-linux.deb"
BIN_NAME="taskmesh-connector-linux-amd64"
BIN_PATH="${OUT}/${BIN_NAME}"

if ! command -v dpkg-deb >/dev/null 2>&1; then
  echo "error: dpkg-deb is required to build the Linux package." >&2
  exit 1
fi

if [[ ! -f "${BIN_PATH}" ]]; then
  echo "error: missing connector binary at ${BIN_PATH}" >&2
  echo "run ./scripts/build-connector-release.sh first." >&2
  exit 1
fi

rm -rf "${WORK_DIR}"
mkdir -p \
  "${WORK_DIR}/pkg/usr/lib/taskmesh" \
  "${WORK_DIR}/pkg/usr/share/doc/taskmesh" \
  "${WORK_DIR}/pkg/DEBIAN"

install -m 755 "${BIN_PATH}" "${WORK_DIR}/pkg/usr/lib/taskmesh/taskmesh-connector"

cat > "${WORK_DIR}/pkg/DEBIAN/control" <<EOF
Package: taskmesh-connector
Version: ${VERSION#v}
Section: utils
Priority: optional
Architecture: amd64
Maintainer: TaskMesh
Description: TaskMesh local connector
 TaskMesh pairs a local computer to the TaskMesh dashboard and runs in the background.
EOF

cat > "${WORK_DIR}/pkg/usr/share/doc/taskmesh/INSTALL.md" <<'EOF'
TaskMesh Linux package

After installing the package:
1. Open TaskMesh in your browser.
2. Sign in to your account.
3. Go to Setup to finish pairing this Linux computer.

The public Linux trust path should include:
- a signed .deb
- published checksums
- a detached signature file
EOF

dpkg-deb --build "${WORK_DIR}/pkg" "${OUT}/${PKG_NAME}"

echo ""
echo "Built Linux package:"
echo "  ${OUT}/${PKG_NAME}"
echo ""
echo "Next steps for production:"
echo "  1. Sign the .deb or publish a detached package signature"
echo "  2. Publish SHA256SUMS and detached signatures"
echo "  3. Verify install/uninstall on a fresh Linux machine"
