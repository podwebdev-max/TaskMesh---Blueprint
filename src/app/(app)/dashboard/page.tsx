export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <div className="text-lg font-semibold tracking-tight">Dashboard</div>
        <p className="mt-1 text-sm text-zinc-600">
          Mission control for your agent: devices, providers, recent activity,
          and next setup steps.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
          <div className="text-sm font-medium">Connection state</div>
          <div className="mt-1 text-sm text-zinc-600">
            Not wired yet (Phase 3).
          </div>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
          <div className="text-sm font-medium">Provider status</div>
          <div className="mt-1 text-sm text-zinc-600">
            Not configured yet (Phase 2).
          </div>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
          <div className="text-sm font-medium">Pending approvals</div>
          <div className="mt-1 text-sm text-zinc-600">
            Approval system lands in Phase 5.
          </div>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
          <div className="text-sm font-medium">Suggested next steps</div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-zinc-700">
            <li>Connect an AI provider</li>
            <li>Pair a device</li>
            <li>Choose permissions</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

