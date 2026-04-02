import type { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";

function readCapabilitySnapshot(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return value as Record<string, unknown>;
}

function inferFailureReasonCode(errorSummary: string) {
  const text = errorSummary.toLowerCase();

  if (text.includes("not found")) return "not_found";
  if (text.includes("invalid") && text.includes("argument")) return "invalid_arguments";
  if (text.includes("invalid connector action arguments")) return "invalid_arguments";
  if (text.includes("unauthorized") || text.includes("invalid_secret")) {
    return "authentication_failed";
  }
  if (text.includes("no approved scope")) return "missing_scope";
  if (text.includes("permission")) return "permission_denied";
  if (text.includes("unsupported tool")) return "unsupported_tool";

  return "runtime_error";
}

async function updateDeviceCapabilitySnapshot(
  deviceId: string | null | undefined,
  updater: (current: Record<string, unknown>) => Record<string, unknown>
) {
  if (!deviceId) return;

  const existing = await prisma.device.findUnique({
    where: { id: deviceId },
    select: {
      capabilitySnapshot: true
    }
  });

  const nextSnapshot = updater(readCapabilitySnapshot(existing?.capabilitySnapshot));

  await prisma.device.update({
    where: { id: deviceId },
    data: {
      capabilitySnapshot: nextSnapshot as Prisma.InputJsonValue
    }
  });
}

export async function authenticateConnector(deviceId: string, deviceSecret: string) {
  const device = await prisma.device.findUnique({
    where: { id: deviceId }
  });

  if (!device?.deviceKeyReference) {
    return null;
  }

  const { decryptSecret } = await import("@/lib/crypto");
  const actualSecret = decryptSecret(device.deviceKeyReference);

  if (actualSecret !== deviceSecret) {
    return null;
  }

  return device;
}

export async function claimQueuedToolCallForDevice(deviceId: string) {
  const queued = await prisma.toolCall.findFirst({
    where: {
      status: "queued",
      run: {
        deviceId
      }
    },
    orderBy: {
      createdAt: "asc"
    },
    include: {
      run: true
    }
  });

  if (!queued) {
    return null;
  }

  const toolCall = await prisma.toolCall.update({
    where: { id: queued.id },
    data: {
      status: "running"
    },
    include: {
      run: true
    }
  });

  return toolCall;
}

export async function completeConnectorToolCall(input: {
  toolCallId: string;
  runId: string;
  outputSummary: string;
  rawOutputRef?: string;
  assistantText: string;
}) {
  const toolCall = await prisma.toolCall.findUnique({
    where: {
      id: input.toolCallId
    },
    include: {
      run: {
        include: {
          session: true
        }
      }
    }
  });

  if (!toolCall || toolCall.runId !== input.runId) {
    return null;
  }

  await prisma.toolCall.update({
    where: { id: toolCall.id },
    data: {
      status: "completed",
      outputSummary: input.outputSummary,
      rawOutputRef: input.rawOutputRef,
      completedAt: new Date()
    }
  });

  await prisma.agentRun.update({
    where: { id: toolCall.runId },
    data: {
      status: "completed",
      completedAt: new Date()
    }
  });

  const shouldCreateAssistantMessage =
    toolCall.run.providerType !== "anthropic_agent" || toolCall.requiresApproval;

  const assistantMessage = shouldCreateAssistantMessage
      ? await prisma.message.create({
          data: {
            sessionId: toolCall.run.sessionId,
            role: "assistant",
            content: input.assistantText,
            structuredMetadata: {
              providerType: "taskmesh_tool",
              model: toolCall.toolName,
              toolCallId: toolCall.id,
              runId: toolCall.runId,
              deviceId: toolCall.run.deviceId
            }
          }
        })
      : null;

  await updateDeviceCapabilitySnapshot(toolCall.run.deviceId, (current) => ({
    ...current,
    lastAction: {
      status: "completed",
      toolName: toolCall.toolName,
      summary: input.outputSummary,
      completedAt: new Date().toISOString(),
      failureReasonCode: null
    }
  }));

  return {
    assistantMessage,
    run: toolCall.run
  };
}

export async function failConnectorToolCall(input: {
  toolCallId: string;
  runId: string;
  errorSummary: string;
}) {
  const toolCall = await prisma.toolCall.findUnique({
    where: {
      id: input.toolCallId
    },
    include: {
      run: true
    }
  });

  if (!toolCall || toolCall.runId !== input.runId) {
    return null;
  }

  await prisma.toolCall.update({
    where: { id: toolCall.id },
    data: {
      status: "failed",
      outputSummary: input.errorSummary,
      completedAt: new Date()
    }
  });

  await prisma.agentRun.update({
    where: { id: toolCall.runId },
    data: {
      status: "failed",
      completedAt: new Date(),
      errorSummary: input.errorSummary
    }
  });

  const shouldCreateAssistantMessage =
    toolCall.run.providerType !== "anthropic_agent" || toolCall.requiresApproval;

  const assistantMessage = shouldCreateAssistantMessage
      ? await prisma.message.create({
          data: {
            sessionId: toolCall.run.sessionId,
            role: "assistant",
            content: `I tried to run ${toolCall.toolName} on your connected computer, but it failed: ${input.errorSummary}`,
            structuredMetadata: {
              state: "tool_error",
              toolName: toolCall.toolName,
              toolCallId: toolCall.id,
              runId: toolCall.runId,
              deviceId: toolCall.run.deviceId
            }
          }
        })
      : null;

  await updateDeviceCapabilitySnapshot(toolCall.run.deviceId, (current) => ({
    ...current,
    lastAction: {
      status: "failed",
      toolName: toolCall.toolName,
      summary: input.errorSummary,
      completedAt: new Date().toISOString(),
      failureReasonCode: inferFailureReasonCode(input.errorSummary)
    }
  }));

  return {
    assistantMessage,
    run: toolCall.run
  };
}

