export default function ActivityPage() {
  return (
    <div className="space-y-4">
      <div>
        <div className="text-lg font-semibold tracking-tight">Activity</div>
        <p className="mt-1 text-sm text-zinc-600">
          Audit feed for runs, tool calls, approvals, and system events.
        </p>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-700">
        No activity yet. Once wired, this will show a chronological feed with
        severity, timestamps, and expandable details.
      </div>
    </div>
  );
}

