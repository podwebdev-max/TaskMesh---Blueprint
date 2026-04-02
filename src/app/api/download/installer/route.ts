import { NextResponse } from "next/server";

function getPreferredOrigin(requestOrigin: string) {
  const configuredUrl = process.env.BETTER_AUTH_URL?.trim();

  if (!configuredUrl) {
    return requestOrigin;
  }

  try {
    return new URL(configuredUrl).origin;
  } catch {
    return requestOrigin;
  }
}

function buildMacInstaller(origin: string) {
  return `#!/usr/bin/env bash
set -euo pipefail
BASE_URL="${origin}"
curl -fsSL "$BASE_URL/install/macos.sh" | BASE_URL="$BASE_URL" bash
`;
}

function buildLinuxInstaller(origin: string) {
  return `#!/usr/bin/env bash
set -euo pipefail
BASE_URL="${origin}"
curl -fsSL "$BASE_URL/install/linux.sh" | BASE_URL="$BASE_URL" bash
`;
}

function buildWindowsInstaller(origin: string) {
  return `param()
$ErrorActionPreference = "Stop"
$baseUrl = "${origin}"
$script = Join-Path $env:TEMP "taskmesh-install.ps1"
Invoke-WebRequest -UseBasicParsing -Uri "$baseUrl/install/windows.ps1" -OutFile $script
powershell -ExecutionPolicy Bypass -File $script -BaseUrl $baseUrl
`;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const platform = url.searchParams.get("platform");
  const origin = getPreferredOrigin(url.origin);

  if (platform === "macos") {
    return new NextResponse(buildMacInstaller(origin), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": 'attachment; filename="TaskMesh-Installer.command"'
      }
    });
  }

  if (platform === "linux") {
    return new NextResponse(buildLinuxInstaller(origin), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": 'attachment; filename="taskmesh-installer.sh"'
      }
    });
  }

  if (platform === "windows") {
    return new NextResponse(buildWindowsInstaller(origin), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": 'attachment; filename="TaskMesh-Installer.ps1"'
      }
    });
  }

  return NextResponse.json({ error: "unsupported_platform" }, { status: 400 });
}

