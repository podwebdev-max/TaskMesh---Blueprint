import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { PermissionsManager } from "./PermissionsManager";
import Link from "next/link";

const PERMISSIONS = [
  {
    title: "Read files in approved folders",
    scope: "Documents, Downloads, Desktop, or a future custom approved path",
    risk: "Low to medium",
    policy: "Allowed only inside approved scopes",
    tone: "success" as const
  },
  {
    title: "Execute terminal commands",
    scope: "Local shell on a paired device",
    risk: "High",
    policy: "Approval required by default",
    tone: "warning" as const
  },
  {
    title: "Browser automation",
    scope: "Future capability",
    risk: "High",
    policy: "Not enabled in v1 foundation",
    tone: "neutral" as const
  }
];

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
  canUseBrowserAutomation: boolean;
  requireApprovalForDestructive: boolean;
  requireApprovalForShell: boolean;
  requireApprovalForFileWrite: boolean;
  fileReadScopes: unknown;
};

export function PermissionsOverview({
  device,
  devices,
  profile
}: {
  device: Device | null;
  devices: Device[];
  profile: PermissionProfile | null;
}) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Trust"
        title="Permissions"
        description="TaskMesh should explain capabilities in plain language. This page is the product trust center: what the agent can access, what needs approval, and what is still disabled."
        actions={<StatusBadge tone="warning">Policy UI preview</StatusBadge>}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <SurfaceCard title="Current default">
          <div className="text-sm font-medium text-white">
            Safer-by-default foundation
          </div>
          <p className="mt-2 text-sm leading-6 text-zinc-300">
            File reading is intended to be scoped. Shell access is visible and
            approval-gated. Destructive behavior stays off by default.
          </p>
        </SurfaceCard>
        <SurfaceCard title="Approval posture">
          <div className="text-sm font-medium text-white">
            Human-readable approvals
          </div>
          <p className="mt-2 text-sm leading-6 text-zinc-300">
            The final product will explain exactly why a risky action was
            requested, what device it applies to, and what the risk level is.
          </p>
        </SurfaceCard>
        <SurfaceCard title="What comes later">
          <div className="text-sm font-medium text-white">
            Granular device profiles
          </div>
          <p className="mt-2 text-sm leading-6 text-zinc-300">
            Per-device scopes, approval modes, and future categories like email,
            calendar, and browser control will plug into this structure.
          </p>
        </SurfaceCard>
      </div>

      {devices.length > 0 ? (
        <SurfaceCard
          title="Choose a device"
          description="Permissions are device-specific. Switch computers here before changing access rules so you always know which machine you are configuring."
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {devices.map((entry) => (
              <Link
                key={entry.id}
                href={`/permissions?device=${encodeURIComponent(entry.id)}`}
                className={`rounded-[24px] border p-4 transition ${
                  entry.id === device?.id
                    ? "border-violet-400/25 bg-[linear-gradient(135deg,rgba(139,92,246,0.22),rgba(34,211,238,0.10))] text-white shadow-[0_10px_30px_rgba(76,29,149,0.24)]"
                    : "border-white/10 bg-white/5 text-zinc-100 hover:bg-white/10"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="text-sm font-medium">{entry.name}</div>
                  <StatusBadge
                    tone={entry.status === "online" ? "success" : "neutral"}
                  >
                    {entry.status}
                  </StatusBadge>
                </div>
                <div
                  className={`mt-2 text-xs ${
                    entry.id === device?.id ? "text-zinc-200" : "text-zinc-400"
                  }`}
                >
                  Open this device's permission profile
                </div>
              </Link>
            ))}
          </div>
        </SurfaceCard>
      ) : null}

      {device && profile ? (
        <PermissionsManager key={profile.id} device={device} profile={profile} />
      ) : (
        <EmptyState
          title="Connect a computer first"
          description="Permissions are attached to a specific computer. Once you connect a device, you can choose what your assistant is allowed to do there."
        />
      )}

      <SurfaceCard
        title="Permission categories"
        description="These cards explain the trust model in plain language so people understand the rules before they turn anything on."
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {PERMISSIONS.map((permission) => (
            <div
              key={permission.title}
              className="rounded-[24px] border border-white/10 bg-white/5 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="text-sm font-medium text-white">
                  {permission.title}
                </div>
                <StatusBadge tone={permission.tone}>{permission.risk}</StatusBadge>
              </div>
              <div className="mt-3 space-y-2 text-sm text-zinc-300">
                <p>
                  <span className="font-medium text-white">Scope:</span>{" "}
                  {permission.scope}
                </p>
                <p>
                  <span className="font-medium text-white">Policy:</span>{" "}
                  {permission.policy}
                </p>
              </div>
            </div>
          ))}
        </div>
      </SurfaceCard>
    </div>
  );
}

