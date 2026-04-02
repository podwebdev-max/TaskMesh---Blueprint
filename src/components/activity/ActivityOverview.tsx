import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SurfaceCard } from "@/components/ui/SurfaceCard";

type ActivityEvent = {
  id: string;
  type: string;
  summary: string;
  severity: string;
  createdAt: Date;
  payloadJson?: unknown;
};

type Approval = {
  id: string;
  type: string;
  description: string;
  status: string;
  createdAt: Date;
  scopeJson: unknown;
};

function toneForSeverity(severity: string) {
  if (severity === "success") return "success";
  if (severity === "warning") return "warning";
  return "neutral";
}

function labelForEventType(type: string) {
  if (type === "tool_call_completed") return "connector action completed";
  if (type === "tool_call_failed") return "connector action failed";
  if (type === "approval_requested") return "approval requested";
  return type.replaceAll("_", " ");
}

function getPayloadMeta(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {
      deviceId: null,
      sessionId: null
    };
  }

  const payload = value as Record<string, unknown>;

  return {
    deviceId: typeof payload.deviceId === "string" ? payload.deviceId : null,
    sessionId: typeof payload.sessionId === "string" ? payload.sessionId : null
  };
}

export function ActivityOverview({
  events,
  approvals,
  deviceLabels,
  sessionLabels
}: {
  events: ActivityEvent[];
  approvals: Approval[];
  deviceLabels: Record<string, string>;
  sessionLabels: Record<string, string>;
}) {
  const pendingApprovals = approvals.filter((approval) => approval.status === "pending");
  const resolvedApprovals = approvals.filter((approval) => approval.status !== "pending");
  const toolEvents = events.filter(
    (event) => event.type === "tool_call_completed" || event.type === "tool_call_failed"
  );
  const connectorFailures = events.filter((event) => event.type === "tool_call_failed");
  const connectorSuccesses = events.filter((event) => event.type === "tool_call_completed");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Audit"
        title="Activity"
        description="The activity feed should make the system feel transparent: what happened, when it happened, and what needs attention."
        actions={<StatusBadge tone="neutral">Live account history</StatusBadge>}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SurfaceCard title="Recent events">
          <div className="text-2xl font-semibold tracking-tight text-zinc-950">
            {events.length}
          </div>
          <p className="mt-1 text-sm text-zinc-600">
            Account, provider, device, and permissions events now land here.
          </p>
        </SurfaceCard>
        <SurfaceCard title="Tool actions">
          <div className="text-2xl font-semibold tracking-tight text-zinc-950">
            {toolEvents.length}
          </div>
          <p className="mt-1 text-sm text-zinc-600">
            Connector outcomes are now included in the live account history.
          </p>
        </SurfaceCard>
        <SurfaceCard title="Approvals">
          <div className="text-2xl font-semibold tracking-tight text-zinc-950">
            {pendingApprovals.length}
          </div>
          <p className="mt-1 text-sm text-zinc-600">
            Pending and resolved approvals are now surfaced alongside the feed.
          </p>
        </SurfaceCard>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <SurfaceCard
          title="Connector outcomes"
          description="Recent local actions coming back from the connected computer."
        >
          {toolEvents.length > 0 ? (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-3 text-xs">
                <StatusBadge tone="success">
                  {connectorSuccesses.length} succeeded
                </StatusBadge>
                <StatusBadge tone={connectorFailures.length > 0 ? "warning" : "neutral"}>
                  {connectorFailures.length} failed
                </StatusBadge>
              </div>
              {toolEvents.slice(0, 5).map((event) => (
                <div key={event.id} className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-medium text-zinc-950">
                      {event.summary}
                    </div>
                    <StatusBadge tone={toneForSeverity(event.severity)}>
                      {event.type === "tool_call_failed" ? "failed" : "completed"}
                    </StatusBadge>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                    <span>{labelForEventType(event.type)}</span>
                    {getPayloadMeta(event.payloadJson).deviceId &&
                    deviceLabels[getPayloadMeta(event.payloadJson).deviceId!] ? (
                      <span>
                        Device:{" "}
                        {deviceLabels[getPayloadMeta(event.payloadJson).deviceId!]}
                      </span>
                    ) : null}
                    {getPayloadMeta(event.payloadJson).sessionId &&
                    sessionLabels[getPayloadMeta(event.payloadJson).sessionId!] ? (
                      <span>
                        Chat:{" "}
                        {sessionLabels[getPayloadMeta(event.payloadJson).sessionId!]}
                      </span>
                    ) : null}
                    <span>{new Date(event.createdAt).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No connector actions yet"
              description="Once a connected computer completes or fails an action, the result will appear here."
            />
          )}
        </SurfaceCard>

        <SurfaceCard
          title="Approval history"
          description="Pending requests stay actionable, while resolved ones form part of the trust trail."
        >
          <div className="flex flex-wrap gap-3 text-xs">
            <StatusBadge tone={pendingApprovals.length > 0 ? "warning" : "neutral"}>
              {pendingApprovals.length} pending
            </StatusBadge>
            <StatusBadge tone={resolvedApprovals.length > 0 ? "success" : "neutral"}>
              {resolvedApprovals.length} resolved
            </StatusBadge>
          </div>
          {approvals.length > 0 ? (
            <div className="mt-4 space-y-3">
              {approvals.slice(0, 5).map((approval) => (
                <div
                  key={approval.id}
                  className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-medium text-zinc-950">
                      {approval.description}
                    </div>
                    <StatusBadge
                      tone={
                        approval.status === "pending"
                          ? "warning"
                          : approval.status === "approved"
                            ? "success"
                            : "neutral"
                      }
                    >
                      {approval.status}
                    </StatusBadge>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                    <span>{approval.type.replaceAll("_", " ")}</span>
                    <span>{new Date(approval.createdAt).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No approval history yet"
              description="Approval requests for shell and file-changing actions will appear here."
            />
          )}
        </SurfaceCard>
      </div>

      {events.length > 0 ? (
        <SurfaceCard
          title="Recent activity"
          description="These are real events from your account, not placeholder examples."
        >
          <div className="space-y-3">
            {events.map((event) => (
              <div key={event.id} className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-medium text-zinc-950">
                    {event.summary}
                  </div>
                  <StatusBadge tone={toneForSeverity(event.severity)}>
                    {event.severity}
                  </StatusBadge>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                  <span>{labelForEventType(event.type)}</span>
                  {getPayloadMeta(event.payloadJson).deviceId &&
                  deviceLabels[getPayloadMeta(event.payloadJson).deviceId!] ? (
                    <span>
                      Device: {deviceLabels[getPayloadMeta(event.payloadJson).deviceId!]}
                    </span>
                  ) : null}
                  {getPayloadMeta(event.payloadJson).sessionId &&
                  sessionLabels[getPayloadMeta(event.payloadJson).sessionId!] ? (
                    <span>
                      Chat: {sessionLabels[getPayloadMeta(event.payloadJson).sessionId!]}
                    </span>
                  ) : null}
                  <span>{new Date(event.createdAt).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </SurfaceCard>
      ) : (
        <EmptyState
          title="No activity yet"
          description="As you connect Anthropic, connect devices, and save permissions, those actions will appear here as your account history."
        />
      )}
    </div>
  );
}

