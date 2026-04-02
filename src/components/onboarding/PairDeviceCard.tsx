"use client";

import Link from "next/link";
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

export function PairDeviceCard({
  inApp = false,
  mode = "full",
  reconnectDeviceId = null,
  emphasized = true
}: {
  inApp?: boolean;
  mode?: "full" | "reconnect";
  reconnectDeviceId?: string | null;
  emphasized?: boolean;
}) {
  const [origin, setOrigin] = useState("http://127.0.0.1:3004");
  const [os, setOs] = useState<OSType>("unknown");
  const [copied, setCopied] = useState(false);
  const [result, setResult] = useState<PairingResult>({ state: "idle" });

  useEffect(() => {
    setOrigin(window.location.origin);
    setOs(detectOS());
  }, []);

  const installScript =
    os === "linux" ? "linux.sh" : os === "windows" ? "windows.ps1" : "macos.sh";

  const oneLiner = useMemo(() => {
    if (os === "windows") {
      return `powershell -ExecutionPolicy Bypass -Command "irm '${origin}/install/windows.ps1' | iex"`;
    }

    return `curl -fsSL "${origin}/install/${installScript}" | BASE_URL="${origin}" bash`;
  }, [origin, installScript, os]);

  const codeModeLinux = useMemo(() => {
    if (result.state !== "ready") return "";
    const existingDevicePrefix = reconnectDeviceId
      ? `EXISTING_DEVICE_ID="${reconnectDeviceId}" `
      : "";
    return `${existingDevicePrefix}BACKEND_URL="${origin}" FORCE_PAIRING=1 PAIRING_MODE=code PAIRING_CODE="${result.code}" ~/.local/share/taskmesh/bin/taskmesh-connector`;
  }, [result, origin, reconnectDeviceId]);

  const codeModeMac = useMemo(() => {
    if (result.state !== "ready") return "";
    const existingDevicePrefix = reconnectDeviceId
      ? `EXISTING_DEVICE_ID="${reconnectDeviceId}" `
      : "";
    return `${existingDevicePrefix}BACKEND_URL="${origin}" FORCE_PAIRING=1 PAIRING_MODE=code PAIRING_CODE="${result.code}" "$HOME/Library/Application Support/TaskMesh/bin/taskmesh-connector"`;
  }, [result, origin, reconnectDeviceId]);

  const codeModeGeneric = useMemo(() => {
    if (result.state !== "ready") return "";
    const existingDevicePrefix = reconnectDeviceId
      ? `EXISTING_DEVICE_ID="${reconnectDeviceId}" `
      : "";
    return `${existingDevicePrefix}BACKEND_URL="${origin}" FORCE_PAIRING=1 PAIRING_MODE=code PAIRING_CODE="${result.code}" taskmesh-connector`;
  }, [result, origin, reconnectDeviceId]);

  const codeModeWindows = useMemo(() => {
    if (result.state !== "ready") return "";
    const existingDevicePrefix = reconnectDeviceId
      ? `set EXISTING_DEVICE_ID=${reconnectDeviceId} && `
      : "";
    return `${existingDevicePrefix}set BACKEND_URL=${origin} && set FORCE_PAIRING=1 && set PAIRING_MODE=code && set PAIRING_CODE=${result.code} && "%APPDATA%\\TaskMesh\\bin\\taskmesh-connector.exe"`;
  }, [result, origin, reconnectDeviceId]);

  const reconnectMode = mode === "reconnect";

  return (
    <div className="rounded-[32px] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.10),rgba(255,255,255,0.04))] p-6 shadow-[0_24px_90px_rgba(2,6,23,0.45)] backdrop-blur-xl">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium uppercase tracking-[0.14em] text-zinc-500">
              {reconnectMode ? "Reconnect" : "Step 1"}
            </div>
            <div className="mt-1 text-lg font-semibold tracking-tight text-white">
              {reconnectMode ? "Reconnect this computer" : "Copy and paste this to install TaskMesh"}
            </div>
          </div>
          <div className="rounded-full border border-emerald-400/25 bg-emerald-400/12 px-3 py-1 text-xs font-medium uppercase tracking-[0.14em] text-emerald-100">
            {reconnectMode ? "Recovery only" : emphasized ? "Recommended now" : "Available anytime"}
          </div>
        </div>
        <p className="mt-3 text-sm leading-6 text-zinc-300">
          {reconnectMode
            ? "This computer should already have TaskMesh installed. If waking it did not bring the heartbeat back, use the reconnect action below instead of reinstalling."
            : "Run this on the computer one time to install TaskMesh. Then use the link step below to connect that installed computer to your TaskMesh account."}
        </p>
      </div>

      {!reconnectMode ? (
        <div className="mt-5 rounded-[26px] border border-white/10 bg-white/5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-zinc-200">
              Install on this {os === "linux" ? "Linux computer" : os === "windows" ? "Windows computer" : "Mac"} (
              {os === "linux" ? "Linux" : os === "windows" ? "Windows" : "macOS"})
            </div>
            <p className="mt-1 text-xs leading-5 text-zinc-400">
              {inApp
                ? "Copy and paste this into Terminal only if TaskMesh is not already installed on this computer."
                : "Copy and paste this into Terminal if you want the fastest install path right now."}
            </p>
          </div>
          {inApp ? null : (
            <Link
              href="/download"
              className="rounded-xl border border-violet-400/30 bg-violet-500/20 px-3 py-2 text-xs font-medium text-white transition hover:bg-violet-500/28"
            >
              Open downloads
            </Link>
          )}
        </div>

        <div className="mt-4 rounded-[24px] border border-white/10 bg-[#050816]/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-medium text-zinc-200">
              Copy and paste this to install
            </div>
            <button
              type="button"
              className="rounded-xl border border-white/10 bg-white/5 px-2 py-1 text-xs font-medium text-zinc-100 transition hover:bg-white/10"
              onClick={async () => {
                await navigator.clipboard.writeText(oneLiner);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1500);
              }}
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-all rounded-xl bg-zinc-950 p-3 text-xs text-zinc-100">
            {oneLiner}
          </pre>
          <p className="mt-2 text-xs leading-5 text-zinc-400">
            This installs TaskMesh on the computer. After install, use the next step
            below if the device does not appear in your account automatically.
          </p>
        </div>
        {inApp ? null : (
          <p className="mt-3 text-xs leading-5 text-zinc-400">
            Developer note: the local site must already be serving connector
            binaries under{" "}
            <code className="rounded bg-white/10 px-1 py-0.5 text-zinc-100">
              /releases/connector/v0.1.0/
            </code>
            .
          </p>
        )}
        </div>
      ) : null}

      <div className="mt-5 border-t border-white/10 pt-5">
        <div className="text-xs font-medium text-zinc-200">
          {reconnectMode
            ? "Already-installed reconnect flow"
            : "Step 2"}
        </div>
        <div className="mt-2 flex items-start justify-between gap-3">
          <p className="text-sm leading-6 text-zinc-300">
            {reconnectMode
              ? "Copy and paste one command to reconnect this already-installed computer."
              : "Copy and paste one command to link the installed computer to your TaskMesh account if it does not appear automatically after install."}
          </p>
          <button
            type="button"
            className="shrink-0 rounded-xl border border-violet-400/30 bg-violet-500/20 px-3 py-2 text-xs font-medium text-white transition hover:bg-violet-500/28 disabled:opacity-60"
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

        <div className="mt-3 rounded-[24px] border border-white/10 bg-white/5 p-3 text-xs leading-5 text-zinc-300">
          Use this if install finished but the computer still does not show up in
          Devices.
          {" "}
          <Link href="/docs/connector-troubleshooting" className="font-medium text-white underline underline-offset-4">
            Open troubleshooting
          </Link>
          .
        </div>

        {result.state === "ready" ? (
          <div className="mt-3 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-zinc-400">Code</span>
              <span className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 font-mono text-sm tracking-widest text-white">
                {result.code}
              </span>
              <span className="text-xs text-zinc-400">
                expires {formatExpires(result.expiresAt)}
              </span>
            </div>
            <div className="rounded-[24px] border border-white/10 bg-white/5 p-3">
              <div className="text-xs font-medium text-zinc-200">
                Copy and paste this to link
              </div>
              <p className="mt-2 text-xs leading-5 text-zinc-400">
                Run this once on the computer where TaskMesh is already installed.
                This is the command that links it to your TaskMesh account without reinstalling.
              </p>
              <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all rounded-xl bg-zinc-950 p-3 text-xs text-zinc-100">
                {os === "linux"
                  ? codeModeLinux
                  : os === "windows"
                    ? codeModeWindows
                  : os === "macos"
                    ? codeModeMac
                    : codeModeGeneric}
              </pre>
            </div>
          </div>
        ) : null}

        {result.state === "error" ? (
          <div className="mt-3 rounded-xl border border-red-400/25 bg-red-500/10 p-3 text-xs text-red-100">
            {result.message}
          </div>
        ) : null}
      </div>
    </div>
  );
}
