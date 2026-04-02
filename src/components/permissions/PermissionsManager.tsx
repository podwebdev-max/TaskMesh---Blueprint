"use client";

import { useEffect, useState } from "react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SurfaceCard } from "@/components/ui/SurfaceCard";

type Device = {
  id: string;
  name: string;
  status: string;
};

type PermissionProfile = {
  id: string;
  deviceId: string;
  canReadFiles: boolean;
  canExecuteShell: boolean;
  shellMode?: string | null;
  canUseBrowserAutomation: boolean;
  requireApprovalForDestructive: boolean;
  requireApprovalForShell: boolean;
  requireApprovalForFileWrite: boolean;
  fileReadScopes: unknown;
};

export function PermissionsManager({
  device,
  profile
}: {
  device: Device;
  profile: PermissionProfile;
}) {
  const [state, setState] = useState({
    canReadFiles: profile.canReadFiles,
    canExecuteShell: profile.canExecuteShell,
    shellMode: profile.shellMode ?? "approval_required",
    canUseBrowserAutomation: profile.canUseBrowserAutomation,
    requireApprovalForDestructive: profile.requireApprovalForDestructive,
    requireApprovalForShell: profile.requireApprovalForShell,
    requireApprovalForFileWrite: profile.requireApprovalForFileWrite
  });
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [message, setMessage] = useState("");
  const [fileReadScopes, setFileReadScopes] = useState<string[]>(
    Array.isArray(profile.fileReadScopes)
      ? profile.fileReadScopes.filter(
          (scope): scope is string => typeof scope === "string"
        )
      : ["Documents", "Downloads", "Desktop"]
  );

  useEffect(() => {
    setState({
      canReadFiles: profile.canReadFiles,
      canExecuteShell: profile.canExecuteShell,
      shellMode: profile.shellMode ?? "approval_required",
      canUseBrowserAutomation: profile.canUseBrowserAutomation,
      requireApprovalForDestructive: profile.requireApprovalForDestructive,
      requireApprovalForShell: profile.requireApprovalForShell,
      requireApprovalForFileWrite: profile.requireApprovalForFileWrite
    });
    setFileReadScopes(
      Array.isArray(profile.fileReadScopes)
        ? profile.fileReadScopes.filter(
            (scope): scope is string => typeof scope === "string"
          )
        : ["Documents", "Downloads", "Desktop"]
    );
    setSaveState("idle");
    setMessage("");
  }, [profile]);

  const inferredPreset = !state.canExecuteShell
    ? "Safe"
    : state.shellMode === "full"
      ? "Power user"
      : "Coding";

  return (
    <SurfaceCard
      title={`Permission profile for ${device.name}`}
      description="These settings control what your assistant can do on this computer and what always needs your approval."
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={device.status === "online" ? "success" : "neutral"}>
            {device.status}
          </StatusBadge>
          <StatusBadge tone="neutral">{inferredPreset}</StatusBadge>
          <div className="text-xs text-zinc-400">
            Device-specific permissions
          </div>
        </div>

        <div className="rounded-[26px] border border-white/10 bg-white/5 p-4">
          <div className="text-sm font-medium text-white">Permission presets</div>
          <p className="mt-2 text-sm leading-6 text-zinc-300">
            Start from a profile, then fine-tune the individual switches below.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            {[
              {
                label: "Safe",
                apply: () =>
                  setState((current) => ({
                    ...current,
                    canReadFiles: true,
                    canExecuteShell: false,
                    shellMode: "disabled",
                    requireApprovalForShell: true,
                    requireApprovalForDestructive: true,
                    requireApprovalForFileWrite: true
                  }))
              },
              {
                label: "Coding",
                apply: () =>
                  setState((current) => ({
                    ...current,
                    canReadFiles: true,
                    canExecuteShell: true,
                    shellMode: "approval_required",
                    requireApprovalForShell: true,
                    requireApprovalForDestructive: true,
                    requireApprovalForFileWrite: true
                  }))
              },
              {
                label: "Power user",
                apply: () =>
                  setState((current) => ({
                    ...current,
                    canReadFiles: true,
                    canExecuteShell: true,
                    shellMode: "full",
                    requireApprovalForShell: false,
                    requireApprovalForDestructive: true,
                    requireApprovalForFileWrite: true
                  }))
              }
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                className={`rounded-2xl border px-4 py-2 text-sm transition ${
                  inferredPreset === preset.label
                    ? "border-violet-400/40 bg-violet-500/20 text-white"
                    : "border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                }`}
                onClick={preset.apply}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {[
            {
              key: "canReadFiles" as const,
              title: "Read files in approved folders",
              description: "Lets the assistant read files from safe folders like Documents, Downloads, and Desktop."
            },
            {
              key: "canExecuteShell" as const,
              title: "Run terminal commands",
              description:
                "Lets the assistant request local commands on this computer when your shell policy allows it."
            },
            {
              key: "requireApprovalForShell" as const,
              title: "Always ask before terminal commands",
              description: "Recommended. Keeps command execution visible and under your control."
            },
            {
              key: "requireApprovalForDestructive" as const,
              title: "Always ask before risky changes",
              description: "Recommended. Prevents silent destructive actions."
            },
            {
              key: "requireApprovalForFileWrite" as const,
              title: "Always ask before writing files",
              description: "Keeps file changes reviewable before they happen."
            },
            {
              key: "canUseBrowserAutomation" as const,
              title: "Browser automation",
              description: "Future feature. Visible here now so the permission model stays easy to understand later."
            }
          ].map((item) => {
            const checked = state[item.key];

            return (
              <label
                key={item.key}
                className="rounded-[24px] border border-white/10 bg-white/5 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-white">
                      {item.title}
                    </div>
                    <p className="mt-2 text-sm leading-6 text-zinc-300">
                      {item.description}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(event) =>
                      setState((current) => ({
                        ...current,
                        [item.key]: event.target.checked
                      }))
                    }
                    className="mt-1 h-4 w-4 rounded border-white/20 bg-white/5"
                  />
                </div>
              </label>
            );
          })}
        </div>

        <div className="rounded-[26px] border border-white/10 bg-white/5 p-4">
          <div className="text-sm font-medium text-white">Shell policy</div>
          <p className="mt-2 text-sm leading-6 text-zinc-300">
            Choose how much freedom TaskMesh has when it needs the terminal.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            {[
              {
                value: "disabled",
                title: "Disabled",
                description: "TaskMesh cannot use shell commands on this device."
              },
              {
                value: "approval_required",
                title: "Always ask",
                description: "Recommended. Every shell command waits for approval first."
              },
              {
                value: "full",
                title: "Full runtime",
                description:
                  "Allow shell execution without per-command approval. Use only on devices you trust."
              }
            ].map((mode) => (
              <label
                key={mode.value}
                className={`rounded-[24px] border p-4 ${
                  state.shellMode === mode.value
                    ? "border-violet-400/40 bg-violet-500/15"
                    : "border-white/10 bg-white/5"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-white">{mode.title}</div>
                    <p className="mt-2 text-sm leading-6 text-zinc-300">
                      {mode.description}
                    </p>
                  </div>
                  <input
                    type="radio"
                    name="shellMode"
                    checked={state.shellMode === mode.value}
                    onChange={() =>
                      setState((current) => ({
                        ...current,
                        canExecuteShell: mode.value !== "disabled",
                        shellMode: mode.value,
                        requireApprovalForShell: mode.value !== "full"
                      }))
                    }
                    className="mt-1 h-4 w-4"
                  />
                </div>
              </label>
            ))}
          </div>
        </div>

        <div className="rounded-[26px] border border-white/10 bg-white/5 p-4">
          <div className="text-sm font-medium text-white">
            Approved read folders
          </div>
          <p className="mt-2 text-sm leading-6 text-zinc-300">
            This first agent-action MVP only reads inside the folders you allow
            here.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {["Desktop", "Documents", "Downloads"].map((scope) => {
              const checked = fileReadScopes.includes(scope);

              return (
                <label
                  key={scope}
                  className="rounded-[24px] border border-white/10 bg-white/5 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium text-white">
                        {scope}
                      </div>
                      <p className="mt-2 text-sm leading-6 text-zinc-300">
                        Allow TaskMesh to inspect this folder when you ask about
                        files in chat.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(event) =>
                        setFileReadScopes((current) =>
                          event.target.checked
                            ? [...current, scope]
                            : current.filter((entry) => entry !== scope)
                        )
                      }
                      className="mt-1 h-4 w-4 rounded border-white/20 bg-white/5"
                    />
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-2xl border border-violet-400/30 bg-[linear-gradient(135deg,rgba(139,92,246,0.30),rgba(34,211,238,0.12))] px-4 py-2.5 text-sm font-medium text-white shadow-[0_14px_34px_rgba(76,29,149,0.24)] transition hover:translate-y-[-1px]"
            onClick={async () => {
              setSaveState("saving");
              setMessage("");

              const res = await fetch("/api/permissions/profile", {
                method: "PUT",
                headers: {
                  "Content-Type": "application/json"
                },
                body: JSON.stringify({
                  deviceId: device.id,
                  ...state,
                  fileReadScopes
                })
              });

              const data = (await res.json().catch(() => ({}))) as {
                error?: string;
              };

              if (!res.ok) {
                setSaveState("idle");
                setMessage(data.error ?? "Could not save permissions.");
                return;
              }

              setSaveState("saved");
              setMessage("Permissions saved for this computer.");
              window.setTimeout(() => setSaveState("idle"), 1600);
            }}
          >
            {saveState === "saving"
              ? "Saving..."
              : saveState === "saved"
                ? "Saved"
                : "Save permissions"}
          </button>

          {message ? <div className="text-sm text-zinc-300">{message}</div> : null}
        </div>
      </div>
    </SurfaceCard>
  );
}

