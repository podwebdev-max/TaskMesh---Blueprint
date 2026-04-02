import { SettingsOverview } from "@/components/settings/SettingsOverview";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

function getSnapshotObject(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}

function getHeartbeatLabel(lastSeenAt?: Date | null) {
  if (!lastSeenAt) return "No heartbeat yet";

  const seen = lastSeenAt.getTime();
  if (Number.isNaN(seen)) return "Heartbeat unavailable";

  const ageMinutes = Math.round((Date.now() - seen) / 60000);
  if (ageMinutes <= 2) return "Healthy";
  if (ageMinutes <= 15) return "Slow";
  return "Stale";
}

export default async function SettingsPage() {
  const session = await getServerSession();

  const [devices, latestDevice, pendingApprovalCount, connectorOutcomeCount, anthropic] =
    session
      ? await Promise.all([
          prisma.device.findMany({
            where: {
              userId: session.user.id
            },
            select: {
              status: true,
              lastSeenAt: true
            }
          }),
          prisma.device.findFirst({
            where: {
              userId: session.user.id
            },
            orderBy: [{ lastSeenAt: "desc" }, { createdAt: "desc" }],
            select: {
              name: true,
              lastSeenAt: true,
              connectorVersion: true,
              capabilitySnapshot: true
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
          prisma.providerConnection.findFirst({
            where: {
              userId: session.user.id,
              providerType: "anthropic"
            },
            select: {
              testStatus: true
            }
          })
        ])
      : [[], null, 0, 0, null];

  const staleDeviceCount = devices.filter((device) => {
    if (!device.lastSeenAt) return true;
    const seen = new Date(device.lastSeenAt).getTime();
    if (Number.isNaN(seen)) return true;
    return Date.now() - seen > 15 * 60 * 1000;
  }).length;

  const onlineDeviceCount = devices.filter((device) => device.status === "online").length;
  const latestSnapshot = getSnapshotObject(latestDevice?.capabilitySnapshot);
  const latestLastAction = getSnapshotObject(latestSnapshot?.lastAction);
  const reportedRuntime = getSnapshotObject(latestSnapshot?.reportedRuntime);
  const supportedTools = Array.isArray(latestSnapshot?.supportedTools)
    ? latestSnapshot.supportedTools.filter((tool): tool is string => typeof tool === "string")
    : [];

  return (
    <SettingsOverview
      diagnostics={{
        connectedDeviceCount: devices.length,
        onlineDeviceCount,
        staleDeviceCount,
        latestDeviceName: latestDevice?.name ?? null,
        latestHeartbeatLabel: getHeartbeatLabel(latestDevice?.lastSeenAt),
        latestConnectorVersion: latestDevice?.connectorVersion ?? null,
        pendingApprovalCount,
        connectorOutcomeCount,
        anthropicTestStatus: anthropic?.testStatus ?? null,
        latestFailureReasonCode:
          typeof latestLastAction?.failureReasonCode === "string"
            ? latestLastAction.failureReasonCode
            : null,
        reportedRuntimeLabel:
          typeof reportedRuntime?.platform === "string"
            ? `${reportedRuntime.platform}${
                typeof reportedRuntime?.architecture === "string"
                  ? ` / ${reportedRuntime.architecture}`
                  : ""
              }`
            : null,
        supportedToolCount: supportedTools.length
      }}
    />
  );
}

