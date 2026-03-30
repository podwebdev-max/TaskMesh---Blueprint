export default function PermissionsPage() {
  return (
    <div className="space-y-4">
      <div>
        <div className="text-lg font-semibold tracking-tight">Permissions</div>
        <p className="mt-1 text-sm text-zinc-600">
          Permission profiles and approval rules land in Phase 5.
        </p>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
        <div className="text-sm font-medium">Planned permissions</div>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-zinc-700">
          <li>Read files (scoped: Documents / Downloads / Desktop)</li>
          <li>Execute shell commands (approval required by default)</li>
          <li>Browser automation (future)</li>
        </ul>
      </div>
    </div>
  );
}

