"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function RemoveDeviceButton({
  deviceId,
  deviceName,
  compact = false
}: {
  deviceId: string;
  deviceName: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [removing, setRemoving] = useState(false);

  return (
    <button
      type="button"
      disabled={removing}
      onClick={async () => {
        const confirmed = window.confirm(
          `Remove ${deviceName} from TaskMesh? This will unlink the device from your account and clear it from chat/device views.`
        );

        if (!confirmed) {
          return;
        }

        setRemoving(true);
        const res = await fetch(`/api/devices?deviceId=${encodeURIComponent(deviceId)}`, {
          method: "DELETE"
        });

        setRemoving(false);

        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          window.alert(data.error ?? "Could not remove this device.");
          return;
        }

        router.refresh();
      }}
      className={
        compact
          ? "inline-flex items-center justify-center rounded-xl border border-red-400/20 bg-red-500/10 px-3 py-1.5 font-medium text-red-100 transition hover:bg-red-500/16 disabled:opacity-60"
          : "inline-flex items-center justify-center rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-100 transition hover:bg-red-500/16 disabled:opacity-60"
      }
    >
      {removing ? "Removing..." : "Remove device"}
    </button>
  );
}
