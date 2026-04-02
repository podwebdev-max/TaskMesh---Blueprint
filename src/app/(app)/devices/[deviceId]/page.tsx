import Link from "next/link";
import { notFound } from "next/navigation";
import { RemoveDeviceButton } from "@/components/devices/RemoveDeviceButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

function getHeartbeatLabel(lastSeenAt?: Date | null) {
  if (!lastSeenAt) {
    return {
      label: "No heartbeat seen yet",
      tone: "neutral" as const
    };
  }

  const seen = lastSeenAt.getTime();
  if (Number.isNaN(seen)) {
    return {
      label: "Heartbeat time unavailable",
      tone: "neutral" as const
    };
  }

  const ageMinutes = Math.round((Date.now() - seen) / 60000);
  if (ageMinutes <= 2) {
    return {
      label: "Heartbeat looks fresh",
      tone: "success" as const
    };
  }

  if (ageMinutes <= 15) {
    return {
      label: "Heartbeat is a little old",
      tone: "accent" as const
    };
  }

  return {
    label: "Heartbeat looks stale",
    tone: "warning" as const
  };
}

function getRecoveryState(input: {
  lastSeenAt?: Date | null;
  latestEventType?: string | null;
}) {
  if (!input.lastSeenAt) {
    return {
      title: "Installed but not fully connected yet",
      description:
        "TaskMesh has a record for this device, but no heartbeat has arrived yet. Finish browser approval or reopen setup if this install was recent."
    };
  }

  const seen = input.lastSeenAt.getTime();
  const stale = Number.isNaN(seen) || Date.now() - seen > 15 * 60 * 1000;

  if (input.latestEventType === "tool_call_failed") {
    return {
      title: "Recent connector action failed",
      description:
        "The connector checked in, but the last local action failed. Review Activity and permissions, then reconnect if this keeps happening."
    };
  }

  if (stale) {
    return {
      title: "Heartbeat looks stale",
      description:
        "This usually means the computer is asleep, offline, or the background service has not checked in yet. You should not need to reinstall. Wake the computer first, then reconnect only if it still does not return."
    };
  }

  return {
    title: "Connection looks healthy",
    description:
      "The connector heartbeat is recent enough that this device should be available for approved actions."
  };
}

function getWakeHint(platform: string) {
  if (platform === "macos") {
    return "On macOS, the installed LaunchAgent should reconnect automatically after the Mac wakes and the user session is active.";
  }

  if (platform === "linux") {
    return "On Linux, the installed user service should reconnect once the machine and user session are active again.";
  }

  if (platform === "windows") {
    return "On Windows, the installed scheduled task should reconnect once the computer is awake and the session is available.";
  }

  return "Installed connectors are meant to reconnect automatically when the computer is awake and the background runtime is available.";
}

function getWakeSteps(platform: string) {
  if (platform === "macos") {
    return [
      "Open the Mac and sign into your normal user session.",
      "Wait 10-20 seconds for the LaunchAgent to reconnect.",
      "Refresh this page and look for a fresh heartbeat.",
      "Use Reconnect device only if it still stays stale."
    ];
  }

  if (platform === "linux") {
    return [
      "Wake the computer and make sure your normal user session is active.",
      "Wait 10-20 seconds for the background user service to reconnect.",
      "Refresh this page and look for a fresh heartbeat.",
      "Use Reconnect device only if it still stays stale."
    ];
  }

  if (platform === "windows") {
    return [
      "Wake the computer and return to your normal session.",
      "Wait 10-20 seconds for the scheduled task to reconnect.",
      "Refresh this page and look for a fresh heartbeat.",
      "Use Reconnect device only if it still stays stale."
    ];
  }

  return [
    "Wake the computer.",
    "Wait 10-20 seconds for the background connector to reconnect.",
    "Refresh this page and look for a fresh heartbeat.",
    "Use Reconnect device only if it still stays stale."
  ];
}

function getPayloadDeviceId(payload: unknown) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return null;
  }

  const maybeDeviceId = (payload as { deviceId?: unknown }).deviceId;
  return typeof maybeDeviceId === "string" ? maybeDeviceId : null;
}

function getSnapshotObject(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}

export default async function DeviceDetailPage({
  params
}: {
  params: Promise<{ deviceId: string }>;
}) {
  const session = await getServerSession();
  if (!session) {
    notFound();
  }

  const { deviceId } = await params;

  const [device, activityEvents] = await Promise.all([
    prisma.device.findFirst({
      where: {
        id: deviceId,
        userId: session.user.id
      }
    }),
    prisma.activityEvent.findMany({
      where: {
        userId: session.user.id,
        type: {
          in: ["tool_call_completed", "tool_call_failed", "approval_requested"]
        }
      },
      orderBy: {
        createdAt: "desc"
      },
      take: 30
    })
  ]);

  if (!device) {
    notFound();
  }

  const deviceEvents = activityEvents.filter(
    (event) => getPayloadDeviceId(event.payloadJson) === device.id
  );
  const latestEvent = deviceEvents[0] ?? null;
  const heartbeat = getHeartbeatLabel(device.lastSeenAt);
  const snapshot = getSnapshotObject(device.capabilitySnapshot);
  const connectorHealth = getSnapshotObject(snapshot?.connectorHealth);
  const lastAction = getSnapshotObject(snapshot?.lastAction);
  const reportedRuntime = getSnapshotObject(snapshot?.reportedRuntime);
  const supportedTools = Array.isArray(snapshot?.supportedTools)
    ? snapshot.supportedTools.filter((tool): tool is string => typeof tool === "string")
    : [];
  const recovery = getRecoveryState({
    lastSeenAt: device.lastSeenAt,
    latestEventType: latestEvent?.type ?? null
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Device"
        title={device.name}
        description="This is the focused trust view for a single connected computer: health, recent actions, and recovery guidance."
        actions={
          <>
            <RemoveDeviceButton deviceId={device.id} deviceName={device.name} />
            <Link
              href="/devices"
              className="inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
            >
              Back to devices
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <SurfaceCard title="Current state">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={device.status === "online" ? "success" : "neutral"}>
              {device.status}
            </StatusBadge>
            <StatusBadge tone={heartbeat.tone}>{heartbeat.label}</StatusBadge>
          </div>
          <p className="mt-3 text-sm text-zinc-600">
            Last seen:{" "}
            {device.lastSeenAt
              ? new Date(device.lastSeenAt).toLocaleString()
              : "No heartbeat recorded yet"}
          </p>
        </SurfaceCard>

        <SurfaceCard title="Connector build">
          <div className="text-sm font-medium text-zinc-950">
            {device.connectorVersion ?? "Unknown version"}
          </div>
          <p className="mt-2 text-sm text-zinc-600">
            Platform: {device.platform}
            {device.architecture ? ` / ${device.architecture}` : ""}
          </p>
          <p className="mt-2 text-sm text-zinc-600">
            Pairing method:{" "}
            {typeof snapshot?.pairingMethod === "string"
              ? snapshot.pairingMethod
              : "Unknown"}
          </p>
        </SurfaceCard>

        <SurfaceCard title="Recent action history">
          <div className="text-2xl font-semibold tracking-tight text-zinc-950">
            {deviceEvents.length}
          </div>
          <p className="mt-2 text-sm text-zinc-600">
            Device-scoped activity events found in the current audit window.
          </p>
        </SurfaceCard>
      </div>

      <SurfaceCard title={recovery.title} description={recovery.description}>
        <p className="mb-4 text-sm text-zinc-600">{getWakeHint(device.platform)}</p>
        {heartbeat.label === "Heartbeat looks stale" ? (
          <div className="mb-4 rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
            <div className="text-sm font-medium text-zinc-950">Wake and reconnect guide</div>
            <ol className="mt-3 space-y-2 text-sm text-zinc-600">
              {getWakeSteps(device.platform).map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <Link
            href={`/setup?mode=reconnect&device=${encodeURIComponent(device.id)}`}
            className="inline-flex items-center justify-center rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
          >
            Open copy/paste reconnect
          </Link>
          <Link
            href="/downloads"
            className="inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
          >
            Install help
          </Link>
          <Link
            href="/activity"
            className="inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
          >
            Open activity
          </Link>
        </div>
        <p className="mt-4 text-sm text-zinc-600">
          When you are done using TaskMesh, you usually do not need to turn anything off.
          Let the computer sleep normally and the connector should reconnect next time it wakes.
        </p>
      </SurfaceCard>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <SurfaceCard title="Device details">
          <div className="space-y-2 text-sm text-zinc-600">
            <p>
              <span className="font-medium text-zinc-900">Device id:</span> {device.id}
            </p>
            <p>
              <span className="font-medium text-zinc-900">Platform:</span> {device.platform}
            </p>
            <p>
              <span className="font-medium text-zinc-900">Architecture:</span>{" "}
              {device.architecture ?? "Unknown"}
            </p>
            <p>
              <span className="font-medium text-zinc-900">Connector version:</span>{" "}
              {device.connectorVersion ?? "Unknown"}
            </p>
          </div>
        </SurfaceCard>

        <SurfaceCard title="Stored diagnostics snapshot">
          <div className="space-y-2 text-sm text-zinc-600">
            <p>
              <span className="font-medium text-zinc-900">Lifecycle:</span>{" "}
              {typeof snapshot?.lifecycle === "string" ? snapshot.lifecycle : "Unknown"}
            </p>
            <p>
              <span className="font-medium text-zinc-900">Heartbeat state:</span>{" "}
              {typeof connectorHealth?.heartbeatState === "string"
                ? connectorHealth.heartbeatState
                : "Unknown"}
            </p>
            <p>
              <span className="font-medium text-zinc-900">Last heartbeat:</span>{" "}
              {typeof connectorHealth?.lastHeartbeatAt === "string"
                ? new Date(connectorHealth.lastHeartbeatAt).toLocaleString()
                : "Not stored yet"}
            </p>
            <p>
              <span className="font-medium text-zinc-900">Last action status:</span>{" "}
              {typeof lastAction?.status === "string" ? lastAction.status : "Not stored yet"}
            </p>
            <p>
              <span className="font-medium text-zinc-900">Last action tool:</span>{" "}
              {typeof lastAction?.toolName === "string" ? lastAction.toolName : "Not stored yet"}
            </p>
            <p>
              <span className="font-medium text-zinc-900">Failure reason code:</span>{" "}
              {typeof lastAction?.failureReasonCode === "string"
                ? lastAction.failureReasonCode
                : "None"}
            </p>
            <p>
              <span className="font-medium text-zinc-900">Reported runtime:</span>{" "}
              {typeof reportedRuntime?.platform === "string"
                ? reportedRuntime.platform
                : "Unknown"}
              {typeof reportedRuntime?.architecture === "string"
                ? ` / ${reportedRuntime.architecture}`
                : ""}
            </p>
            <p>
              <span className="font-medium text-zinc-900">Reported connector version:</span>{" "}
              {typeof reportedRuntime?.connectorVersion === "string"
                ? reportedRuntime.connectorVersion
                : "Not stored yet"}
            </p>
          </div>
        </SurfaceCard>

        <SurfaceCard title="What to do next">
          <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-700">
            <li>Use `Activity` if you want the latest approval and action trail.</li>
            <li>Use `Downloads` if you need to reinstall or reconnect this computer.</li>
            <li>Use `Permissions` if the connector is online but actions are getting blocked.</li>
          </ul>
        </SurfaceCard>
      </div>

      {typeof lastAction?.summary === "string" ? (
        <SurfaceCard
          title="Latest stored action summary"
          description="This summary is now stored directly on the device snapshot instead of only being inferred from the activity feed."
        >
          <div className="space-y-2 text-sm text-zinc-600">
            <p>{lastAction.summary}</p>
            {typeof lastAction?.failureReasonCode === "string" ? (
              <p>
                Failure reason code: <span className="font-medium text-zinc-900">{lastAction.failureReasonCode}</span>
              </p>
            ) : null}
            <p>
              {typeof lastAction?.completedAt === "string"
                ? new Date(lastAction.completedAt).toLocaleString()
                : "Time unavailable"}
            </p>
          </div>
        </SurfaceCard>
      ) : null}

      <SurfaceCard
        title="Reported tool capabilities"
        description="These capabilities come from the local connector heartbeat and are stored directly on the device snapshot."
      >
        {supportedTools.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {supportedTools.map((tool) => (
              <StatusBadge key={tool} tone="neutral">
                {tool}
              </StatusBadge>
            ))}
          </div>
        ) : (
          <p className="text-sm text-zinc-600">
            The connector has not reported its supported tools yet.
          </p>
        )}
      </SurfaceCard>

      <SurfaceCard
        title="Recent events for this device"
        description="These events are filtered from the current activity window using the device id recorded in the event payload."
      >
        {deviceEvents.length > 0 ? (
          <div className="space-y-3">
            {deviceEvents.map((event) => (
              <div
                key={event.id}
                className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-medium text-zinc-950">
                    {event.summary}
                  </div>
                  <StatusBadge
                    tone={
                      event.severity === "success"
                        ? "success"
                        : event.severity === "warning"
                          ? "warning"
                          : "neutral"
                    }
                  >
                    {event.type}
                  </StatusBadge>
                </div>
                <div className="mt-2 text-xs text-zinc-500">
                  {new Date(event.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-zinc-600">
            No recent device-scoped events were found yet for this computer.
          </p>
        )}
      </SurfaceCard>
    </div>
  );
}
