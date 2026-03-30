"use client";

import { useEffect, useMemo, useState } from "react";

type OSType = "macos" | "linux" | "windows" | "unknown";

type PairingResult =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "ready"; code: string; expiresAt: string }
  | { state: "error"; message: string };

function detectOS(): OSType {
  if (typeof window === "undefined") return "unknown";
  const ua = navigator.userAgent.toLowerCase();
  const p = (navigator.platform || "").toLowerCase();
  if (ua.includes("mac") || p.includes("mac")) return "macos";
  if (ua.includes("win")) return "windows";
  if (ua.includes("linux")) return "linux";
  return "unknown";
}

async function createPairingCode() {
  const res = await fetch("/api/pairing/create", { method: "POST" });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? "Failed to create pairing code");
  }
  return (await res.json()) as { code: string; expiresAt: string };
}

function formatExpires(expiresAt: string) {
  const d = new Date(expiresAt);
  if (Number.isNaN(d.getTime())) return "soon";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function PairDeviceCard() {
  const [origin, setOrigin] = useState("http://localhost:3000");
  const [os, setOs] = useState<OSType>("unknown");
  const [copied, setCopied] = useState(false);
  const [result, setResult] = useState<PairingResult>({ state: "idle" });

  useEffect(() => {
    setOrigin(window.location.origin);
    setOs(detectOS());
  }, []);

  const installScript = os === "linux" ? "linux.sh" : "macos.sh";

  const oneLiner = useMemo(() => {
    return `curl -fsSL "${origin}/install/${installScript}" | BASE_URL="${origin}" bash`;
  }, [origin, installScript]);

  const codeModeLinux = useMemo(() => {
    if (result.state !== "ready") return "";
    return `BACKEND_URL="${origin}" PAIRING_MODE=code PAIRING_CODE="${result.code}" ~/.local/share/taskmesh/bin/taskmesh-connector`;
  }, [result, origin]);

  const codeModeMac = useMemo(() => {
    if (result.state !== "ready") return "";
    return `BACKEND_URL="${origin}" PAIRING_MODE=code PAIRING_CODE="${result.code}" "$HOME/Library/Application Support/TaskMesh/bin/taskmesh-connector"`;
  }, [result, origin]);

  const codeModeGeneric = useMemo(() => {
    if (result.state !== "ready") return "";
    return `BACKEND_URL="${origin}" PAIRING_MODE=code PAIRING_CODE="${result.code}" taskmesh-connector`;
  }, [result, origin]);

  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
      <div>
        <div className="text-sm font-medium">Step 2 — Connect this computer</div>
        <p className="mt-1 text-sm text-zinc-600">
          Recommended: install the connector (runs in the background). It uses{" "}
          <span className="font-medium">browser pairing</span>—your browser opens
          so you can tap <span className="font-medium">Approve device</span>.
          Pairing codes are optional if the browser step is not possible.
        </p>
      </div>

      {os === "windows" ? (
        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Windows installer is not in this build yet. Use macOS or Linux for
          now, or run the connector from source with Go.
        </div>
      ) : null}

      <div className="mt-4 rounded-lg border border-zinc-200 bg-white p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-medium text-zinc-700">
            One-line install ({os === "linux" ? "Linux" : "macOS"})
          </div>
          <button
            type="button"
            className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs font-medium text-zinc-800 hover:bg-zinc-50"
            onClick={async () => {
              await navigator.clipboard.writeText(oneLiner);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all rounded-md bg-zinc-950 p-3 text-xs text-zinc-100">
          {oneLiner}
        </pre>
        <p className="mt-2 text-xs text-zinc-600">
          First run{" "}
          <code className="rounded bg-zinc-100 px-1 py-0.5 text-zinc-800">
            ./scripts/build-connector-release.sh
          </code>{" "}
          so binaries exist under{" "}
          <code className="rounded bg-zinc-100 px-1 py-0.5 text-zinc-800">
            /releases/connector/v0.1.0/
          </code>
          . Production will use a signed Mac package instead of{" "}
          <code className="rounded bg-zinc-100 px-1 py-0.5 text-zinc-800">
            curl | bash
          </code>
          .
        </p>
      </div>

      <div className="mt-4 border-t border-zinc-200 pt-4">
        <div className="text-xs font-medium text-zinc-700">
          Optional: pairing code (SSH, locked-down browser, etc.)
        </div>
        <div className="mt-2 flex items-start justify-between gap-3">
          <p className="text-sm text-zinc-600">
            Generate a code, then run the installed connector once with{" "}
            <span className="font-medium">PAIRING_MODE=code</span>.
          </p>
          <button
            type="button"
            className="shrink-0 rounded-lg bg-zinc-900 px-3 py-2 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
            disabled={result.state === "loading"}
            onClick={async () => {
              try {
                setResult({ state: "loading" });
                const data = await createPairingCode();
                setResult({
                  state: "ready",
                  code: data.code,
                  expiresAt: data.expiresAt
                });
              } catch (e) {
                setResult({
                  state: "error",
                  message: e instanceof Error ? e.message : "Unknown error"
                });
              }
            }}
          >
            {result.state === "loading" ? "Generating…" : "Get code"}
          </button>
        </div>

        {result.state === "ready" ? (
          <div className="mt-3 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-zinc-600">Code</span>
              <span className="rounded-lg border border-zinc-200 bg-white px-2 py-1 font-mono text-sm tracking-widest">
                {result.code}
              </span>
              <span className="text-xs text-zinc-600">
                expires {formatExpires(result.expiresAt)}
              </span>
            </div>
            <div className="rounded-lg border border-zinc-200 bg-white p-3">
              <div className="text-xs font-medium text-zinc-700">
                After install, one-shot code mode
              </div>
              <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all rounded-md bg-zinc-950 p-3 text-xs text-zinc-100">
                {os === "linux"
                  ? codeModeLinux
                  : os === "macos"
                    ? codeModeMac
                    : codeModeGeneric}
              </pre>
            </div>
          </div>
        ) : null}

        {result.state === "error" ? (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {result.message}
          </div>
        ) : null}
      </div>
    </div>
  );
}
