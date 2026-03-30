type Device = {
  id: string;
  name: string;
  platform: string;
  architecture?: string;
  connectorVersion?: string;
  status: "online" | "offline";
  lastSeenAt?: string;
};

async function getDevices(): Promise<Device[]> {
  const res = await fetch("/api/devices", {
    cache: "no-store"
  });
  if (!res.ok) return [];
  const data = (await res.json().catch(() => ({}))) as { devices?: Device[] };
  return data.devices ?? [];
}

function formatLastSeen(lastSeenAt?: string) {
  if (!lastSeenAt) return "—";
  const d = new Date(lastSeenAt);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString();
}

export default async function DevicesPage() {
  const devices = await getDevices();

  return (
    <div className="space-y-4">
      <div>
        <div className="text-lg font-semibold tracking-tight">Devices</div>
        <p className="mt-1 text-sm text-zinc-600">
          This is wired to the demo pairing + heartbeat APIs (no auth/DB yet).
        </p>
      </div>

      {devices.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-700">
          No devices yet. Go to <span className="font-medium">Setup</span> and
          generate a pairing code, then run the connector.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-zinc-200">
          <div className="grid grid-cols-1 divide-y divide-zinc-200">
            {devices.map((d) => (
              <div key={d.id} className="flex flex-col gap-2 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <div className="text-sm font-medium text-zinc-950">
                      {d.name}
                    </div>
                    <span
                      className={
                        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium " +
                        (d.status === "online"
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                          : "bg-zinc-50 text-zinc-700 ring-1 ring-zinc-200")
                      }
                    >
                      {d.status}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600">
                    <span className="font-mono">{d.id}</span>
                    <span>{d.platform}</span>
                    {d.architecture ? <span>{d.architecture}</span> : null}
                    {d.connectorVersion ? <span>v{d.connectorVersion}</span> : null}
                  </div>
                </div>
                <div className="text-xs text-zinc-600">
                  Last seen: {formatLastSeen(d.lastSeenAt)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

