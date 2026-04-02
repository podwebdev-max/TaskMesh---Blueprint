"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SurfaceCard } from "@/components/ui/SurfaceCard";

type OSType = "macos" | "linux" | "windows" | "unknown";

type PairingResult =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "ready"; code: string; expiresAt: string }
  | { state: "error"; message: string };

const PROMPTS = [
  "Summarize my Downloads folder",
  "Find the largest files in Documents",
  "Read the latest text file on my Desktop",
  'Read "notes.txt" from my Desktop',
  'Create "notes.txt" on my Desktop saying "hello from TaskMesh"',
  'Append to "notes.txt" on my Desktop saying "another line"',
  'Replace "notes.txt" on my Desktop with content "fresh start"',
  "Show me my device status",
  "Run whoami on my computer",
  "Show the current time on my computer",
  "List my home folder on this computer"
];

type ChatMessage = {
  id: string;
  role: string;
  content: string;
  createdAt: string | Date;
  structuredMetadata?: unknown;
};

type ChatSession = {
  id: string;
  title: string;
  messages: ChatMessage[];
  activeDeviceId?: string | null;
  activeProviderConnectionId?: string | null;
};

type PendingApproval = {
  id: string;
  type: string;
  description: string;
  status: string;
  createdAt: string | Date;
};

type RichSegment =
  | { type: "text"; value: string }
  | { type: "code"; language: string; value: string };

function parseRichContent(content: string): RichSegment[] {
  const parts = content.split(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g);
  const segments: RichSegment[] = [];

  for (let index = 0; index < parts.length; index += 1) {
    if (index % 3 === 0) {
      const value = parts[index]?.trim();
      if (value) {
        segments.push({ type: "text", value });
      }
      continue;
    }

    const language = parts[index] || "text";
    const value = parts[index + 1];
    if (typeof value === "string") {
      segments.push({
        type: "code",
        language,
        value: value.trimEnd()
      });
    }
    index += 1;
  }

  return segments;
}

function extractFileInfo(content: string) {
  const fileMatch = content.match(/(?:^|\n)File:\s+([^\n]+)/);
  const pathMatch = content.match(/(?:^|\n)Path:\s+([^\n]+)/);

  return {
    fileName: fileMatch?.[1]?.trim() ?? null,
    path: pathMatch?.[1]?.trim() ?? null
  };
}

function renderRichText(content: string) {
  const segments = parseRichContent(content);
  const fileInfo = extractFileInfo(content);

  return (
    <div className="space-y-3">
      {fileInfo.fileName || fileInfo.path ? (
        <div className="rounded-[22px] border border-cyan-300/15 bg-[linear-gradient(135deg,rgba(34,211,238,0.14),rgba(15,23,42,0.32))] p-4">
          <div className="text-[11px] font-medium uppercase tracking-[0.18em] text-cyan-100/75">
            File result
          </div>
          {fileInfo.fileName ? (
            <div className="mt-2 text-sm font-medium text-white">{fileInfo.fileName}</div>
          ) : null}
          {fileInfo.path ? (
            <div className="mt-1 overflow-x-auto text-xs text-zinc-300">{fileInfo.path}</div>
          ) : null}
        </div>
      ) : null}
      {segments.map((segment, index) =>
        segment.type === "code" ? (
          <div
            key={`code-${index}`}
            className="overflow-hidden rounded-[22px] border border-white/10 bg-slate-950/80"
          >
            <div className="border-b border-white/10 px-4 py-2 text-[11px] uppercase tracking-[0.18em] text-zinc-400">
              {segment.language}
            </div>
            <pre className="overflow-x-auto px-4 py-4 text-xs leading-6 text-zinc-100">
              <code>{segment.value}</code>
            </pre>
          </div>
        ) : (
          <div key={`text-${index}`} className="space-y-3">
            {segment.value
              .split(/\n\n+/)
              .map((paragraph, paragraphIndex) =>
                paragraph.startsWith("File: ") || paragraph.startsWith("Path: ") ? null : (
                  <p key={`paragraph-${paragraphIndex}`} className="whitespace-pre-wrap">
                    {paragraph}
                  </p>
                )
              )}
          </div>
        )
      )}
    </div>
  );
}

function getMessageMeta(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const meta = value as Record<string, unknown>;

  return {
    providerType:
      typeof meta.providerType === "string" ? meta.providerType : undefined,
    model: typeof meta.model === "string" ? meta.model : undefined,
    state: typeof meta.state === "string" ? meta.state : undefined,
    toolName: typeof meta.toolName === "string" ? meta.toolName : undefined,
    approvalId: typeof meta.approvalId === "string" ? meta.approvalId : undefined,
    toolCallId: typeof meta.toolCallId === "string" ? meta.toolCallId : undefined,
    deviceId: typeof meta.deviceId === "string" ? meta.deviceId : undefined,
    sessionId: typeof meta.sessionId === "string" ? meta.sessionId : undefined
  };
}

function readPendingApprovalIntent(content: string) {
  return /awaiting your approval|awaiting approval|approve the action|approve (?:it|this action)|requires your approval|needs your approval/i.test(
    content
  );
}

function formatLastSeen(lastSeenAt?: string | null) {
  if (!lastSeenAt) return "No heartbeat yet";
  const date = new Date(lastSeenAt);
  if (Number.isNaN(date.getTime())) return "No heartbeat yet";
  return date.toLocaleString();
}

function formatHeartbeatAge(lastSeenAt?: string | null, now = Date.now()) {
  if (!lastSeenAt) return "No heartbeat yet";
  const seen = new Date(lastSeenAt).getTime();
  if (Number.isNaN(seen)) return "No heartbeat yet";

  const ageMs = Math.max(0, now - seen);
  const seconds = Math.floor(ageMs / 1000);
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds}s ago`;

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}

function getHeartbeatState(lastSeenAt?: string | null, now = Date.now()) {
  if (!lastSeenAt) {
    return {
      label: "No heartbeat yet",
      tone: "warning" as const,
      fresh: false
    };
  }

  const seen = new Date(lastSeenAt).getTime();

  if (Number.isNaN(seen)) {
    return {
      label: "No heartbeat yet",
      tone: "warning" as const,
      fresh: false
    };
  }

  const age = now - seen;

  if (age <= 20_000) {
    return {
      label: "Ready now",
      tone: "success" as const,
      fresh: true
    };
  }

  if (age <= 90_000) {
    return {
      label: "Recently seen",
      tone: "accent" as const,
      fresh: false
    };
  }

  return {
    label: "Needs reconnect",
    tone: "warning" as const,
    fresh: false
  };
}

async function createPairingCode() {
  const res = await fetch("/api/pairing/create", { method: "POST" });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? "Failed to create pairing code");
  }

  return (await res.json()) as { code: string; expiresAt: string };
}

function getDeviceOS(platform?: string | null): OSType {
  const value = (platform ?? "").toLowerCase();
  if (value.includes("mac")) return "macos";
  if (value.includes("darwin")) return "macos";
  if (value.includes("win")) return "windows";
  if (value.includes("linux")) return "linux";
  return "unknown";
}

function formatExpires(expiresAt: string) {
  const d = new Date(expiresAt);
  if (Number.isNaN(d.getTime())) return "soon";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function getReconnectCommand(input: {
  os: OSType;
  origin: string;
  code: string;
  existingDeviceId?: string | null;
}) {
  const existingDevicePrefix = input.existingDeviceId
    ? input.os === "windows"
      ? `set EXISTING_DEVICE_ID=${input.existingDeviceId} && `
      : `EXISTING_DEVICE_ID="${input.existingDeviceId}" `
    : "";

  if (input.os === "linux") {
    return `${existingDevicePrefix}BACKEND_URL="${input.origin}" FORCE_PAIRING=1 PAIRING_MODE=code PAIRING_CODE="${input.code}" ~/.local/share/taskmesh/bin/taskmesh-connector`;
  }

  if (input.os === "windows") {
    return `${existingDevicePrefix}set BACKEND_URL=${input.origin} && set FORCE_PAIRING=1 && set PAIRING_MODE=code && set PAIRING_CODE=${input.code} && "%APPDATA%\\TaskMesh\\bin\\taskmesh-connector.exe"`;
  }

  if (input.os === "macos") {
    return `${existingDevicePrefix}BACKEND_URL="${input.origin}" FORCE_PAIRING=1 PAIRING_MODE=code PAIRING_CODE="${input.code}" "$HOME/Library/Application Support/TaskMesh/bin/taskmesh-connector"`;
  }

  return `${existingDevicePrefix}BACKEND_URL="${input.origin}" FORCE_PAIRING=1 PAIRING_MODE=code PAIRING_CODE="${input.code}" taskmesh-connector`;
}

function getRestartCommand(os: OSType) {
  if (os === "linux") return "systemctl --user restart taskmesh-connector.service";
  if (os === "windows") return 'Start-ScheduledTask -TaskName "TaskMesh Connector"';
  if (os === "macos") return "launchctl kickstart -k gui/$(id -u)/com.taskmesh.connector";
  return "taskmesh-connector";
}

function getStopCommand(os: OSType) {
  if (os === "linux") return "systemctl --user disable --now taskmesh-connector.service";
  if (os === "windows") {
    return 'Stop-ScheduledTask -TaskName "TaskMesh Connector"';
  }
  if (os === "macos") {
    return "launchctl bootout gui/$(id -u)/com.taskmesh.connector";
  }
  return "pkill taskmesh-connector";
}

function getBackgroundRuntimeLabel(os: OSType) {
  if (os === "macos") return "LaunchAgent background service";
  if (os === "linux") return "systemd user service";
  if (os === "windows") return "Scheduled Task background service";
  return "background connector runtime";
}

export function ChatOverview({
  session,
  sessions,
  devices,
  providers
}: {
  session: ChatSession;
  sessions: Array<{
    id: string;
    title: string;
    updatedAt: string | Date;
    activeDeviceId: string | null;
    activeProviderConnectionId?: string | null;
  }>;
  devices: Array<{
    id: string;
    name: string;
    platform: string;
    status: string;
    lastSeenAt: string | null;
  }>;
  providers: Array<{
    id: string;
    providerType: string;
    status: string;
    defaultModel: string | null;
    maskedLabel: string;
    testStatus: string | null;
  }>;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>(session.messages);
  const [deviceRecords, setDeviceRecords] = useState(devices);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [activeDeviceId, setActiveDeviceId] = useState<string | null>(
    session.activeDeviceId ?? null
  );
  const [activeProviderConnectionId, setActiveProviderConnectionId] = useState<string | null>(
    session.activeProviderConnectionId ?? null
  );
  const [savingTargets, setSavingTargets] = useState(false);
  const [origin, setOrigin] = useState("http://127.0.0.1:3004");
  const [pairingResult, setPairingResult] = useState<PairingResult>({ state: "idle" });
  const [copiedValue, setCopiedValue] = useState<string | null>(null);
  const [showReconnectModal, setShowReconnectModal] = useState(false);
  const [showHeartbeatModal, setShowHeartbeatModal] = useState(false);
  const [reconnectCompleted, setReconnectCompleted] = useState(false);
  const [showConnectDeviceModal, setShowConnectDeviceModal] = useState(false);
  const [showChatPicker, setShowChatPicker] = useState(false);
  const [heartbeatNow, setHeartbeatNow] = useState(() => Date.now());
  const [heartbeatHistory, setHeartbeatHistory] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    for (const device of devices) {
      if (device.lastSeenAt) {
        initial[device.id] = [device.lastSeenAt];
      }
    }
    return initial;
  });
  const messagesViewportRef = useRef<HTMLDivElement | null>(null);
  const shouldStickToBottomRef = useRef(true);

  const deviceMap = useMemo(
    () => new Map(deviceRecords.map((device) => [device.id, device])),
    [deviceRecords]
  );
  const providerMap = useMemo(
    () => new Map(providers.map((provider) => [provider.id, provider])),
    [providers]
  );
  const activeDevice = activeDeviceId ? deviceMap.get(activeDeviceId) ?? null : null;
  const activeProvider = activeProviderConnectionId
    ? providerMap.get(activeProviderConnectionId) ?? null
    : null;
  const providerReady = Boolean(activeProvider && activeProvider.status === "connected");
  const heartbeatState = getHeartbeatState(activeDevice?.lastSeenAt, heartbeatNow);
  const chatReady = Boolean(activeDevice && heartbeatState.fresh && providerReady);
  const hasConversation = messages.length > 0;
  const hasQueuedToolResult = useMemo(
    () =>
      messages.some((entry) => {
        const meta = getMessageMeta(entry.structuredMetadata);
        return (
          entry.role === "assistant" &&
          meta?.providerType === "taskmesh_tool" &&
          meta.state === "queued"
        );
      }),
    [messages]
  );
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);
  const [approvalActionId, setApprovalActionId] = useState<string | null>(null);
  const [pendingApprovals, setPendingApprovals] = useState<PendingApproval[]>([]);

  async function loadPendingApprovals() {
    const res = await fetch(`/api/approvals/pending?sessionId=${session.id}`, {
      cache: "no-store"
    });
    if (!res.ok) return;
    const data = (await res.json().catch(() => ({}))) as {
      approvals?: PendingApproval[];
    };
    setPendingApprovals(Array.isArray(data.approvals) ? data.approvals : []);
  }
  const activeDeviceOS = getDeviceOS(activeDevice?.platform);
  const reconnectCommand =
    pairingResult.state === "ready"
      ? getReconnectCommand({
          os: activeDeviceOS,
          origin,
          code: pairingResult.code,
          existingDeviceId: activeDevice?.id ?? null
        })
      : "";
  const restartCommand = getRestartCommand(activeDeviceOS);
  const stopCommand = getStopCommand(activeDeviceOS);
  const topStatusLabel = chatReady
    ? "Ready"
    : !providerReady
      ? "Connect provider"
      : !activeDevice
        ? "Choose device"
        : !heartbeatState.fresh
          ? "Reconnect device"
          : "Almost ready";
  const sendButtonLabel = sending
    ? "Sending..."
    : !providerReady
      ? "Connect provider"
      : !activeDevice
        ? "Choose device"
        : !heartbeatState.fresh
          ? "Reconnect device"
          : "Send";
  const hasSelectableDevice = deviceRecords.length > 0;
  const installCommand =
    activeDeviceOS === "windows"
      ? `powershell -ExecutionPolicy Bypass -Command "irm '${origin}/install/windows.ps1' | iex"`
      : `curl -fsSL "${origin}/install/${activeDeviceOS === "linux" ? "linux.sh" : "macos.sh"}" | BASE_URL="${origin}" bash`;

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setHeartbeatNow(Date.now());
    }, 5000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    setMessages(session.messages);
    shouldStickToBottomRef.current = true;
  }, [session.messages]);

  useEffect(() => {
    let cancelled = false;
    async function refreshPendingApprovals() {
      const res = await fetch(`/api/approvals/pending?sessionId=${session.id}`, {
        cache: "no-store"
      });
      if (!res.ok) return;
      const data = (await res.json().catch(() => ({}))) as {
        approvals?: PendingApproval[];
      };
      if (!cancelled) {
        setPendingApprovals(Array.isArray(data.approvals) ? data.approvals : []);
      }
    }

    void refreshPendingApprovals();
    const interval = window.setInterval(refreshPendingApprovals, 4000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [session.id]);

  useEffect(() => {
    return () => {
      if (pendingApprovals.length === 0) {
        return;
      }

      void fetch("/api/approvals/reject-pending-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          sessionId: session.id,
          reason: "Pending chat approvals were automatically rejected when the user left chat."
        }),
        keepalive: true
      });
    };
  }, [pendingApprovals.length, session.id]);

  useEffect(() => {
    const viewport = messagesViewportRef.current;
    if (!viewport || !shouldStickToBottomRef.current) {
      return;
    }

    viewport.scrollTop = viewport.scrollHeight;
  }, [messages]);

  useEffect(() => {
    setDeviceRecords(devices);
    setHeartbeatHistory((current) => {
      const next = { ...current };
      for (const device of devices) {
        if (!device.lastSeenAt) continue;
        const existing = next[device.id] ?? [];
        if (existing[0] !== device.lastSeenAt) {
          next[device.id] = [device.lastSeenAt, ...existing].slice(0, 6);
        }
      }
      return next;
    });
  }, [devices]);

  useEffect(() => {
    setActiveDeviceId(session.activeDeviceId ?? null);
  }, [session.activeDeviceId]);

  useEffect(() => {
    setActiveProviderConnectionId(session.activeProviderConnectionId ?? null);
  }, [session.activeProviderConnectionId]);

  useEffect(() => {
    setPairingResult({ state: "idle" });
    setCopiedValue(null);
    setShowReconnectModal(false);
    setReconnectCompleted(false);
  }, [activeDevice?.id]);

  useEffect(() => {
    if (heartbeatState.fresh && showReconnectModal) {
      setReconnectCompleted(true);
    }
  }, [heartbeatState.fresh, showReconnectModal]);

  useEffect(() => {
    if (!reconnectCompleted) {
      return;
    }

    const closeTimer = window.setTimeout(() => {
      setShowReconnectModal(false);
      setReconnectCompleted(false);
      setPairingResult({ state: "idle" });
      setCopiedValue(null);
    }, 1800);

    return () => window.clearTimeout(closeTimer);
  }, [reconnectCompleted]);

  const saveTargets = async (next: {
    deviceId?: string | null;
    providerConnectionId?: string | null;
  }) => {
    setSavingTargets(true);
    await fetch("/api/chat/session", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        sessionId: session.id,
        activeDeviceId:
          next.deviceId !== undefined ? next.deviceId : activeDeviceId,
        activeProviderConnectionId:
          next.providerConnectionId !== undefined
            ? next.providerConnectionId
            : activeProviderConnectionId
      })
    });
    setSavingTargets(false);
    router.refresh();
  };

  useEffect(() => {
    if (!hasQueuedToolResult) {
      return;
    }

    let cancelled = false;

    const poll = async () => {
      const res = await fetch(
        `/api/chat/session?sessionId=${encodeURIComponent(session.id)}`,
        {
          cache: "no-store"
        }
      );

      if (!res.ok) {
        return;
      }

      const data = (await res.json()) as {
        session?: ChatSession;
      };

      if (!data.session || cancelled) {
        return;
      }

      setMessages((current) => {
        const currentIds = current.map((entry) => entry.id).join(",");
        const nextIds = data.session!.messages.map((entry) => entry.id).join(",");

        return currentIds === nextIds ? current : data.session!.messages;
      });
    };

    void poll();
    const id = window.setInterval(() => {
      void poll();
    }, 2500);

    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [hasQueuedToolResult, session.id]);

  const copyText = async (value: string, key: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedValue(key);
    window.setTimeout(() => {
      setCopiedValue((current) => (current === key ? null : current));
    }, 1500);
  };

  const openReconnectModal = async () => {
    setShowReconnectModal(true);

    if (pairingResult.state === "ready" || pairingResult.state === "loading") {
      return;
    }

    try {
      setPairingResult({ state: "loading" });
      const data = await createPairingCode();
      setPairingResult({
        state: "ready",
        code: data.code,
        expiresAt: data.expiresAt
      });
    } catch (error) {
      setPairingResult({
        state: "error",
        message: error instanceof Error ? error.message : "Failed to create pairing code"
      });
    }
  };

  useEffect(() => {
    const shouldPollDevices =
      Boolean(activeDevice && !heartbeatState.fresh) || hasQueuedToolResult;

    if (!shouldPollDevices) {
      return;
    }

    let cancelled = false;

    const pollDevices = async () => {
      const res = await fetch("/api/devices", {
        cache: "no-store"
      });

      if (!res.ok || cancelled) {
        return;
      }

      const data = (await res.json()) as {
        devices?: Array<{
          id: string;
          name: string;
          platform: string;
          status: string;
          lastSeenAt: string | Date | null;
        }>;
      };

      if (!data.devices || cancelled) {
        return;
      }

      const nextDevices = data.devices;

      setDeviceRecords(
        nextDevices.map((device) => ({
          ...device,
          lastSeenAt:
            typeof device.lastSeenAt === "string"
              ? device.lastSeenAt
              : device.lastSeenAt
                ? new Date(device.lastSeenAt).toISOString()
                : null
        }))
      );
      setHeartbeatHistory((current) => {
        const next = { ...current };
        for (const device of nextDevices) {
          const normalizedLastSeen =
            typeof device.lastSeenAt === "string"
              ? device.lastSeenAt
              : device.lastSeenAt
                ? new Date(device.lastSeenAt).toISOString()
                : null;
          if (!normalizedLastSeen) continue;
          const existing = next[device.id] ?? [];
          if (existing[0] !== normalizedLastSeen) {
            next[device.id] = [normalizedLastSeen, ...existing].slice(0, 6);
          }
        }
        return next;
      });
    };

    void pollDevices();
    const id = window.setInterval(() => {
      void pollDevices();
    }, 2500);

    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [activeDevice, heartbeatState.fresh, hasQueuedToolResult]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Live Chat"
        title="Chat"
        description={
          hasConversation
            ? "Continue the conversation with your selected device."
            : "Pick a provider, pick a device, and start talking."
        }
        actions={
          <>
            <StatusBadge tone={chatReady ? "success" : "warning"}>{topStatusLabel}</StatusBadge>
            <StatusBadge tone="accent">
              {activeDevice ? activeDevice.name : "Choose device"}
            </StatusBadge>
          </>
        }
      />

      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-[28px] border border-white/10 bg-white/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="text-xs uppercase tracking-[0.14em] text-zinc-500">Conversation</div>
            <div className="mt-1 truncate text-sm font-medium text-white">
              {session.title || "Untitled chat"}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-zinc-100 transition hover:bg-white/10"
                onClick={() => setShowChatPicker((current) => !current)}
              >
                {showChatPicker ? "Hide chats" : `Chats (${sessions.length})`}
              </button>
              {showChatPicker ? (
                <>
                  <button
                    type="button"
                    aria-label="Close chat picker"
                    className="fixed inset-0 z-30 bg-transparent"
                    onClick={() => setShowChatPicker(false)}
                  />
                  <div className="absolute right-0 top-[calc(100%+0.75rem)] z-40 w-[min(34rem,calc(100vw-2rem))] rounded-[30px] border border-white/10 bg-[linear-gradient(180deg,rgba(15,23,42,0.96),rgba(2,6,23,0.96))] p-4 shadow-[0_32px_120px_rgba(2,6,23,0.6)] backdrop-blur-2xl">
                    <div className="mb-3 flex items-center justify-between gap-3 px-2">
                      <div>
                        <div className="text-sm font-medium text-white">Saved chats</div>
                        <div className="mt-1 text-xs text-zinc-400">
                          Switch conversations without keeping them pinned on screen.
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowChatPicker(false)}
                        className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-zinc-200 transition hover:bg-white/10"
                      >
                        Close
                      </button>
                    </div>
                    <div className="max-h-[26rem] space-y-2 overflow-y-auto pr-1">
                      {sessions.map((entry) => {
                        const targetDevice = entry.activeDeviceId
                          ? deviceMap.get(entry.activeDeviceId) ?? null
                          : null;
                        const targetProvider = entry.activeProviderConnectionId
                          ? providerMap.get(entry.activeProviderConnectionId) ?? null
                          : null;

                        return (
                          <div
                            key={entry.id}
                            className={`rounded-[24px] border px-4 py-4 transition ${
                              entry.id === session.id
                                ? "border-violet-400/25 bg-[linear-gradient(135deg,rgba(139,92,246,0.22),rgba(34,211,238,0.10))] text-white shadow-[0_10px_30px_rgba(76,29,149,0.24)]"
                                : "border-white/10 bg-white/5 text-zinc-100 hover:bg-white/10"
                            }`}
                          >
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                              <button
                                type="button"
                                className="min-w-0 flex-1 text-left"
                                onClick={() => {
                                  setShowChatPicker(false);
                                  router.push(`/chat?session=${encodeURIComponent(entry.id)}`);
                                }}
                              >
                                <div className="truncate text-sm font-medium">
                                  {entry.title || "Untitled chat"}
                                </div>
                                <div
                                  className={`mt-1 text-xs ${
                                    entry.id === session.id ? "text-zinc-200" : "text-zinc-400"
                                  }`}
                                >
                                  {targetDevice ? targetDevice.name : "No device"}
                                  {" · "}
                                  {targetProvider ? targetProvider.providerType : "No provider"}
                                </div>
                                <div
                                  className={`mt-1 text-xs ${
                                    entry.id === session.id ? "text-zinc-300" : "text-zinc-500"
                                  }`}
                                >
                                  Updated {new Date(entry.updatedAt).toLocaleString()}
                                </div>
                              </button>
                              <button
                                type="button"
                                className="text-left text-xs text-zinc-400 transition hover:text-white"
                                disabled={deletingSessionId === entry.id}
                                onClick={async () => {
                                  setDeletingSessionId(entry.id);
                                  await fetch(
                                    `/api/chat/session?sessionId=${encodeURIComponent(entry.id)}`,
                                    { method: "DELETE" }
                                  );
                                  if (entry.id === session.id) {
                                    router.push("/chat");
                                  } else {
                                    router.refresh();
                                  }
                                  setDeletingSessionId(null);
                                }}
                              >
                                {deletingSessionId === entry.id ? "Deleting..." : "Delete"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : null}
            </div>
            <button
              type="button"
              className="inline-flex items-center justify-center rounded-xl border border-violet-400/30 bg-[linear-gradient(135deg,rgba(139,92,246,0.30),rgba(34,211,238,0.12))] px-4 py-2 text-sm font-medium text-white shadow-[0_14px_34px_rgba(76,29,149,0.24)] transition hover:translate-y-[-1px]"
              onClick={async () => {
                const response = await fetch("/api/chat/session", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json"
                  },
                  body: JSON.stringify({ title: "New chat" })
                });
                const data = (await response.json()) as { session?: { id: string } };
                if (data.session?.id) {
                  router.push(`/chat?session=${encodeURIComponent(data.session.id)}`);
                } else {
                  router.refresh();
                }
              }}
            >
              New chat
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <SurfaceCard
            title="Live chat"
            description={
              hasConversation
                ? "You are inside an active chat."
                : "Choose a provider and connected device, then start talking."
            }
            className="xl:h-[calc(100dvh-10.5rem)]"
            bodyClassName="flex min-h-0 flex-col"
          >
            <div className="flex h-full min-h-[42rem] flex-col gap-5">
              {!hasConversation ? (
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                  <div>
                    <label className="mb-2 block text-xs font-medium uppercase tracking-[0.14em] text-zinc-500">
                      Provider
                    </label>
                    <select
                      value={activeProviderConnectionId ?? ""}
                      disabled={savingTargets}
                      onChange={async (event) => {
                        const nextProviderConnectionId = event.target.value || null;
                        setActiveProviderConnectionId(nextProviderConnectionId);
                        await saveTargets({ providerConnectionId: nextProviderConnectionId });
                      }}
                      className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none focus:border-violet-400/50"
                    >
                      <option value="">No provider selected</option>
                      {providers.map((provider) => (
                        <option key={provider.id} value={provider.id}>
                          {provider.providerType} {provider.defaultModel ? `(${provider.defaultModel})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-2 block text-xs font-medium uppercase tracking-[0.14em] text-zinc-500">
                      Connected device
                    </label>
                    <select
                      value={activeDeviceId ?? ""}
                      disabled={savingTargets || !hasSelectableDevice}
                      onChange={async (event) => {
                        const nextDeviceId = event.target.value || null;
                        setActiveDeviceId(nextDeviceId);
                        await saveTargets({ deviceId: nextDeviceId });
                      }}
                      className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none focus:border-violet-400/50"
                    >
                      <option value="">No device selected</option>
                      {devices.map((device) => (
                        <option key={device.id} value={device.id}>
                          {device.name} ({device.platform}, {device.status})
                        </option>
                      ))}
                    </select>
                    {!hasSelectableDevice ? (
                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={() => setShowConnectDeviceModal(true)}
                          className="inline-flex items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/20 px-3 py-2 text-xs font-medium text-white transition hover:bg-violet-500/28"
                        >
                          Connect new device
                        </button>
                      </div>
                    ) : null}
                  </div>
                  <div className="flex items-end">
                    <div className="w-full rounded-[24px] border border-white/10 bg-white/5 px-4 py-3 text-sm text-zinc-200">
                      {chatReady
                        ? "Live"
                        : !providerReady
                          ? "Connect a provider"
                          : !activeDevice
                            ? "Choose a device"
                            : !heartbeatState.fresh
                              ? "Not ready yet"
                              : "Almost ready"}
                    </div>
                  </div>
                </div>
              ) : null}

              {!hasConversation ? (
                <div className="rounded-[28px] border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
                  {chatReady
                    ? `Chat is live with ${activeDevice?.name} using ${activeProvider?.providerType}.`
                    : !providerReady
                      ? "Pick or connect a provider in Integrations before starting chat."
                      : !hasSelectableDevice
                        ? "Connect a computer first so new chats have somewhere to send local work."
                        : !activeDevice
                        ? "Choose which connected computer this chat should control."
                        : !heartbeatState.fresh
                          ? `${activeDevice.name} is not ready yet. Use reconnect to link it again, then come right back to chat.`
                          : "Finish setup to start chatting."}
                  {!hasSelectableDevice ? (
                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => setShowConnectDeviceModal(true)}
                        className="inline-flex items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/20 px-3 py-2 text-xs font-medium text-white transition hover:bg-violet-500/28"
                      >
                        Connect new device
                      </button>
                    </div>
                  ) : null}
                  {hasSelectableDevice && activeDevice && !heartbeatState.fresh ? (
                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => void openReconnectModal()}
                        className="inline-flex items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/20 px-3 py-2 text-xs font-medium text-white transition hover:bg-violet-500/28"
                      >
                        Reconnect device
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-300">
                  <StatusBadge tone={providerReady ? "success" : "warning"}>
                    {activeProvider?.providerType ?? "No provider"}
                  </StatusBadge>
                  <button
                    type="button"
                    onClick={() => setShowHeartbeatModal(true)}
                    className="rounded-full transition hover:opacity-90"
                    disabled={!activeDevice}
                  >
                    <StatusBadge tone={heartbeatState.tone}>
                      {activeDevice?.name ?? "No device"}
                    </StatusBadge>
                  </button>
                  {activeDevice ? (
                    <button
                      type="button"
                      onClick={() => setShowHeartbeatModal(true)}
                      className="rounded-full transition hover:opacity-90"
                    >
                      <StatusBadge tone={heartbeatState.tone}>{heartbeatState.label}</StatusBadge>
                    </button>
                  ) : null}
                </div>
              )}

              {hasConversation && activeDevice && !heartbeatState.fresh ? (
                <div className="rounded-[24px] border border-amber-400/20 bg-amber-500/10 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium text-white">
                        {activeDevice.name} needs attention before chat can continue
                      </div>
                      <p className="mt-1 text-sm leading-6 text-zinc-300">
                        Last seen {formatLastSeen(activeDevice.lastSeenAt)}. Reconnect or wake this
                        computer from the proper device screens, then this notice will disappear.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <Link
                        href={`/devices/${encodeURIComponent(activeDevice.id)}`}
                        className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-zinc-100 transition hover:bg-white/10"
                      >
                        Open device
                      </Link>
                      <button
                        type="button"
                        onClick={() => void openReconnectModal()}
                        className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-zinc-100 transition hover:bg-white/10"
                      >
                        Reconnect
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}

              <div
                ref={messagesViewportRef}
                onScroll={(event) => {
                  const element = event.currentTarget;
                  const distanceFromBottom =
                    element.scrollHeight - element.scrollTop - element.clientHeight;
                  shouldStickToBottomRef.current = distanceFromBottom < 120;
                }}
                className="min-h-0 flex-1 space-y-5 overflow-y-auto px-2 py-2"
              >
                {messages.length === 0 ? (
                  <div className="rounded-[28px] border border-dashed border-white/15 bg-white/5 px-6 py-10 text-center">
                    <div className="text-sm font-medium text-white">
                      Start a conversation
                    </div>
                    <p className="mx-auto mt-2 max-w-md text-sm text-zinc-300">
                      Pick your provider and device, then send the first message.
                    </p>
                    <div className="mt-6 flex flex-wrap justify-center gap-2">
                      {PROMPTS.slice(0, 6).map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs text-zinc-200 transition hover:bg-white/10"
                          onClick={() => setMessage(prompt)}
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((entry) => {
                    const meta = getMessageMeta(entry.structuredMetadata);
                    const inferredApproval =
                      entry.role === "assistant" && readPendingApprovalIntent(entry.content)
                        ? pendingApprovals[0] ?? null
                        : null;
                    const approvalId = meta?.approvalId ?? inferredApproval?.id ?? null;
                    const matchingPendingApproval = approvalId
                      ? pendingApprovals.find((approval) => approval.id === approvalId) ?? null
                      : null;
                    const resolvedApprovalState = approvalId
                      ? messages.find((candidate) => {
                          if (candidate.id === entry.id) return false;
                          const candidateMeta = getMessageMeta(candidate.structuredMetadata);
                          return (
                            candidate.role === "assistant" &&
                            candidateMeta?.approvalId === approvalId &&
                            (candidateMeta.state === "queued" || candidateMeta.state === "rejected")
                          );
                        })
                      : null;
                    const resolvedApprovalMeta = resolvedApprovalState
                      ? getMessageMeta(resolvedApprovalState.structuredMetadata)
                      : null;
                    const isAwaitingApproval =
                      Boolean(matchingPendingApproval) ||
                      (!approvalId &&
                        Boolean(inferredApproval) &&
                        entry.role === "assistant" &&
                        readPendingApprovalIntent(entry.content)) ||
                      (!approvalId &&
                        entry.role === "assistant" &&
                        pendingApprovals.length > 0 &&
                        readPendingApprovalIntent(entry.content));

                    return (
                      <div
                        key={entry.id}
                        className={`rounded-[30px] px-5 py-4 text-sm shadow-[0_16px_40px_rgba(2,6,23,0.22)] ${
                          entry.role === "user"
                            ? "ml-auto max-w-[88%] border border-violet-400/25 bg-[linear-gradient(135deg,rgba(139,92,246,0.24),rgba(34,211,238,0.10))] text-white"
                            : "max-w-[92%] border border-white/10 bg-white/6 text-zinc-100"
                        }`}
                      >
                        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.14em] opacity-70">
                          <span>{entry.role}</span>
                        </div>
                        <div>{renderRichText(entry.content)}</div>
                        {entry.role === "assistant" && (meta || isAwaitingApproval) ? (
                          <>
                            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs opacity-70">
                              {isAwaitingApproval
                                ? `Waiting for approval${meta?.toolName ? `: ${meta.toolName}` : ""}`
                                : resolvedApprovalMeta?.state === "queued"
                                ? `Approved${meta?.toolName ? `: ${meta.toolName}` : ""}`
                                : resolvedApprovalMeta?.state === "rejected"
                                  ? `Rejected${meta?.toolName ? `: ${meta.toolName}` : ""}`
                                : meta?.state === "queued"
                                ? "Waiting for your connected computer"
                                : meta?.state === "completed" && meta.toolName
                                  ? `Completed tool: ${meta.toolName}`
                                : meta?.providerType === "anthropic"
                                  ? `Answered with ${meta.model || "Anthropic"}`
                                  : meta?.providerType === "taskmesh_tool"
                                    ? `Used TaskMesh tool: ${meta.model || "tool"}`
                                    : meta?.state === "provider_not_connected"
                                      ? "Provider not connected"
                                      : meta?.state === "provider_error"
                                        ? "Provider request failed"
                                        : meta?.state === "tool_error"
                                          ? `Tool failed${meta.toolName ? `: ${meta.toolName}` : ""}`
                                          : null}
                            </div>
                            {isAwaitingApproval ? (
                              <div className="mt-4 rounded-[24px] border border-amber-300/20 bg-[linear-gradient(135deg,rgba(251,191,36,0.16),rgba(15,23,42,0.45))] p-4 shadow-[0_16px_40px_rgba(15,23,42,0.28)]">
                                <div className="flex flex-wrap items-center gap-2">
                                  <StatusBadge tone="warning">Approval needed</StatusBadge>
                                  {meta?.toolName ? (
                                    <span className="text-xs uppercase tracking-[0.14em] text-amber-100/80">
                                      {meta.toolName.replaceAll("_", " ")}
                                    </span>
                                  ) : null}
                                </div>
                                <div className="mt-3 text-sm font-medium text-white">
                                  Allow TaskMesh to continue this action?
                                </div>
                                <p className="mt-2 text-sm leading-6 text-zinc-200/85">
                                  Approve here and TaskMesh will immediately continue with the
                                  action on {activeDevice?.name ?? "your connected computer"}.
                                </p>
                                <div className="mt-4 flex flex-wrap gap-3">
                                  {!approvalId ? (
                                    <div className="text-sm text-amber-50/85">
                                      Loading approval actions...
                                    </div>
                                  ) : null}
                                  {approvalId ? (
                                    <>
                                  <button
                                    type="button"
                                    disabled={approvalActionId === approvalId}
                                    className="inline-flex items-center justify-center rounded-2xl bg-white px-4 py-2.5 text-sm font-medium text-slate-900 transition hover:bg-zinc-100 disabled:opacity-60"
                                    onClick={async () => {
                                      setApprovalActionId(approvalId);
                                      await fetch("/api/approvals/resolve", {
                                        method: "POST",
                                        headers: { "Content-Type": "application/json" },
                                        body: JSON.stringify({
                                          approvalId,
                                          decision: "approved"
                                        })
                                      });
                                      setMessages((current) =>
                                        current.map((messageEntry) =>
                                          messageEntry.id === entry.id
                                            ? {
                                                ...messageEntry,
                                                content:
                                                  "Approved in chat. TaskMesh is now continuing this action on your connected computer.",
                                                structuredMetadata: {
                                                  ...(typeof messageEntry.structuredMetadata === "object" &&
                                                  messageEntry.structuredMetadata &&
                                                  !Array.isArray(messageEntry.structuredMetadata)
                                                    ? messageEntry.structuredMetadata
                                                    : {}),
                                                  state: "queued"
                                                }
                                              }
                                            : messageEntry
                                        )
                                      );
                                      setPendingApprovals((current) =>
                                        current.filter((approval) => approval.id !== approvalId)
                                      );
                                      setApprovalActionId(null);
                                      void loadPendingApprovals();
                                      router.refresh();
                                    }}
                                  >
                                    {approvalActionId === approvalId ? "Approving..." : "Approve"}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={approvalActionId === approvalId}
                                    className="inline-flex items-center justify-center rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/10 disabled:opacity-60"
                                    onClick={async () => {
                                      setApprovalActionId(approvalId);
                                      await fetch("/api/approvals/resolve", {
                                        method: "POST",
                                        headers: { "Content-Type": "application/json" },
                                        body: JSON.stringify({
                                          approvalId,
                                          decision: "rejected"
                                        })
                                      });
                                      setMessages((current) =>
                                        current.map((messageEntry) =>
                                          messageEntry.id === entry.id
                                            ? {
                                                ...messageEntry,
                                                content:
                                                  "Rejected in chat. TaskMesh will not run that action.",
                                                structuredMetadata: {
                                                  ...(typeof messageEntry.structuredMetadata === "object" &&
                                                  messageEntry.structuredMetadata &&
                                                  !Array.isArray(messageEntry.structuredMetadata)
                                                    ? messageEntry.structuredMetadata
                                                    : {}),
                                                  state: "rejected"
                                                }
                                              }
                                            : messageEntry
                                        )
                                      );
                                      setPendingApprovals((current) =>
                                        current.filter((approval) => approval.id !== approvalId)
                                      );
                                      setApprovalActionId(null);
                                      void loadPendingApprovals();
                                      router.refresh();
                                    }}
                                  >
                                    {approvalActionId === approvalId ? "Rejecting..." : "Reject"}
                                  </button>
                                    </>
                                  ) : null}
                                </div>
                              </div>
                            ) : null}
                          </>
                        ) : null}
                      </div>
                    );
                  })
                )}
              </div>

              <form
                className="border-t border-white/10 pt-4 pb-4"
                onSubmit={async (event) => {
                  event.preventDefault();
                  if (!message.trim()) return;
                  if (!activeDeviceId || !activeProviderConnectionId) return;

                  setSending(true);
                  const pendingMessage = message.trim();
                  setMessage("");

                  const response = await fetch("/api/chat/message", {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                      sessionId: session.id,
                      content: pendingMessage
                    })
                  });

                  if (!response.ok || !response.body) {
                    setSending(false);
                    router.refresh();
                    return;
                  }

                  const reader = response.body.getReader();
                  const decoder = new TextDecoder();
                  let buffer = "";
                  let activeAssistantId: string | null = null;

                  const appendAssistantIfNeeded = (meta?: unknown) => {
                    setMessages((current) => {
                      const existing = activeAssistantId
                        ? current.find((entry) => entry.id === activeAssistantId)
                        : null;

                      if (existing) {
                        return current;
                      }

                      const nextId = `streaming-assistant-${Date.now()}`;
                      activeAssistantId = nextId;

                      return [
                        ...current,
                        {
                          id: nextId,
                          role: "assistant",
                          content: "",
                          createdAt: new Date().toISOString(),
                          structuredMetadata: meta ?? null
                        }
                      ];
                    });
                  };

                  while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;

                    buffer += decoder.decode(value, { stream: true });
                    const lines = buffer.split("\n");
                    buffer = lines.pop() ?? "";

                    for (const line of lines) {
                      if (!line.trim()) continue;

                      const event = JSON.parse(line) as
                        | {
                            type: "user_message";
                            message: ChatMessage;
                          }
                        | {
                            type: "assistant_start";
                            meta?: unknown;
                          }
                        | {
                            type: "assistant_delta";
                            delta: string;
                          }
                        | {
                            type: "assistant_done";
                            message: ChatMessage;
                          };

                      if (event.type === "user_message") {
                        setMessages((current) => [...current, event.message]);
                      }

                      if (event.type === "assistant_start") {
                        appendAssistantIfNeeded(event.meta);
                      }

                      if (event.type === "assistant_delta") {
                        appendAssistantIfNeeded();
                        setMessages((current) =>
                          current.map((entry) =>
                            entry.id === activeAssistantId
                              ? {
                                  ...entry,
                                  content: entry.content + event.delta
                                }
                              : entry
                          )
                        );
                      }

                      if (event.type === "assistant_done") {
                        if (readPendingApprovalIntent(event.message.content)) {
                          void loadPendingApprovals();
                        }
                        setMessages((current) =>
                          current.map((entry) =>
                            entry.id === activeAssistantId ? event.message : entry
                          )
                        );
                      }
                    }
                  }

                  setSending(false);
                  router.refresh();
                }}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <textarea
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder={
                      activeDevice
                        ? `Message ${activeDevice.name}...`
                        : "Choose a device before sending a message..."
                    }
                    rows={2}
                    className="h-24 min-h-[5.5rem] max-h-32 flex-1 resize-none rounded-[24px] border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-violet-400/50"
                  />
                  <button
                    type="submit"
                    disabled={sending || !chatReady}
                    className="inline-flex h-12 shrink-0 items-center justify-center self-stretch rounded-[24px] border border-violet-400/30 bg-[linear-gradient(135deg,rgba(139,92,246,0.30),rgba(34,211,238,0.12))] px-5 text-sm font-medium text-white shadow-[0_16px_36px_rgba(76,29,149,0.24)] transition hover:translate-y-[-1px] disabled:opacity-60 sm:self-auto"
                  >
                    {sendButtonLabel}
                  </button>
                </div>
              </form>
            </div>
          </SurfaceCard>
        </div>
      </div>

      {showReconnectModal && activeDevice ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-md">
          <div className="w-full max-w-2xl rounded-[32px] border border-white/10 bg-[linear-gradient(180deg,rgba(15,23,42,0.96),rgba(2,6,23,0.96))] p-6 shadow-[0_32px_120px_rgba(2,6,23,0.6)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium uppercase tracking-[0.18em] text-violet-200/80">
                  {reconnectCompleted ? "Connected" : "Reconnect device"}
                </div>
                <h3 className="mt-2 text-2xl font-semibold tracking-tight text-white">
                  {reconnectCompleted ? `${activeDevice.name} is back online` : `Reconnect ${activeDevice.name}`}
                </h3>
                <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-300">
                  {reconnectCompleted
                    ? "TaskMesh detected a fresh heartbeat. Returning you to chat now."
                    : "Paste this one command into Terminal on that computer. Once the heartbeat comes back, this popup will celebrate the reconnect and return you to chat."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowReconnectModal(false)}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-zinc-200 transition hover:bg-white/10"
              >
                Close
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <StatusBadge tone={reconnectCompleted ? "success" : heartbeatState.tone}>
                {reconnectCompleted ? "Connected" : heartbeatState.label}
              </StatusBadge>
              <StatusBadge tone="accent">Last seen {formatLastSeen(activeDevice.lastSeenAt)}</StatusBadge>
            </div>

            {reconnectCompleted ? (
              <div className="mt-6 overflow-hidden rounded-[28px] border border-emerald-400/20 bg-[linear-gradient(135deg,rgba(16,185,129,0.18),rgba(34,211,238,0.14))] p-6">
                <div className="flex items-center gap-4">
                  <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-emerald-400/15">
                    <div className="absolute h-14 w-14 animate-ping rounded-full bg-emerald-400/20" />
                    <div className="relative text-2xl text-emerald-200">✓</div>
                  </div>
                  <div>
                    <div className="text-lg font-semibold text-white">Connected</div>
                    <p className="mt-1 text-sm text-emerald-100/90">
                      Your computer is ready again. Jumping back into the conversation...
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {!reconnectCompleted && pairingResult.state === "loading" ? (
              <div className="mt-5 rounded-[24px] border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
                Generating a reconnect code for this device...
              </div>
            ) : null}

            {!reconnectCompleted && pairingResult.state === "ready" ? (
              <div className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-300">
                  <span>Code</span>
                  <span className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 font-mono text-sm tracking-widest text-white">
                    {pairingResult.code}
                  </span>
                  <span className="text-zinc-400">
                    expires {formatExpires(pairingResult.expiresAt)}
                  </span>
                </div>

                <div className="rounded-[24px] border border-white/10 bg-zinc-950/80 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-sm font-medium text-white">Paste into Terminal</div>
                    <button
                      type="button"
                      onClick={() => void copyText(reconnectCommand, "reconnect")}
                      className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-100 transition hover:bg-white/10"
                    >
                      {copiedValue === "reconnect" ? "Copied" : "Copy command"}
                    </button>
                  </div>
                  <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-all rounded-[18px] bg-black/40 p-4 text-xs text-zinc-100">
                    {reconnectCommand}
                  </pre>
                </div>

                <div className="rounded-[24px] border border-white/10 bg-white/5 p-4 text-sm leading-6 text-zinc-300">
                  After you run it, wait a few seconds for TaskMesh to receive a fresh heartbeat.
                  Then come back here and continue chatting.
                </div>
              </div>
            ) : null}

            {!reconnectCompleted && pairingResult.state === "error" ? (
              <div className="mt-5 rounded-[24px] border border-red-400/25 bg-red-500/10 p-4 text-sm text-red-100">
                <div className="font-medium">Could not generate the reconnect command.</div>
                <p className="mt-2">{pairingResult.message}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void openReconnectModal()}
                    className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white transition hover:bg-white/10"
                  >
                    Try again
                  </button>
                  <Link
                    href={`/setup?mode=reconnect&device=${encodeURIComponent(activeDevice.id)}`}
                    className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white transition hover:bg-white/10"
                  >
                    Open reconnect page
                  </Link>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {showHeartbeatModal && activeDevice ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-md">
          <div className="w-full max-w-2xl rounded-[32px] border border-white/10 bg-[linear-gradient(180deg,rgba(15,23,42,0.96),rgba(2,6,23,0.96))] p-6 shadow-[0_32px_120px_rgba(2,6,23,0.6)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium uppercase tracking-[0.18em] text-violet-200/80">
                  Heartbeat status
                </div>
                <h3 className="mt-2 text-2xl font-semibold tracking-tight text-white">
                  {activeDevice.name}
                </h3>
                <p className="mt-2 text-sm leading-6 text-zinc-300">
                  TaskMesh uses recent connector heartbeats to decide whether chat can keep sending work to this computer.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHeartbeatModal(false)}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-zinc-200 transition hover:bg-white/10"
              >
                Close
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <StatusBadge tone={heartbeatState.tone}>{heartbeatState.label}</StatusBadge>
              <StatusBadge tone="accent">{formatHeartbeatAge(activeDevice.lastSeenAt, heartbeatNow)}</StatusBadge>
              <StatusBadge tone="neutral">{getBackgroundRuntimeLabel(activeDeviceOS)}</StatusBadge>
            </div>

            <div className="mt-5 rounded-[24px] border border-white/10 bg-white/5 p-4">
              <div className="text-sm font-medium text-white">Why it can stay connected after Terminal closes</div>
              <p className="mt-2 text-sm leading-6 text-zinc-300">
                TaskMesh does not need the visible Terminal window after install. The connector is designed to keep running in the background as a{" "}
                {getBackgroundRuntimeLabel(activeDeviceOS).toLowerCase()}, which is why the device can keep sending heartbeats even after you close Terminal.
              </p>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-[24px] border border-white/10 bg-white/5 p-4">
                <div className="text-sm font-medium text-white">Current heartbeat info</div>
                <div className="mt-3 space-y-2 text-sm text-zinc-300">
                  <div>Last seen: {formatLastSeen(activeDevice.lastSeenAt)}</div>
                  <div>Age: {formatHeartbeatAge(activeDevice.lastSeenAt, heartbeatNow)}</div>
                  <div>Status window: `Ready now` under 20s, `Recently seen` under 90s, then `Needs reconnect`.</div>
                  <div>Platform: {activeDevice.platform}</div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => router.refresh()}
                    className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-100 transition hover:bg-white/10"
                  >
                    Refresh status
                  </button>
                  <button
                    type="button"
                    onClick={() => void openReconnectModal()}
                    className="inline-flex items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/20 px-3 py-2 text-xs font-medium text-white transition hover:bg-violet-500/28"
                  >
                    Open reconnect
                  </button>
                </div>
              </div>
              <div className="rounded-[24px] border border-white/10 bg-white/5 p-4">
                <div className="text-sm font-medium text-white">Recent heartbeats</div>
                <div className="mt-3 space-y-2 text-sm text-zinc-300">
                  {(heartbeatHistory[activeDevice.id] ?? []).length > 0 ? (
                    (heartbeatHistory[activeDevice.id] ?? []).map((timestamp) => (
                      <div
                        key={timestamp}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/20 px-3 py-2"
                      >
                        <span>{formatLastSeen(timestamp)}</span>
                        <span className="text-zinc-400">{formatHeartbeatAge(timestamp, heartbeatNow)}</span>
                      </div>
                    ))
                  ) : (
                    <div>No heartbeat history captured in this chat view yet.</div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-[24px] border border-white/10 bg-white/5 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-sm font-medium text-white">Restart background connector</div>
                  <button
                    type="button"
                    onClick={() => void copyText(restartCommand, "restart-connector")}
                    className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-100 transition hover:bg-white/10"
                  >
                    {copiedValue === "restart-connector" ? "Copied" : "Copy command"}
                  </button>
                </div>
                <p className="mt-2 text-sm leading-6 text-zinc-300">
                  Use this if the computer should be connected right now and you want to restart the background TaskMesh runtime without reinstalling.
                </p>
                <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-all rounded-[18px] bg-black/40 p-4 text-xs text-zinc-100">
                  {restartCommand}
                </pre>
              </div>
              <div className="rounded-[24px] border border-white/10 bg-white/5 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-sm font-medium text-white">Stop background connector</div>
                  <button
                    type="button"
                    onClick={() => void copyText(stopCommand, "stop-connector")}
                    className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-100 transition hover:bg-white/10"
                  >
                    {copiedValue === "stop-connector" ? "Copied" : "Copy command"}
                  </button>
                </div>
                <p className="mt-2 text-sm leading-6 text-zinc-300">
                  This stops the background connector for this computer. Use it when you are done and do not want TaskMesh to keep checking in.
                </p>
                <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-all rounded-[18px] bg-black/40 p-4 text-xs text-zinc-100">
                  {stopCommand}
                </pre>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {showConnectDeviceModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-md">
          <div className="w-full max-w-2xl rounded-[32px] border border-white/10 bg-[linear-gradient(180deg,rgba(15,23,42,0.96),rgba(2,6,23,0.96))] p-6 shadow-[0_32px_120px_rgba(2,6,23,0.6)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium uppercase tracking-[0.18em] text-violet-200/80">
                  Connect new device
                </div>
                <h3 className="mt-2 text-2xl font-semibold tracking-tight text-white">
                  Add a computer to this workspace
                </h3>
                <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-300">
                  Install TaskMesh on the computer you want to control. After install, it will open
                  the normal pairing flow and then become selectable in chat.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowConnectDeviceModal(false)}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-zinc-200 transition hover:bg-white/10"
              >
                Close
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-[24px] border border-white/10 bg-white/5 p-4">
                <div className="text-sm font-medium text-white">Recommended path</div>
                <p className="mt-2 text-sm leading-6 text-zinc-300">
                  Open the device setup screen for the cleaner installer flow and platform guidance.
                </p>
                <div className="mt-4">
                  <Link
                    href="/setup"
                    className="inline-flex items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/20 px-3 py-2 text-sm font-medium text-white transition hover:bg-violet-500/28"
                  >
                    Open setup
                  </Link>
                </div>
              </div>
              <div className="rounded-[24px] border border-white/10 bg-white/5 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-sm font-medium text-white">Paste into Terminal</div>
                  <button
                    type="button"
                    onClick={() => void copyText(installCommand, "install")}
                    className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-100 transition hover:bg-white/10"
                  >
                    {copiedValue === "install" ? "Copied" : "Copy command"}
                  </button>
                </div>
                <p className="mt-2 text-sm leading-6 text-zinc-300">
                  Preview fallback if you want the fastest install path right now.
                </p>
                <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-all rounded-[18px] bg-black/40 p-4 text-xs text-zinc-100">
                  {installCommand}
                </pre>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

