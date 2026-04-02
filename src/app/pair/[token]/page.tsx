"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Status =
  | { state: "loading" }
  | { state: "pending" }
  | { state: "approved"; deviceId: string }
  | { state: "expired" }
  | { state: "error"; message: string };

async function getStatus(token: string) {
  const res = await fetch(`/api/pairing/browser/status?token=${encodeURIComponent(token)}`, {
    cache: "no-store"
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? "Failed to load status");
  }
  return (await res.json()) as {
    status: "pending" | "approved" | "rejected" | "expired";
    issuedDeviceId: string | null;
  };
}

async function approve(token: string) {
  const res = await fetch("/api/pairing/browser/approve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token })
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? "Failed to approve");
  }
  return (await res.json()) as { deviceId: string };
}

export default function PairApprovePage({
  params
}: {
  params: { token: string };
}) {
  const token = useMemo(() => params.token, [params.token]);
  const [status, setStatus] = useState<Status>({ state: "loading" });
  const [busy, setBusy] = useState(false);
  const [attemptedAutoApprove, setAttemptedAutoApprove] = useState(false);
  const signInHref = useMemo(
    () => `/sign-in?callbackURL=${encodeURIComponent(`/pair/${token}`)}`,
    [token]
  );

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        const s = await getStatus(token);
        if (!alive) return;
        if (s.status === "pending") setStatus({ state: "pending" });
        else if (s.status === "approved" && s.issuedDeviceId)
          setStatus({ state: "approved", deviceId: s.issuedDeviceId });
        else if (s.status === "expired") setStatus({ state: "expired" });
        else setStatus({ state: "error", message: `status_${s.status}` });
      } catch (e) {
        if (!alive) return;
        setStatus({
          state: "error",
          message: e instanceof Error ? e.message : "Unknown error"
        });
      }
    };
    void tick();
    const id = window.setInterval(() => void tick(), 1500);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, [token]);

  useEffect(() => {
    if (status.state !== "pending" || attemptedAutoApprove || busy) {
      return;
    }

    setAttemptedAutoApprove(true);
    setBusy(true);
    void approve(token)
      .catch((e) => {
        setStatus({
          state: "error",
          message:
            e instanceof Error && e.message === "unauthorized"
              ? "Sign in to approve this device."
              : e instanceof Error
                ? e.message
                : "Unknown error"
        });
      })
      .finally(() => {
        setBusy(false);
      });
  }, [attemptedAutoApprove, busy, status.state, token]);

  return (
    <div className="min-h-dvh bg-zinc-50 text-zinc-950">
      <div className="mx-auto w-full max-w-lg px-4 py-10">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6">
          <div className="text-sm font-semibold tracking-tight">TaskMesh</div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            Approve this device?
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            If you just ran the connector installer, approving will link that
            computer to this dashboard.
          </p>

          <div className="mt-4 rounded-lg border border-zinc-200 bg-zinc-50 p-3">
            <div className="text-xs text-zinc-600">Pairing request</div>
            <div className="mt-1 font-mono text-xs text-zinc-800">{token}</div>
          </div>

          {status.state === "approved" ? (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
              Approved. Device ID:{" "}
              <span className="font-mono">{status.deviceId}</span>
            </div>
          ) : status.state === "expired" ? (
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              This request expired. Re-run pairing from Setup.
            </div>
          ) : status.state === "error" ? (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              {status.message}
            </div>
          ) : (
            <div className="mt-4 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-sm text-zinc-700">
              {busy ? "Checking your session and approving…" : "Waiting for approval…"}
            </div>
          )}

          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              disabled={busy || status.state !== "pending"}
              className="inline-flex items-center justify-center rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
              onClick={async () => {
                try {
                  setBusy(true);
                  await approve(token);
                } catch (e) {
                  setStatus({
                    state: "error",
                    message:
                      e instanceof Error && e.message === "unauthorized"
                        ? "Sign in to approve this device."
                        : e instanceof Error
                          ? e.message
                          : "Unknown error"
                  });
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? "Approving…" : "Approve device"}
            </button>
            <a
              href="/devices"
              className="text-center text-sm text-zinc-700 underline-offset-4 hover:underline"
            >
              View devices
            </a>
          </div>
          <div className="mt-4 border-t border-zinc-200 pt-4">
            <Link
              href={signInHref}
              className="inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
            >
              Sign in to approve
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

