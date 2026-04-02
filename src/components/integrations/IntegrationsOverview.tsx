"use client";

import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { AnthropicSetupPanel } from "./AnthropicSetupPanel";

export function IntegrationsOverview({
  devices,
  anthropicSummary
}: {
  devices: Array<{
    id: string;
    name: string;
    status: string;
  }>;
  anthropicSummary: null | {
    status: string;
    defaultModel: string | null;
    testStatus: string | null;
  };
}) {
  const onlineDeviceCount = devices.filter((device) => device.status === "online").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Anthropic"
        title="Integrations"
        description="Test your key, save it, and choose the current model."
        actions={
          <StatusBadge tone={anthropicSummary ? "success" : "warning"}>
            {anthropicSummary ? "Connected" : "Not connected"}
          </StatusBadge>
        }
      />
      <AnthropicSetupPanel
        connected={Boolean(anthropicSummary)}
        currentModel={anthropicSummary?.defaultModel ?? null}
        onlineDeviceCount={onlineDeviceCount}
      />
    </div>
  );
}

