import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import Link from "next/link";

type DiagnosticsSnapshot = {
  connectedDeviceCount: number;
  onlineDeviceCount: number;
  staleDeviceCount: number;
  latestDeviceName: string | null;
  latestHeartbeatLabel: string;
  latestConnectorVersion: string | null;
  pendingApprovalCount: number;
  connectorOutcomeCount: number;
  anthropicTestStatus: string | null;
  latestFailureReasonCode: string | null;
  reportedRuntimeLabel: string | null;
  supportedToolCount: number;
};

export function SettingsOverview({
  diagnostics
}: {
  diagnostics: DiagnosticsSnapshot;
}) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Preferences"
        title="Settings"
        description="Settings should stay calm and understandable: account basics, theme, diagnostics, and advanced controls only when needed."
        actions={<StatusBadge tone="accent">Advanced diagnostics</StatusBadge>}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <SurfaceCard title="Account">
          <div className="text-sm font-medium text-zinc-950">Workspace controls</div>
          <p className="mt-2 text-sm text-zinc-600">
            This area is becoming the calmer admin view for your account-level
            setup: device fleet health, provider readiness, and recovery paths.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/devices"
              className="inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
            >
              Open devices
            </Link>
            <Link
              href="/activity"
              className="inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
            >
              Review activity
            </Link>
          </div>
        </SurfaceCard>

        <SurfaceCard title="Appearance">
          <div className="text-sm font-medium text-zinc-950">
            Light theme foundation
          </div>
          <p className="mt-2 text-sm text-zinc-600">
            The current UI is tuned for a calm, premium default theme. A theme
            toggle can plug into this settings section later.
          </p>
        </SurfaceCard>

        <SurfaceCard title="Diagnostics">
          <div className="space-y-2 text-sm text-zinc-600">
            <p>
              <span className="font-medium text-zinc-950">Connected devices:</span>{" "}
              {diagnostics.connectedDeviceCount}
            </p>
            <p>
              <span className="font-medium text-zinc-950">Online now:</span>{" "}
              {diagnostics.onlineDeviceCount}
            </p>
            <p>
              <span className="font-medium text-zinc-950">Needs attention:</span>{" "}
              {diagnostics.staleDeviceCount}
            </p>
            <p>
              <span className="font-medium text-zinc-950">Latest device:</span>{" "}
              {diagnostics.latestDeviceName ?? "None yet"}
            </p>
            <p>
              <span className="font-medium text-zinc-950">Heartbeat state:</span>{" "}
              {diagnostics.latestHeartbeatLabel}
            </p>
            <p>
              <span className="font-medium text-zinc-950">Connector version:</span>{" "}
              {diagnostics.latestConnectorVersion ?? "Unknown"}
            </p>
            <p>
              <span className="font-medium text-zinc-950">Reported runtime:</span>{" "}
              {diagnostics.reportedRuntimeLabel ?? "Unknown"}
            </p>
            <p>
              <span className="font-medium text-zinc-950">Latest failure code:</span>{" "}
              {diagnostics.latestFailureReasonCode ?? "None"}
            </p>
            <p>
              <span className="font-medium text-zinc-950">Reported tools:</span>{" "}
              {diagnostics.supportedToolCount}
            </p>
          </div>
        </SurfaceCard>

        <SurfaceCard title="Experimental">
          <div className="text-sm font-medium text-zinc-950">
            Future capability toggles
          </div>
          <p className="mt-2 text-sm text-zinc-600">
            This is where browser automation, new tools, and future interfaces
            can be exposed without cluttering the main product.
          </p>
          <div className="mt-4 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-600">
            Today this page is mostly diagnostic. Over time it becomes the place
            for account-wide defaults, theme, notification posture, and advanced
            agent behavior controls.
          </div>
        </SurfaceCard>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <SurfaceCard title="Pending approvals">
          <div className="text-2xl font-semibold tracking-tight text-zinc-950">
            {diagnostics.pendingApprovalCount}
          </div>
          <p className="mt-2 text-sm text-zinc-600">
            Approval requests waiting for review before higher-trust actions can continue.
          </p>
        </SurfaceCard>

        <SurfaceCard title="Connector outcomes">
          <div className="text-2xl font-semibold tracking-tight text-zinc-950">
            {diagnostics.connectorOutcomeCount}
          </div>
          <p className="mt-2 text-sm text-zinc-600">
            Recent completed or failed connector actions currently visible in the audit window.
          </p>
        </SurfaceCard>

        <SurfaceCard title="Anthropic test status">
          <div className="flex items-center gap-2">
            <div className="text-sm font-medium text-zinc-950">
              {diagnostics.anthropicTestStatus ?? "Not tested"}
            </div>
            <StatusBadge
              tone={
                diagnostics.anthropicTestStatus === "success"
                  ? "success"
                  : diagnostics.anthropicTestStatus === "failed"
                    ? "warning"
                    : "neutral"
              }
            >
              Provider health
            </StatusBadge>
          </div>
          <p className="mt-2 text-sm text-zinc-600">
            This keeps the saved provider connection and connector health visible in one calmer advanced view.
          </p>
        </SurfaceCard>
      </div>

      <SurfaceCard
        title="Why this page exists"
        description="Most users should not need this often, but when something feels off this page gives a compact technical summary."
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
            <div className="text-sm font-medium text-zinc-950">Connection health</div>
            <p className="mt-2 text-sm text-zinc-600">
              See whether the connector is online, stale, or missing a heartbeat.
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
            <div className="text-sm font-medium text-zinc-950">Approval backlog</div>
            <p className="mt-2 text-sm text-zinc-600">
              Check whether TaskMesh is blocked waiting for an explicit user decision.
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
            <div className="text-sm font-medium text-zinc-950">Provider health</div>
            <p className="mt-2 text-sm text-zinc-600">
              Confirm whether the current Anthropic connection has been tested recently.
            </p>
          </div>
        </div>
      </SurfaceCard>
    </div>
  );
}

