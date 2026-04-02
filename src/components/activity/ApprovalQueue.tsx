"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { StatusBadge } from "@/components/ui/StatusBadge";

type Approval = {
  id: string;
  type: string;
  description: string;
  status: string;
  createdAt: Date;
  scopeJson: unknown;
};

function getScope(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const scope = value as Record<string, unknown>;
  return {
    prompt: typeof scope.prompt === "string" ? scope.prompt : null,
    deviceName: typeof scope.deviceName === "string" ? scope.deviceName : null,
    command: typeof scope.command === "string" ? scope.command : null,
    requestedFileName:
      typeof scope.requestedFileName === "string" ? scope.requestedFileName : null,
    contentPreview:
      typeof scope.contentPreview === "string" ? scope.contentPreview : null
  };
}

export function ApprovalQueue({ approvals }: { approvals: Approval[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  return (
    <div className="space-y-3">
      {approvals.map((approval) => {
        const scope = getScope(approval.scopeJson);

        return (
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

            <div className="mt-3 space-y-2 text-sm text-zinc-600">
              {scope?.deviceName ? <p>Device: {scope.deviceName}</p> : null}
              {scope?.prompt ? <p>Request: {scope.prompt}</p> : null}
              {scope?.command ? (
                <div>
                  <div className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                    Command preview
                  </div>
                  <pre className="mt-1 overflow-x-auto rounded-xl bg-zinc-900 p-3 text-xs text-zinc-100">
                    {scope.command}
                  </pre>
                </div>
              ) : null}
              {scope?.requestedFileName ? (
                <p>File: {scope.requestedFileName}</p>
              ) : null}
              {scope?.contentPreview ? (
                <div>
                  <div className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                    Content preview
                  </div>
                  <pre className="mt-1 overflow-x-auto rounded-xl bg-zinc-100 p-3 text-xs text-zinc-700">
                    {scope.contentPreview}
                  </pre>
                </div>
              ) : null}
              <p>{new Date(approval.createdAt).toLocaleString()}</p>
            </div>

            {approval.status === "pending" ? (
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busyId === approval.id}
                  className="inline-flex items-center justify-center rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
                  onClick={async () => {
                    setBusyId(approval.id);
                    await fetch("/api/approvals/resolve", {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json"
                      },
                      body: JSON.stringify({
                        approvalId: approval.id,
                        decision: "approved"
                      })
                    });
                    setBusyId(null);
                    router.refresh();
                  }}
                >
                  Approve
                </button>
                <button
                  type="button"
                  disabled={busyId === approval.id}
                  className="inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-60"
                  onClick={async () => {
                    setBusyId(approval.id);
                    await fetch("/api/approvals/resolve", {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json"
                      },
                      body: JSON.stringify({
                        approvalId: approval.id,
                        decision: "rejected"
                      })
                    });
                    setBusyId(null);
                    router.refresh();
                  }}
                >
                  Reject
                </button>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

