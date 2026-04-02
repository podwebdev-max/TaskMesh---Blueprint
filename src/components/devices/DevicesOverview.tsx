import Link from "next/link";
import { RemoveDeviceButton } from "@/components/devices/RemoveDeviceButton";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { getDeviceConnectionState } from "@/lib/devices";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

type Device = {
  id: string;
  name: string;
  platform: string;
  architecture?: string;
  connectorVersion?: string;
  status: "online" | "offline";
  lastSeenAt?: string;
};

type DeviceActivity = {
  id: string;
  type: string;
  summary: string;
  severity: string;
  createdAt: Date;
  payloadJson?: unknown;
};

async function getDevices(): Promise<Device[]> {
  const session = await getServerSession();
  if (!session) return [];

  const devices = await prisma.device.findMany({
    where: {
      userId: session.user.id
    },
    orderBy: [
      {
        lastSeenAt: "desc"
      },
      {
        createdAt: "desc"
      }
    ],
    select: {
      id: true,
      name: true,
      platform: true,
      architecture: true,
      connectorVersion: true,
      status: true,
      lastSeenAt: true
    }
  });

  return devices.map((device) => ({
    ...device,
    status: device.status as "online" | "offline",
    architecture: device.architecture ?? undefined,
    connectorVersion: device.connectorVersion ?? undefined,
    lastSeenAt: device.lastSeenAt?.toISOString()
  }));
}

function formatLastSeen(lastSeenAt?: string) {
  if (!lastSeenAt) return "—";
  const d = new Date(lastSeenAt);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString();
}

function getHeartbeatLabel(lastSeenAt?: string) {
  const connection = getDeviceConnectionState(lastSeenAt);
  if (connection.freshness === "missing") {
    return {
      label: "No heartbeat seen yet",
      tone: "neutral" as const
    };
  }
  if (connection.freshness === "fresh") {
    return {
      label: "Heartbeat looks fresh",
      tone: "success" as const
    };
  }
  if (connection.freshness === "recent") {
    return {
      label: "Heartbeat is a little old",
      tone: "accent" as const
    };
  }

  return {
    label: "Heartbeat looks stale",
    tone: "neutral" as const
  };
}

function getPayloadDeviceId(payload: unknown) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return null;
  }

  const maybeDeviceId = (payload as { deviceId?: unknown }).deviceId;
  return typeof maybeDeviceId === "string" ? maybeDeviceId : null;
}

function getRecoveryState(device: Device, latestActivity?: DeviceActivity) {
  if (!device.lastSeenAt) {
    return {
      title: "Installed but not fully connected yet",
      description:
        "TaskMesh has a record for this device, but no heartbeat has arrived yet. Finish browser approval or reopen setup if this install was recent."
    };
  }

  const seen = new Date(device.lastSeenAt).getTime();
  const stale = Number.isNaN(seen) || Date.now() - seen > 15 * 60 * 1000;

  if (latestActivity?.type === "tool_call_failed") {
    return {
      title: "Recent connector action failed",
      description:
        "The connector checked in, but the last local action failed. Reopen the device, review permissions, or reconnect if this keeps happening."
    };
  }

  if (stale) {
    return {
      title: "Heartbeat looks stale",
      description:
        "This usually means the computer is asleep, offline, or the background service has not checked in yet. You should not need to reinstall. Wake the computer first, then use reconnect only if it still does not return."
    };
  }

  return {
    title: "Connection looks healthy",
    description:
      "The connector heartbeat is recent enough that this device should be available for approved actions."
    };
}

function getWakeHint(device: Device) {
  if (device.platform === "macos") {
    return "On macOS, the installed LaunchAgent should reconnect automatically after the Mac wakes and the user session is active.";
  }

  if (device.platform === "linux") {
    return "On Linux, the installed user service should reconnect once the machine and user session are active again.";
  }

  if (device.platform === "windows") {
    return "On Windows, the installed scheduled background task should reconnect once the computer is awake and the session is available.";
  }

  return "Installed connectors are meant to reconnect automatically when the computer is awake and the background runtime is available.";
}

function getWakeSteps(device: Device) {
  if (device.platform === "macos") {
    return [
      "Open the Mac and sign into your normal user session.",
      "Wait 10-20 seconds for the LaunchAgent to reconnect.",
      "Refresh Devices and look for a fresh heartbeat.",
      "Only use Reconnect device if it still stays stale."
    ];
  }

  if (device.platform === "linux") {
    return [
      "Wake the computer and make sure your normal user session is active.",
      "Wait 10-20 seconds for the background user service to reconnect.",
      "Refresh Devices and look for a fresh heartbeat.",
      "Only use Reconnect device if it still stays stale."
    ];
  }

  if (device.platform === "windows") {
    return [
      "Wake the computer and return to your normal session.",
      "Wait 10-20 seconds for the scheduled background task to reconnect.",
      "Refresh Devices and look for a fresh heartbeat.",
      "Only use Reconnect device if it still stays stale."
    ];
  }

  return [
    "Wake the computer.",
    "Wait 10-20 seconds for the background connector to reconnect.",
    "Refresh Devices and look for a fresh heartbeat.",
    "Only use Reconnect device if it still stays stale."
  ];
}

async function getRecentDeviceActivity(): Promise<DeviceActivity[]> {
  const session = await getServerSession();
  if (!session) return [];

  return prisma.activityEvent.findMany({
    where: {
      userId: session.user.id,
      type: {
        in: ["tool_call_completed", "tool_call_failed"]
      }
    },
    orderBy: {
      createdAt: "desc"
    },
    take: 50
  });
}

export async function DevicesOverview() {
  const [devices, recentActivity] = await Promise.all([
    getDevices(),
    getRecentDeviceActivity()
  ]);
  const onlineDevices = devices.filter(
    (device) => getDeviceConnectionState(device.lastSeenAt).status === "online"
  );
  const staleDevices = devices.filter((device) => {
    return getDeviceConnectionState(device.lastSeenAt).status !== "online";
  });
  const latestActivityByDevice = new Map<string, DeviceActivity>();

  for (const event of recentActivity) {
    const deviceId = getPayloadDeviceId(event.payloadJson);
    if (!deviceId || latestActivityByDevice.has(deviceId)) continue;
    latestActivityByDevice.set(deviceId, event);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Connector"
        title="Devices"
        description="See which computers are ready, wake a stale one, and reconnect only if it does not come back."
        actions={
          <Link
            href="/setup"
            className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
          >
            Connect another device
          </Link>
        }
      />

      <SurfaceCard title="Overview">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-[24px] border border-white/10 bg-white/5 px-4 py-4">
            <div className="text-xs uppercase tracking-[0.14em] text-zinc-500">Ready now</div>
            <div className="mt-2 text-2xl font-semibold tracking-tight text-white">
              {onlineDevices.length}
            </div>
          </div>
          <div className="rounded-[24px] border border-white/10 bg-white/5 px-4 py-4">
            <div className="text-xs uppercase tracking-[0.14em] text-zinc-500">Linked</div>
            <div className="mt-2 text-2xl font-semibold tracking-tight text-white">
              {devices.length}
            </div>
          </div>
          <div className="rounded-[24px] border border-white/10 bg-white/5 px-4 py-4">
            <div className="text-xs uppercase tracking-[0.14em] text-zinc-500">Needs attention</div>
            <div className="mt-2 text-2xl font-semibold tracking-tight text-white">
              {staleDevices.length}
            </div>
          </div>
        </div>
        <p className="mt-4 text-sm leading-6 text-zinc-300">
          If a device looks stale, wake that computer first. Only use reconnect if it still does not come back after a few seconds.
        </p>
      </SurfaceCard>

      {devices.length === 0 ? (
        <EmptyState
          title="No devices connected yet"
          description="Go to Setup to install the connector. The recommended path uses browser pairing, and the fallback path uses a short code."
          action={
            <Link
              href="/setup"
              className="inline-flex items-center justify-center rounded-2xl border border-violet-400/30 bg-[linear-gradient(135deg,rgba(139,92,246,0.30),rgba(34,211,238,0.12))] px-4 py-2.5 text-sm font-medium text-white shadow-[0_14px_34px_rgba(76,29,149,0.24)] transition hover:translate-y-[-1px]"
            >
              Open setup
            </Link>
          }
        />
      ) : (
        <SurfaceCard
          title="Linked devices"
          description="Open a device to see full details. The list view should stay simple."
          className="overflow-hidden"
        >
          <div className="-mx-6 -my-5 grid grid-cols-1 divide-y divide-white/10">
            {devices.map((device) => (
              <div key={device.id} className="flex flex-col gap-3 px-6 py-5">
                {(() => {
                  const latestActivity = latestActivityByDevice.get(device.id);
                  const recovery = getRecoveryState(device, latestActivity);
                  const connection = getDeviceConnectionState(device.lastSeenAt);
                  const heartbeatLabel = getHeartbeatLabel(device.lastSeenAt);

                  return (
                    <>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="text-sm font-medium text-white">
                        {device.name}
                      </div>
                      <StatusBadge
                        tone={connection.status === "online" ? "success" : "neutral"}
                      >
                        {connection.status}
                      </StatusBadge>
                      <StatusBadge tone={heartbeatLabel.tone}>
                        {heartbeatLabel.label}
                      </StatusBadge>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-400">
                      <span className="font-mono">{device.id}</span>
                      <span>{device.platform}</span>
                      {device.architecture ? <span>{device.architecture}</span> : null}
                      {device.connectorVersion ? (
                        <span>Connector v{device.connectorVersion}</span>
                      ) : (
                        <span>Connector version unknown</span>
                      )}
                    </div>
                  </div>
                  <div className="text-xs text-zinc-400">
                    Last seen: {formatLastSeen(device.lastSeenAt)}
                  </div>
                </div>
                {latestActivity ? (
                  <div className="rounded-[24px] border border-white/10 bg-white/5 px-3 py-3 text-xs text-zinc-300">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-white">Recent connector result</span>
                      <StatusBadge
                        tone={
                          latestActivityByDevice.get(device.id)?.severity === "success"
                            ? "success"
                            : latestActivityByDevice.get(device.id)?.severity === "warning"
                              ? "warning"
                              : "neutral"
                        }
                      >
                        {latestActivityByDevice.get(device.id)?.type === "tool_call_failed"
                          ? "Last action failed"
                          : "Last action succeeded"}
                      </StatusBadge>
                    </div>
                    <p className="mt-2">
                      {latestActivityByDevice.get(device.id)?.summary}
                    </p>
                    <p className="mt-1 text-zinc-500">
                      {latestActivityByDevice.get(device.id)
                        ? new Date(
                            latestActivityByDevice.get(device.id)!.createdAt
                          ).toLocaleString()
                        : "—"}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-[24px] border border-white/10 bg-white/5 px-3 py-3 text-xs text-zinc-300">
                    No recent connector action has been recorded for this device yet.
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-3 rounded-[24px] border border-white/10 bg-white/5 px-3 py-3 text-xs text-zinc-300">
                  <span>
                    {heartbeatLabel.label === "Heartbeat looks stale"
                      ? "Wake this computer, wait 10-20 seconds, then refresh. Reconnect only if it still stays stale."
                      : connection.status === "online"
                        ? "This computer should be ready for approvals and connector actions."
                        : recovery.description}
                  </span>
                  <Link
                    href={`/chat?device=${encodeURIComponent(device.id)}`}
                    className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 font-medium text-zinc-100 transition hover:bg-white/10"
                  >
                    Open chat for this device
                  </Link>
                  <Link
                    href={`/devices/${device.id}`}
                    className="inline-flex items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/20 px-3 py-1.5 font-medium text-white transition hover:bg-violet-500/28"
                  >
                    Device details
                  </Link>
                  <RemoveDeviceButton
                    deviceId={device.id}
                    deviceName={device.name}
                    compact
                  />
                  {heartbeatLabel.label === "Heartbeat looks stale" ? (
                    <Link
                      href={`/setup?mode=reconnect&device=${encodeURIComponent(device.id)}`}
                      className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 font-medium text-zinc-100 transition hover:bg-white/10"
                    >
                      Open copy/paste reconnect
                    </Link>
                  ) : null}
                </div>
                    </>
                  );
                })()}
              </div>
            ))}
          </div>
        </SurfaceCard>
      )}
    </div>
  );
}

