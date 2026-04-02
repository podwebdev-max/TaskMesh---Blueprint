#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="${CONNECTOR_VERSION:-v0.1.0}"
BACKEND_URL="${BACKEND_URL:-http://localhost:3000}"
PKG_NAME="TaskMesh-Connector-macos.pkg"
APP_SIGN_IDENTITY="${MACOS_APP_SIGN_IDENTITY:-}"
INSTALLER_SIGN_IDENTITY="${MACOS_INSTALLER_SIGN_IDENTITY:-}"
NOTARY_PROFILE="${MACOS_NOTARY_PROFILE:-}"
SHOULD_NOTARIZE="${MACOS_NOTARIZE:-0}"

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "error: macOS package building must run on macOS." >&2
  exit 1
fi

if ! command -v pkgbuild >/dev/null 2>&1; then
  echo "error: pkgbuild not found. Install Xcode command line tools first." >&2
  exit 1
fi

BIN_PATH="${ROOT}/public/releases/connector/${VERSION}/taskmesh-connector-darwin-arm64"
if [[ ! -f "${BIN_PATH}" ]]; then
  echo "error: missing connector binary at ${BIN_PATH}" >&2
  echo "run ./scripts/build-connector-release.sh first." >&2
  exit 1
fi

WORK_DIR="${ROOT}/.tmp/taskmesh-macos-pkg"
PAYLOAD_DIR="${WORK_DIR}/payload"
SCRIPTS_DIR="${WORK_DIR}/scripts"
OUT_DIR="${ROOT}/public/releases/connector/${VERSION}"

rm -rf "${WORK_DIR}"
mkdir -p \
  "${PAYLOAD_DIR}/usr/local/libexec/taskmesh" \
  "${PAYLOAD_DIR}/Library/LaunchAgents" \
  "${SCRIPTS_DIR}" \
  "${OUT_DIR}"

cp "${BIN_PATH}" "${PAYLOAD_DIR}/usr/local/libexec/taskmesh/taskmesh-connector"
chmod 755 "${PAYLOAD_DIR}/usr/local/libexec/taskmesh/taskmesh-connector"

if [[ -n "${APP_SIGN_IDENTITY}" ]]; then
  codesign --force --timestamp --options runtime --sign "${APP_SIGN_IDENTITY}" \
    "${PAYLOAD_DIR}/usr/local/libexec/taskmesh/taskmesh-connector"
fi

sed \
  -e "s|__BACKEND_URL__|${BACKEND_URL}|g" \
  "${ROOT}/connector/packaging/macos/templates/com.taskmesh.connector.plist" \
  > "${PAYLOAD_DIR}/Library/LaunchAgents/com.taskmesh.connector.plist"

cp "${ROOT}/connector/packaging/macos/scripts/postinstall" "${SCRIPTS_DIR}/postinstall"
chmod 755 "${SCRIPTS_DIR}/postinstall"

PKGBUILD_ARGS=(
  --identifier "com.taskmesh.connector" \
  --version "${VERSION#v}" \
  --root "${PAYLOAD_DIR}" \
  --scripts "${SCRIPTS_DIR}" \
)

if [[ -n "${INSTALLER_SIGN_IDENTITY}" ]]; then
  PKGBUILD_ARGS+=(--sign "${INSTALLER_SIGN_IDENTITY}")
fi

PKGBUILD_ARGS+=("${OUT_DIR}/${PKG_NAME}")

pkgbuild "${PKGBUILD_ARGS[@]}"

if [[ "${SHOULD_NOTARIZE}" == "1" ]]; then
  if [[ -z "${NOTARY_PROFILE}" ]]; then
    echo "error: MACOS_NOTARY_PROFILE is required when MACOS_NOTARIZE=1." >&2
    exit 1
  fi

  xcrun notarytool submit "${OUT_DIR}/${PKG_NAME}" --keychain-profile "${NOTARY_PROFILE}" --wait
  xcrun stapler staple "${OUT_DIR}/${PKG_NAME}"
fi

echo ""
echo "Built macOS package:"
echo "  ${OUT_DIR}/${PKG_NAME}"
echo ""
if [[ -n "${INSTALLER_SIGN_IDENTITY}" ]]; then
  echo "Installer signature applied with:"
  echo "  ${INSTALLER_SIGN_IDENTITY}"
else
  echo "Installer was built without a Developer ID Installer signature."
fi

if [[ "${SHOULD_NOTARIZE}" == "1" ]]; then
  echo "Notarization completed and stapled."
else
  echo "To notarize later:"
  echo "  MACOS_NOTARIZE=1 MACOS_NOTARY_PROFILE=<profile> ./scripts/build-macos-pkg.sh"
fi

