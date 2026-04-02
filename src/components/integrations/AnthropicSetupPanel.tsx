"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ANTHROPIC_MODEL_OPTIONS,
  normalizeAnthropicModel
} from "@/lib/anthropic-models";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { StatusBadge } from "@/components/ui/StatusBadge";

const TEST_STATES = ["idle", "testing", "success", "error"] as const;
type TestState = (typeof TEST_STATES)[number];

export function AnthropicSetupPanel({
  connected = false,
  currentModel = null,
  onlineDeviceCount = 0
}: {
  connected?: boolean;
  currentModel?: string | null;
  onlineDeviceCount?: number;
}) {
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState<string>(ANTHROPIC_MODEL_OPTIONS[0]);
  const [testState, setTestState] = useState<TestState>("idle");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [serverMessage, setServerMessage] = useState("");
  const [storedMask, setStoredMask] = useState("");

  const maskedPreview = useMemo(() => {
    if (!apiKey && storedMask) return storedMask;
    if (!apiKey) return "No API key entered yet";
    if (apiKey.length <= 8) return apiKey;
    return `${apiKey.slice(0, 5)}...${apiKey.slice(-4)}`;
  }, [apiKey, storedMask]);
  const hasSavedConnection = Boolean(storedMask);
  const isReady = hasSavedConnection && testState === "success";

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/providers/anthropic", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        connection: null | {
          maskedLabel: string;
          defaultModel: string | null;
          testStatus: string | null;
          status: string;
        };
      };

      if (!data.connection) return;

      setStoredMask(data.connection.maskedLabel);
      if (data.connection.defaultModel) {
        setModel(normalizeAnthropicModel(data.connection.defaultModel));
      }
      if (data.connection.testStatus === "success") {
        setTestState("success");
      }
    })();
  }, []);

  return (
    <div className="space-y-4">
      <SurfaceCard
        title="Anthropic"
        description="Add your key, test it, and save the model you want TaskMesh to use."
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_0.9fr]">
          <div className="space-y-4">
            <label className="block">
              <div className="text-sm font-medium text-white">API key</div>
              <div className="mt-1 text-xs text-zinc-400">
                Your key is stored securely and only shown back in a masked form
                after you save it.
              </div>
              <input
                type="password"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                placeholder="sk-ant-..."
                className="mt-2 w-full rounded-2xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-white outline-none ring-0 placeholder:text-zinc-500 focus:border-violet-400/50"
              />
            </label>

            <label className="block">
              <div className="text-sm font-medium text-white">
                Model
              </div>
              <select
                value={model}
                onChange={(event) => setModel(event.target.value)}
                className="mt-2 w-full rounded-2xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-white outline-none focus:border-violet-400/50"
              >
                {ANTHROPIC_MODEL_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-2xl border border-violet-400/30 bg-[linear-gradient(135deg,rgba(139,92,246,0.30),rgba(34,211,238,0.12))] px-4 py-2.5 text-sm font-medium text-white shadow-[0_14px_34px_rgba(76,29,149,0.24)] transition hover:translate-y-[-1px]"
                disabled={testState === "testing" || !apiKey.trim()}
                onClick={async () => {
                  setServerMessage("");
                  setTestState("testing");

                  const res = await fetch("/api/providers/anthropic/test", {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                      apiKey,
                      defaultModel: model
                    })
                  });

                  const data = (await res.json().catch(() => ({}))) as {
                    ok?: boolean;
                    error?: string;
                  };

                  if (!res.ok || !data.ok) {
                    setTestState("error");
                    setServerMessage(
                      data.error ?? "Could not validate this Anthropic key."
                    );
                    return;
                  }

                  setTestState("success");
                  setServerMessage("Anthropic key validated successfully.");
                }}
              >
                {testState === "testing" ? "Testing..." : "Test key"}
              </button>
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
                disabled={saveState === "saving" || !apiKey.trim()}
                onClick={async () => {
                  setServerMessage("");
                  setSaveState("saving");

                  const res = await fetch("/api/providers/anthropic", {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                      apiKey,
                      defaultModel: model
                    })
                  });

                  const data = (await res.json().catch(() => ({}))) as {
                    error?: string;
                    connection?: {
                      maskedLabel: string;
                    };
                  };

                  if (!res.ok || !data.connection) {
                    setSaveState("idle");
                    setServerMessage(
                      data.error ?? "Could not save this provider connection."
                    );
                    return;
                  }

                  setStoredMask(data.connection.maskedLabel);
                  setApiKey("");
                  setSaveState("saved");
                  setServerMessage("Anthropic has been saved as your current provider.");
                  window.setTimeout(() => setSaveState("idle"), 1600);
                }}
              >
                {saveState === "saving"
                  ? "Saving..."
                  : saveState === "saved"
                    ? "Saved"
                    : "Save connection"}
              </button>
            </div>
          </div>

          <div className="rounded-[26px] border border-white/10 bg-white/5 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-medium text-white">
                Current settings
              </div>
              <StatusBadge
                tone={
                  connected || testState === "success"
                    ? "success"
                    : testState === "error"
                      ? "warning"
                      : "neutral"
                }
              >
                {connected || testState === "success"
                  ? "Connected"
                  : testState === "error"
                    ? "Needs key"
                    : "Not tested"}
              </StatusBadge>
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-start justify-between gap-4">
                <dt className="text-zinc-500">Saved key</dt>
                <dd className="font-mono text-xs text-zinc-200">
                  {maskedPreview}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-zinc-500">Current model</dt>
                <dd className="text-zinc-100">{currentModel ?? model}</dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-zinc-500">Online devices</dt>
                <dd className="text-zinc-100">{onlineDeviceCount}</dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-zinc-500">Status</dt>
                <dd className="max-w-[16rem] text-right text-zinc-100">
                  {connected
                    ? "Ready to use in chat."
                    : "Save a key to make Anthropic your current provider."}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </SurfaceCard>

      {testState === "success" ? (
        <div className="rounded-[24px] border border-emerald-400/25 bg-emerald-400/12 px-4 py-3 text-sm text-emerald-100">
          Anthropic looks ready. Your key worked and TaskMesh can use this
          connection for your account.
        </div>
      ) : null}

      {testState === "error" ? (
        <div className="rounded-[24px] border border-amber-400/25 bg-amber-400/12 px-4 py-3 text-sm text-amber-100">
          {serverMessage || "Add your Anthropic key before testing."}
        </div>
      ) : null}

      {serverMessage && testState !== "error" ? (
        <div className="rounded-[24px] border border-white/10 bg-white/5 px-4 py-3 text-sm text-zinc-200">
          {serverMessage}
        </div>
      ) : null}

    </div>
  );
}

