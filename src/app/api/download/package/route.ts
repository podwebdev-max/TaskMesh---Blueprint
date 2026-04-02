import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

const CONNECTOR_VERSION = process.env.CONNECTOR_VERSION ?? "v0.1.0";

type ReleaseArtifact = {
  fileName: string;
  kind: string;
  signed?: boolean;
  notarized?: boolean;
  exists?: boolean;
};

type ReleaseManifest = {
  artifacts?: {
    macos?: ReleaseArtifact[];
    linux?: ReleaseArtifact[];
    windows?: ReleaseArtifact[];
  };
};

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

function readReleaseManifest(): ReleaseManifest | null {
  const manifestPath = path.join(
    process.cwd(),
    "public",
    "releases",
    "connector",
    CONNECTOR_VERSION,
    "release-manifest.json"
  );

  if (!fs.existsSync(manifestPath)) {
    return null;
  }

  try {
    return JSON.parse(fs.readFileSync(manifestPath, "utf8")) as ReleaseManifest;
  } catch {
    return null;
  }
}

function getPreferredArtifact(
  platform: "macos" | "linux" | "windows",
  fallbackCandidates: string[]
) {
  const manifest = readReleaseManifest();
  const fromManifest = manifest?.artifacts?.[platform] ?? [];

  for (const artifact of fromManifest) {
    const packagePath = path.join(
      process.cwd(),
      "public",
      "releases",
      "connector",
      CONNECTOR_VERSION,
      artifact.fileName
    );

    if (artifact.exists !== false && fs.existsSync(packagePath)) {
      return artifact.fileName;
    }
  }

  for (const fileName of fallbackCandidates) {
    const packagePath = path.join(
      process.cwd(),
      "public",
      "releases",
      "connector",
      CONNECTOR_VERSION,
      fileName
    );

    if (fs.existsSync(packagePath)) {
      return fileName;
    }
  }

  return null;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const platform = url.searchParams.get("platform");
  const origin = getPreferredOrigin(url.origin);

  if (platform === "macos") {
    const fileName = getPreferredArtifact("macos", ["TaskMesh-Connector-macos.pkg"]);

    if (fileName) {
      return NextResponse.redirect(
        new URL(
          `/releases/connector/${CONNECTOR_VERSION}/${fileName}`,
          origin
        )
      );
    }

    return NextResponse.redirect(
      new URL(
        "/api/download/installer?platform=macos",
        origin
      )
    );
  }

  if (platform === "linux") {
    const fileName = getPreferredArtifact("linux", [
      "TaskMesh-Connector-linux.deb",
      "TaskMesh-Connector-linux.AppImage",
      "TaskMesh-Connector-linux.tar.gz"
    ]);

    if (fileName) {
      return NextResponse.redirect(
        new URL(`/releases/connector/${CONNECTOR_VERSION}/${fileName}`, origin)
      );
    }

    return NextResponse.redirect(
      new URL("/api/download/installer?platform=linux", origin)
    );
  }

  if (platform === "windows") {
    const fileName = getPreferredArtifact("windows", [
      "TaskMesh-Connector-windows.msi",
      "TaskMesh-Connector-windows.exe",
      "TaskMesh-Connector-windows.zip"
    ]);

    if (fileName) {
      return NextResponse.redirect(
        new URL(`/releases/connector/${CONNECTOR_VERSION}/${fileName}`, origin)
      );
    }

    return NextResponse.redirect(
      new URL("/api/download/installer?platform=windows", origin)
    );
  }

  return NextResponse.json({ error: "unsupported_platform" }, { status: 400 });
}

