import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { getDeviceConnectionState } from "@/lib/devices";
import { getOnboardingSnapshot } from "@/lib/onboarding";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

function getSnapshotObject(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}

function getHeartbeatState(lastSeenAt?: Date | null) {
  if (!lastSeenAt) {
    return {
      label: "No heartbeat yet",
      tone: "neutral" as const
    };
  }

  const seen = lastSeenAt.getTime();
  if (Number.isNaN(seen)) {
    return {
      label: "Heartbeat unavailable",
      tone: "neutral" as const
    };
  }

  const ageMinutes = Math.round((Date.now() - seen) / 60000);
  if (ageMinutes <= 2) {
    return {
      label: "Healthy",
      tone: "success" as const
    };
  }

  if (ageMinutes <= 15) {
    return {
      label: "Slow",
      tone: "accent" as const
    };
  }

  return {
    label: "Stale",
    tone: "warning" as const
  };
}

export default async function DashboardPage() {
  const session = await getServerSession();
  const snapshot = await getOnboardingSnapshot(session?.user.id);
  const [anthropicConnection, devices, recentApprovals, recentToolEvents, latestChatSession] = session
    ? await Promise.all([
        prisma.providerConnection.findFirst({
          where: {
            userId: session.user.id,
            providerType: "anthropic"
          },
          select: {
            status: true,
            defaultModel: true,
            maskedLabel: true,
            testStatus: true
          }
        }),
        prisma.device.findMany({
          where: {
            userId: session.user.id
          },
          orderBy: [{ lastSeenAt: "desc" }, { createdAt: "desc" }],
          select: {
            id: true,
            name: true,
            status: true,
            lastSeenAt: true,
            connectorVersion: true,
            capabilitySnapshot: true,
            platform: true
          }
        }),
        prisma.approvalRequest.count({
          where: {
            userId: session.user.id,
            status: "pending"
          }
        }),
        prisma.activityEvent.count({
          where: {
            userId: session.user.id,
            type: {
              in: ["tool_call_completed", "tool_call_failed"]
            }
          }
        }),
        prisma.chatSession.findFirst({
          where: {
            userId: session.user.id,
            archivedAt: null
          },
          orderBy: {
            updatedAt: "desc"
          },
          select: {
            id: true,
            title: true,
            activeDeviceId: true
          }
        })
      ])
    : [null, [], 0, 0, null];
  const latestDevice = devices[0] ?? null;
  const heartbeatState = getHeartbeatState(latestDevice?.lastSeenAt);
  const latestSnapshot = getSnapshotObject(latestDevice?.capabilitySnapshot);
  const latestLastAction = getSnapshotObject(latestSnapshot?.lastAction);
  const latestReportedRuntime = getSnapshotObject(latestSnapshot?.reportedRuntime);
  const latestSupportedTools = Array.isArray(latestSnapshot?.supportedTools)
    ? latestSnapshot.supportedTools.filter((tool): tool is string => typeof tool === "string")
    : [];
  const setupPercent = Math.round((snapshot.completedSteps / snapshot.totalSteps) * 100);
  const isFullyConfigured = snapshot.completedSteps >= snapshot.totalSteps;
  const hasMovedPastWelcome =
    snapshot.onboardingState !== "welcome" || snapshot.hasAnthropic || snapshot.hasPermissions;
  const heroTitle = isFullyConfigured
    ? "Your TaskMesh workspace"
    : hasMovedPastWelcome
      ? "Your TaskMesh workspace"
      : "Welcome to your TaskMesh workspace";
  const heroDescription = isFullyConfigured
    ? "Your setup is complete. From here, focus on live devices, approvals, activity, and chat."
    : hasMovedPastWelcome
      ? "Your workspace is already configured past first-run. If you removed devices, just add or reconnect one and keep working from here."
      : "Start by connecting your first computer, then add Anthropic and permissions so the assistant is ready to work from one clean control center.";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Home"
        title={heroTitle}
        description={heroDescription}
        actions={<StatusBadge tone="accent">Anthropic-first v1</StatusBadge>}
      />

      <section className="overflow-hidden rounded-[34px] border border-white/10 bg-[linear-gradient(145deg,rgba(139,92,246,0.18),rgba(255,255,255,0.05)_36%,rgba(34,211,238,0.08))] p-7 shadow-[0_28px_100px_rgba(2,6,23,0.5)]">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge tone="accent">Preview</StatusBadge>
              {isFullyConfigured ? (
                <>
                  <StatusBadge tone="success">Setup complete</StatusBadge>
                  <StatusBadge tone="success">
                    {snapshot.connectedDeviceCount} device{snapshot.connectedDeviceCount === 1 ? "" : "s"} connected
                  </StatusBadge>
                </>
              ) : (
                <>
                  <StatusBadge tone="success">
                    {snapshot.completedSteps} / {snapshot.totalSteps} setup steps
                  </StatusBadge>
                  <StatusBadge tone={snapshot.hasConnectedDevice ? "success" : "accent"}>
                    {snapshot.hasConnectedDevice
                      ? `${snapshot.connectedDeviceCount} device${snapshot.connectedDeviceCount === 1 ? "" : "s"} connected`
                      : "No computer connected yet"}
                  </StatusBadge>
                </>
              )}
            </div>
            <div className="mt-6 max-w-3xl text-4xl font-semibold tracking-[-0.04em] text-white">
              {isFullyConfigured
                ? "Everything important should now feel operational, not instructional."
                : hasMovedPastWelcome
                  ? "Everything important should be visible from one place."
                  : "Get your first computer connected, then TaskMesh starts feeling real."}
            </div>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-300">
              {isFullyConfigured
                ? "Use this space to watch device health, review approvals, see recent activity, and move directly into chat with the right connected computer."
                : hasMovedPastWelcome
                  ? "Device status, trust decisions, activity, and provider setup should all stay understandable here instead of being scattered across setup screens."
                  : "The cleanest next move is still setup: install the connector, pair the device to your account, then connect Anthropic and permissions."}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {!snapshot.hasConnectedDevice ? (
                <a
                  href="/setup"
                  className="inline-flex items-center justify-center rounded-2xl border border-violet-400/30 bg-[linear-gradient(135deg,rgba(139,92,246,0.26),rgba(34,211,238,0.12))] px-5 py-3 text-sm font-medium text-white shadow-[0_18px_40px_rgba(76,29,149,0.26)] transition hover:translate-y-[-1px]"
                >
                  Open setup
                </a>
              ) : null}
              {!snapshot.hasAnthropic ? (
                <a
                  href="/integrations"
                  className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
                >
                  Connect Anthropic
                </a>
              ) : null}
              {isFullyConfigured ? (
                <a
                  href="/chat"
                  className="inline-flex items-center justify-center rounded-2xl border border-violet-400/30 bg-[linear-gradient(135deg,rgba(139,92,246,0.26),rgba(34,211,238,0.12))] px-5 py-3 text-sm font-medium text-white shadow-[0_18px_40px_rgba(76,29,149,0.26)] transition hover:translate-y-[-1px]"
                >
                  Open chat
                </a>
              ) : null}
              <a
                href="/devices"
                className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
              >
                View devices
              </a>
            </div>
          </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 xl:grid-cols-1">
            <div className="rounded-[26px] border border-white/10 bg-white/6 p-4 backdrop-blur">
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs font-medium uppercase tracking-[0.14em] text-zinc-500">
                  {isFullyConfigured ? "Workspace" : "Workspace"}
                </div>
                <StatusBadge tone={isFullyConfigured ? "success" : "accent"}>
                  {isFullyConfigured ? "Live" : "Anthropic first"}
                </StatusBadge>
              </div>
              {isFullyConfigured ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  <a
                    href="/chat"
                    className="inline-flex items-center justify-center rounded-full border border-violet-400/30 bg-violet-500/20 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-violet-500/28"
                  >
                    Chat
                  </a>
                  <a
                    href="/activity"
                    className="inline-flex items-center justify-center rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
                  >
                    Activity
                  </a>
                </div>
              ) : (
                <>
                  <div className="mt-4 flex items-center gap-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-[linear-gradient(90deg,rgba(139,92,246,0.95),rgba(34,211,238,0.85))] transition-all"
                        style={{ width: `${setupPercent}%` }}
                      />
                    </div>
                    <div className="text-xs font-medium text-zinc-300">{setupPercent}%</div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <a
                      href="/setup"
                      className="inline-flex items-center justify-center rounded-full border border-violet-400/30 bg-violet-500/20 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-violet-500/28"
                    >
                      Setup
                    </a>
                    <a
                      href="/downloads"
                      className="inline-flex items-center justify-center rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
                    >
                      Downloads
                    </a>
                  </div>
                </>
              )}
              <p className="mt-3 text-sm text-zinc-300">
                {isFullyConfigured
                  ? "Your workspace is ready for real use: connected devices, visible permissions, and trustworthy local actions."
                  : "Clean setup, linked devices, visible permissions, and trustworthy local actions."}
              </p>
            </div>
            <div className="rounded-[26px] border border-white/10 bg-white/6 p-4 backdrop-blur">
              <div className="text-xs font-medium uppercase tracking-[0.14em] text-zinc-500">
                {isFullyConfigured ? "Devices" : "Setup"}
              </div>
              <div className="mt-2 text-3xl font-semibold tracking-tight text-white">
                {isFullyConfigured
                  ? snapshot.connectedDeviceCount
                  : `${snapshot.completedSteps} / ${snapshot.totalSteps}`}
              </div>
              <p className="mt-2 text-sm text-zinc-300">
                {isFullyConfigured
                  ? "Connected computers currently linked to this workspace."
                  : "Progress across account, device, provider, and permissions."}
              </p>
            </div>
            <div className="rounded-[26px] border border-white/10 bg-white/6 p-4 backdrop-blur">
              <div className="text-xs font-medium uppercase tracking-[0.14em] text-zinc-500">
                Provider
              </div>
              <div className="mt-2 text-lg font-medium text-white">
                {anthropicConnection ? "Anthropic connected" : "Not connected yet"}
              </div>
              <p className="mt-2 text-sm text-zinc-300">
                {anthropicConnection?.defaultModel ?? "Pick your default model in Integrations."}
              </p>
            </div>
            <div className="rounded-[26px] border border-white/10 bg-white/6 p-4 backdrop-blur">
              <div className="text-xs font-medium uppercase tracking-[0.14em] text-zinc-500">
                Pending approvals
              </div>
              <div className="mt-2 text-3xl font-semibold tracking-tight text-white">
                {recentApprovals}
              </div>
              <p className="mt-2 text-sm text-zinc-300">Actions waiting for review before TaskMesh can continue.</p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <SurfaceCard
          title="Connected devices"
          description="Users can link more than one computer, so home should show the fleet instead of implying there is only one."
        >
          {latestDevice ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {devices.slice(0, 4).map((device) => {
                  const tone = getHeartbeatState(device.lastSeenAt);
                  const connection = getDeviceConnectionState(device.lastSeenAt);

                  return (
                    <div
                      key={device.id}
                      className="rounded-[26px] border border-white/10 bg-white/5 p-4"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="text-base font-medium text-white">{device.name}</div>
                        <StatusBadge tone={tone.tone}>{tone.label}</StatusBadge>
                        <StatusBadge tone={connection.status === "online" ? "success" : "neutral"}>
                          {connection.status}
                        </StatusBadge>
                      </div>
                      <div className="mt-3 space-y-1 text-sm text-zinc-300">
                        <div>{device.platform}</div>
                        <div>
                          Last seen{" "}
                          {device.lastSeenAt
                            ? new Date(device.lastSeenAt).toLocaleString()
                            : "No heartbeat recorded yet"}
                        </div>
                      </div>
                      <div className="mt-4">
                        <a
                          href={`/devices/${device.id}`}
                          className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
                        >
                          Open device details
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-[26px] border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
                  <div className="text-xs uppercase tracking-[0.14em] text-zinc-500">Last seen</div>
                  <div className="mt-2 font-medium text-white">
                    {latestDevice.lastSeenAt
                      ? new Date(latestDevice.lastSeenAt).toLocaleString()
                      : "No heartbeat recorded yet"}
                  </div>
                </div>
                <div className="rounded-[26px] border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
                  <div className="text-xs uppercase tracking-[0.14em] text-zinc-500">Connector version</div>
                  <div className="mt-2 font-medium text-white">
                    {latestDevice.connectorVersion ?? "Unknown"}
                  </div>
                </div>
                <div className="rounded-[26px] border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
                  <div className="text-xs uppercase tracking-[0.14em] text-zinc-500">Runtime</div>
                  <div className="mt-2 font-medium text-white">
                    {typeof latestReportedRuntime?.platform === "string"
                      ? latestReportedRuntime.platform
                      : "Unknown"}
                    {typeof latestReportedRuntime?.architecture === "string"
                      ? ` / ${latestReportedRuntime.architecture}`
                      : ""}
                  </div>
                </div>
                <div className="rounded-[26px] border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
                  <div className="text-xs uppercase tracking-[0.14em] text-zinc-500">Last failure</div>
                  <div className="mt-2 font-medium text-white">
                    {typeof latestLastAction?.failureReasonCode === "string"
                      ? latestLastAction.failureReasonCode
                      : "None"}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <a
                  href="/devices"
                  className="inline-flex items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/20 px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-500/28"
                >
                  Open devices
                </a>
                <a
                  href="/activity"
                  className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
                >
                  Open activity
                </a>
              </div>
            </div>
          ) : (
            <div className="rounded-[26px] border border-white/10 bg-white/5 p-5 text-sm text-zinc-300">
              No connector diagnostics yet. Install TaskMesh on a computer to start seeing live health and runtime data here.
            </div>
          )}
        </SurfaceCard>

        <div className="grid grid-cols-1 gap-4">
          <SurfaceCard title="Quick status">
            <div className="space-y-3 text-sm text-zinc-300">
              <div className="flex items-center justify-between gap-3 rounded-[22px] border border-white/10 bg-white/5 px-4 py-3">
                <span>Anthropic</span>
                <span className="font-medium text-white">
                  {anthropicConnection ? "Connected" : "Not connected"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-[22px] border border-white/10 bg-white/5 px-4 py-3">
                <span>Connector outcomes</span>
                <span className="font-medium text-white">{recentToolEvents}</span>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-[22px] border border-white/10 bg-white/5 px-4 py-3">
                <span>Reported capabilities</span>
                <span className="font-medium text-white">{latestSupportedTools.length}</span>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-[22px] border border-white/10 bg-white/5 px-4 py-3">
                <span>Latest chat target</span>
                <span className="font-medium text-white">
                  {latestChatSession?.activeDeviceId
                    ? devices.find((device) => device.id === latestChatSession.activeDeviceId)
                        ?.name ?? "Unknown device"
                    : "No device selected"}
                </span>
              </div>
            </div>
          </SurfaceCard>

          <SurfaceCard title={isFullyConfigured ? "Attention needed" : "Suggested next steps"}>
            <ul className="list-disc space-y-2 pl-5 text-sm text-zinc-200">
              {!snapshot.hasConnectedDevice ? <li>Connect your first computer from Setup.</li> : null}
              {!snapshot.hasAnthropic ? <li>Connect Anthropic in Integrations.</li> : null}
              {latestDevice && heartbeatState.label === "Stale" ? (
                <li>Reinstall or reconnect the latest device if it should be online.</li>
              ) : null}
              {typeof latestLastAction?.failureReasonCode === "string" ? (
                <li>Review the latest connector failure in Devices or Activity.</li>
              ) : null}
              {recentApprovals > 0 ? <li>Review pending approvals before running more actions.</li> : null}
              {isFullyConfigured ? (
                <>
                  {latestChatSession?.activeDeviceId ? null : <li>Select a default device in Chat before starting new local-action runs.</li>}
                  {!snapshot.hasPermissions ? (
                    <li>Review permissions so local actions stay understandable and safe.</li>
                  ) : null}
                </>
              ) : (
                !snapshot.hasPermissions ? (
                  <li>Review permissions so local actions stay understandable and safe.</li>
                ) : null
              )}
            </ul>
          </SurfaceCard>
        </div>
      </div>

      {!isFullyConfigured ? (
        <SurfaceCard
          title="Why the product still feels intentionally narrow"
          description="The current goal is clarity: one provider, visible permissions, readable device health, and fewer places where a user feels lost."
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-[26px] border border-white/10 bg-white/5 p-4">
              <div className="text-sm font-medium text-white">Cleaner setup</div>
              <p className="mt-2 text-sm text-zinc-300">
                Device pairing and AI setup are being shaped for normal users, not
                just people comfortable living in the terminal.
              </p>
            </div>
            <div className="rounded-[26px] border border-white/10 bg-white/5 p-4">
              <div className="text-sm font-medium text-white">Safer defaults</div>
              <p className="mt-2 text-sm text-zinc-300">
                Permissions and approvals stay visible instead of hiding risky
                actions behind a “magic” assistant.
              </p>
            </div>
            <div className="rounded-[26px] border border-white/10 bg-white/5 p-4">
              <div className="text-sm font-medium text-white">Modular growth</div>
              <p className="mt-2 text-sm text-zinc-300">
                Anthropic comes first, then broader providers, then runtime,
                memory, and more advanced automations.
              </p>
            </div>
          </div>
        </SurfaceCard>
      ) : null}
    </div>
  );
}

