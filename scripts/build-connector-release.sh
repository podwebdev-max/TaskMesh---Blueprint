#!/usr/bin/env bash
# Build connector binaries into public/releases so the web app can serve them.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="${CONNECTOR_VERSION:-v0.1.0}"
OUT="${ROOT}/public/releases/connector/${VERSION}"
mkdir -p "${OUT}"

cd "${ROOT}/connector"

build_one() {
  local goos="$1" goarch="$2" name="$3"
  echo "→ ${name}"
  GOOS="${goos}" GOARCH="${goarch}" CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" \
    -o "${OUT}/${name}" ./cmd/taskmesh-connector
}

build_one darwin amd64 taskmesh-connector-darwin-amd64
build_one darwin arm64 taskmesh-connector-darwin-arm64
build_one linux amd64 taskmesh-connector-linux-amd64
build_one linux arm64 taskmesh-connector-linux-arm64

echo ""
echo "Built into: ${OUT}"
echo "Restart or run the Next.js app; installers expect:"
echo "  ${OUT}/taskmesh-connector-<os>-<arch>"
