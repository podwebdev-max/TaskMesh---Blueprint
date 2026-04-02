#!/usr/bin/env bash
# Build connector release inputs into public/releases so the web app can serve them.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="${CONNECTOR_VERSION:-v0.1.0}"
OUT="${ROOT}/public/releases/connector/${VERSION}"
MANIFEST_PATH="${OUT}/release-manifest.json"
CHECKSUM_PATH="${OUT}/SHA256SUMS.txt"

mkdir -p "${OUT}"
rm -f "${CHECKSUM_PATH}" "${MANIFEST_PATH}"

cd "${ROOT}/connector"

declare -a BUILT_FILES=()

build_one() {
  local goos="$1" goarch="$2" name="$3"
  echo "→ ${name}"
  GOOS="${goos}" GOARCH="${goarch}" CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" \
    -o "${OUT}/${name}" ./cmd/taskmesh-connector
  BUILT_FILES+=("${name}")
}

artifact_exists() {
  local name="$1"
  [[ -f "${OUT}/${name}" ]]
}

build_one darwin amd64 taskmesh-connector-darwin-amd64
build_one darwin arm64 taskmesh-connector-darwin-arm64
build_one linux amd64 taskmesh-connector-linux-amd64
build_one linux arm64 taskmesh-connector-linux-arm64
build_one windows amd64 taskmesh-connector-windows-amd64.exe
build_one windows arm64 taskmesh-connector-windows-arm64.exe

(
  cd "${OUT}"
  shasum -a 256 "${BUILT_FILES[@]}" > "${CHECKSUM_PATH}"
)

cat > "${MANIFEST_PATH}" <<EOF
{
  "version": "${VERSION}",
  "generatedAt": "$(date -u +"%Y-%m-%dT%H:%M:%SZ")",
  "artifacts": {
    "macos": [
      {
        "fileName": "TaskMesh-Connector-macos.pkg",
        "kind": "pkg",
        "signed": false,
        "notarized": false,
        "exists": $(artifact_exists "TaskMesh-Connector-macos.pkg" && echo "true" || echo "false")
      },
      {
        "fileName": "taskmesh-connector-darwin-arm64",
        "kind": "raw-binary",
        "signed": false,
        "notarized": false,
        "exists": $(artifact_exists "taskmesh-connector-darwin-arm64" && echo "true" || echo "false")
      },
      {
        "fileName": "taskmesh-connector-darwin-amd64",
        "kind": "raw-binary",
        "signed": false,
        "notarized": false,
        "exists": $(artifact_exists "taskmesh-connector-darwin-amd64" && echo "true" || echo "false")
      }
    ],
    "linux": [
      {
        "fileName": "TaskMesh-Connector-linux.deb",
        "kind": "deb",
        "signed": false,
        "exists": $(artifact_exists "TaskMesh-Connector-linux.deb" && echo "true" || echo "false")
      },
      {
        "fileName": "TaskMesh-Connector-linux.AppImage",
        "kind": "appimage",
        "signed": false,
        "exists": $(artifact_exists "TaskMesh-Connector-linux.AppImage" && echo "true" || echo "false")
      },
      {
        "fileName": "TaskMesh-Connector-linux.tar.gz",
        "kind": "tarball",
        "signed": false,
        "exists": $(artifact_exists "TaskMesh-Connector-linux.tar.gz" && echo "true" || echo "false")
      }
    ],
    "windows": [
      {
        "fileName": "TaskMesh-Connector-windows.msi",
        "kind": "msi",
        "signed": false,
        "exists": $(artifact_exists "TaskMesh-Connector-windows.msi" && echo "true" || echo "false")
      },
      {
        "fileName": "TaskMesh-Connector-windows.exe",
        "kind": "exe-installer",
        "signed": false,
        "exists": $(artifact_exists "TaskMesh-Connector-windows.exe" && echo "true" || echo "false")
      },
      {
        "fileName": "TaskMesh-Connector-windows.zip",
        "kind": "zip",
        "signed": false,
        "exists": $(artifact_exists "TaskMesh-Connector-windows.zip" && echo "true" || echo "false")
      }
    ]
  },
  "checksumsFile": "SHA256SUMS.txt",
  "notes": {
    "macos": "The trusted public artifact should be a signed and notarized .pkg.",
    "windows": "The trusted public artifact should be a signed .msi or signed installer .exe.",
    "linux": "The trusted public artifact should be a signed .deb plus published checksums and signatures."
  }
}
EOF

echo ""
echo "Built into: ${OUT}"
echo "Release inputs:"
printf '  %s\n' "${BUILT_FILES[@]}"
echo ""
echo "Generated:"
echo "  ${CHECKSUM_PATH}"
echo "  ${MANIFEST_PATH}"
echo ""
echo "Package builders can now add:"
echo "  TaskMesh-Connector-macos.pkg"
echo "  TaskMesh-Connector-linux.deb"
echo "  TaskMesh-Connector-windows.msi"
