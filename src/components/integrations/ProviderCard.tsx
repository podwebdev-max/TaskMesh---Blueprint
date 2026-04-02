import { StatusBadge } from "@/components/ui/StatusBadge";
import type { ProviderDefinition } from "./providerData";

function statusTone(status: ProviderDefinition["status"]) {
  if (status === "recommended") return "accent";
  if (status === "available") return "success";
  return "warning";
}

function statusLabel(status: ProviderDefinition["status"]) {
  if (status === "recommended") return "Recommended";
  if (status === "available") return "Ready next";
  return "Coming soon";
}

export function ProviderCard({
  provider,
  selected,
  onSelect
}: {
  provider: ProviderDefinition;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full rounded-[24px] border p-4 text-left transition ${
        selected
          ? "border-violet-400/25 bg-[linear-gradient(135deg,rgba(139,92,246,0.22),rgba(34,211,238,0.10))] text-white shadow-[0_10px_30px_rgba(76,29,149,0.24)]"
          : "border-white/10 bg-white/5 text-white hover:bg-white/10"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="text-sm font-medium">{provider.name}</div>
        <StatusBadge tone={selected ? "neutral" : statusTone(provider.status)}>
          {statusLabel(provider.status)}
        </StatusBadge>
      </div>
      <p
        className={`mt-2 text-sm ${
          selected ? "text-zinc-200" : "text-zinc-300"
        }`}
      >
        {provider.shortDescription}
      </p>
      <div
        className={`mt-3 text-xs ${
          selected ? "text-zinc-300" : "text-zinc-500"
        }`}
      >
        {provider.setupHint}
      </div>
    </button>
  );
}

