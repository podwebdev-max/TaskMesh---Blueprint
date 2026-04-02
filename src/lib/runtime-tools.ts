import type { Prisma } from "@/generated/prisma";
import { logActivity } from "@/lib/activity";
import { prisma } from "@/lib/prisma";
import { getOrCreatePermissionProfile } from "@/lib/permissions";

const ALLOWED_SCOPE_NAMES = ["Desktop", "Documents", "Downloads"] as const;

export type AllowedScopeName = (typeof ALLOWED_SCOPE_NAMES)[number];

export type ToolQueueResult =
  | {
      ok: true;
      state: "completed";
      toolName: string;
      deviceId: string;
      runId: string;
      toolCallId: string;
      outputSummary: string;
      rawOutput: string | null;
    }
  | {
      ok: true;
      state: "queued";
      toolName: string;
      deviceId: string;
      runId: string;
      toolCallId: string;
      outputSummary: string;
    }
  | {
      ok: true;
      state: "awaiting_approval";
      toolName: string;
      deviceId: string;
      runId: string;
      toolCallId: string;
      approvalId: string;
      outputSummary: string;
    }
  | {
      ok: false;
      state: "blocked" | "failed";
      toolName: string;
      outputSummary: string;
    };

function isAllowedScopeName(value: unknown): value is AllowedScopeName {
  return (
    typeof value === "string" &&
    ALLOWED_SCOPE_NAMES.includes(value as AllowedScopeName)
  );
}

export function getApprovedFileReadScopes(value: unknown): AllowedScopeName[] {
  if (!Array.isArray(value)) {
    return ["Documents", "Downloads", "Desktop"];
  }

  const scopes = value.filter(isAllowedScopeName);
  return scopes.length > 0 ? scopes : ["Documents", "Downloads", "Desktop"];
}

function normalizeRequestedScopes(
  requestedScopes: unknown,
  approvedScopes: AllowedScopeName[]
) {
  if (!Array.isArray(requestedScopes)) {
    return approvedScopes;
  }

  const scopes = requestedScopes.filter(isAllowedScopeName);
  if (scopes.length === 0) {
    return approvedScopes;
  }

  return scopes.filter((scope) => approvedScopes.includes(scope));
}

function readObject(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}

async function getDeviceAndProfile(input: {
  userId: string;
  deviceId?: string | null;
}) {
  const device =
    (input.deviceId
      ? await prisma.device.findFirst({
          where: {
            id: input.deviceId,
            userId: input.userId
          }
        })
      : null) ??
    (await prisma.device.findFirst({
      where: {
        userId: input.userId
      },
      orderBy: [{ lastSeenAt: "desc" }, { createdAt: "desc" }]
    }));

  if (!device) {
    return { device: null, profile: null };
  }

  const profile = await getOrCreatePermissionProfile({
    userId: input.userId,
    deviceId: device.id
  });

  return { device, profile };
}

async function createRunWithToolCall(input: {
  sessionId: string;
  userId: string;
  providerType: string;
  modelName: string;
  deviceId: string;
  toolName: string;
  argsJson: Prisma.InputJsonValue;
  requiresApproval: boolean;
  approval?: {
    type: string;
    description: string;
    scopeJson: Prisma.InputJsonValue;
  };
}) {
  const run = await prisma.agentRun.create({
    data: {
      sessionId: input.sessionId,
      userId: input.userId,
      status: input.requiresApproval ? "awaiting_approval" : "running",
      providerType: input.providerType,
      modelName: input.modelName,
      deviceId: input.deviceId
    }
  });

  const toolCall = await prisma.toolCall.create({
    data: {
      runId: run.id,
      toolName: input.toolName,
      argsJson: input.argsJson,
      status: input.requiresApproval ? "awaiting_approval" : "queued",
      requiresApproval: input.requiresApproval
    }
  });

  if (!input.requiresApproval || !input.approval) {
    await logActivity({
      userId: input.userId,
      type: "tool_call_completed",
      summary: `TaskMesh queued ${input.toolName} for the connected computer.`,
      severity: "info",
      payloadJson: {
        deviceId: input.deviceId,
        runId: run.id,
        toolCallId: toolCall.id
      }
    });
    return { run, toolCall, approval: null };
  }

  const approval = await prisma.approvalRequest.create({
    data: {
      userId: input.userId,
      runId: run.id,
      toolCallId: toolCall.id,
      type: input.approval.type,
      description: input.approval.description,
      scopeJson: input.approval.scopeJson,
      status: "pending"
    }
  });

  await logActivity({
    userId: input.userId,
    type: "approval_requested",
    summary: input.approval.description,
    severity: "warning",
    payloadJson: {
      approvalId: approval.id,
      deviceId: input.deviceId,
      runId: run.id,
      toolCallId: toolCall.id
    }
  });

  return { run, toolCall, approval };
}

export function buildSessionStatusToolResult(input: {
  sessionId: string;
  deviceId?: string | null;
}) {
  return {
    ok: true as const,
    state: "completed" as const,
    toolName: "session_status",
    deviceId: input.deviceId ?? "none",
    runId: "session_status",
    toolCallId: "session_status",
    outputSummary: `Current chat session: ${input.sessionId}. Active device: ${input.deviceId ?? "none"}.`,
    rawOutput: JSON.stringify(
      {
        sessionId: input.sessionId,
        activeDeviceId: input.deviceId ?? null
      },
      null,
      2
    )
  };
}

export async function buildDeviceStatusToolResult(input: {
  userId: string;
  deviceId?: string | null;
}) {
  const { device } = await getDeviceAndProfile(input);

  if (!device) {
    return {
      ok: false as const,
      state: "blocked" as const,
      toolName: "device_status",
      outputSummary: "No connected device is available for this chat."
    };
  }

  const snapshot = readObject(device.capabilitySnapshot);
  const lastAction = readObject(snapshot?.lastAction);

  return {
    ok: true as const,
    state: "completed" as const,
    toolName: "device_status",
    deviceId: device.id,
    runId: "device_status",
    toolCallId: "device_status",
    outputSummary: `Device ${device.name} is ${device.status}.`,
    rawOutput: JSON.stringify(
      {
        id: device.id,
        name: device.name,
        status: device.status,
        platform: device.platform,
        architecture: device.architecture,
        connectorVersion: device.connectorVersion,
        lastSeenAt: device.lastSeenAt,
        lastAction
      },
      null,
      2
    )
  };
}

export async function queueListDirectoryTool(input: {
  userId: string;
  sessionId: string;
  providerType: string;
  modelName: string;
  deviceId?: string | null;
  requestedScopes?: unknown;
  reasoning?: string;
}) {
  const { device, profile } = await getDeviceAndProfile(input);

  if (!device) {
    return {
      ok: false as const,
      state: "blocked" as const,
      toolName: "list_directory",
      outputSummary: "No connected computer is available for this request."
    };
  }

  if (!profile?.canReadFiles) {
    return {
      ok: false as const,
      state: "blocked" as const,
      toolName: "list_directory",
      outputSummary:
        "File reading is turned off for this computer. Enable approved folder access in Permissions first."
    };
  }

  const approvedScopes = getApprovedFileReadScopes(profile.fileReadScopes);
  const requestedScopes = normalizeRequestedScopes(input.requestedScopes, approvedScopes);
  const created = await createRunWithToolCall({
    sessionId: input.sessionId,
    userId: input.userId,
    providerType: input.providerType,
    modelName: input.modelName,
    deviceId: device.id,
    toolName: "list_approved_files",
    argsJson: {
      requestedScopes,
      approvedScopes,
      reasoning: input.reasoning ?? null
    },
    requiresApproval: false
  });

  return waitForToolCall(created.toolCall.id, {
    timeoutMs: 20000,
    toolName: "list_directory",
    deviceId: device.id
  });
}

export async function queueReadFileTool(input: {
  userId: string;
  sessionId: string;
  providerType: string;
  modelName: string;
  deviceId?: string | null;
  requestedScopes?: unknown;
  fileName?: string;
  reasoning?: string;
}) {
  const { device, profile } = await getDeviceAndProfile(input);

  if (!device) {
    return {
      ok: false as const,
      state: "blocked" as const,
      toolName: "read_file",
      outputSummary: "No connected computer is available for this request."
    };
  }

  if (!profile?.canReadFiles) {
    return {
      ok: false as const,
      state: "blocked" as const,
      toolName: "read_file",
      outputSummary:
        "File reading is turned off for this computer. Enable approved folder access in Permissions first."
    };
  }

  if (!input.fileName?.trim()) {
    return {
      ok: false as const,
      state: "blocked" as const,
      toolName: "read_file",
      outputSummary: "The exact file name is required to read a file."
    };
  }

  const approvedScopes = getApprovedFileReadScopes(profile.fileReadScopes);
  const requestedScopes = normalizeRequestedScopes(input.requestedScopes, approvedScopes);
  const created = await createRunWithToolCall({
    sessionId: input.sessionId,
    userId: input.userId,
    providerType: input.providerType,
    modelName: input.modelName,
    deviceId: device.id,
    toolName: "read_specific_text_file",
    argsJson: {
      requestedScopes,
      approvedScopes,
      requestedFileName: input.fileName.trim(),
      reasoning: input.reasoning ?? null
    },
    requiresApproval: false
  });

  return waitForToolCall(created.toolCall.id, {
    timeoutMs: 20000,
    toolName: "read_file",
    deviceId: device.id
  });
}

async function queueFileMutationTool(
  input: {
    userId: string;
    sessionId: string;
    providerType: string;
    modelName: string;
    deviceId?: string | null;
    requestedScopes?: unknown;
    fileName?: string;
    content?: string;
    reasoning?: string;
  },
  config: {
    toolName: "write_text_file" | "append_text_file" | "replace_text_file";
    publicToolName: "write_file" | "append_file" | "replace_file";
    approvalType: "file_write" | "file_append" | "file_replace";
    approvalDescription: (fileName: string, deviceName: string) => string;
  }
) {
  const { device, profile } = await getDeviceAndProfile(input);

  if (!device) {
    return {
      ok: false as const,
      state: "blocked" as const,
      toolName: config.publicToolName,
      outputSummary: "No connected computer is available for this request."
    };
  }

  if (!profile?.canReadFiles) {
    return {
      ok: false as const,
      state: "blocked" as const,
      toolName: config.publicToolName,
      outputSummary:
        "File access is turned off for this computer. Enable approved folder access in Permissions first."
    };
  }

  if (!input.fileName?.trim()) {
    return {
      ok: false as const,
      state: "blocked" as const,
      toolName: config.publicToolName,
      outputSummary: "The exact file name is required for this file change."
    };
  }

  const approvedScopes = getApprovedFileReadScopes(profile.fileReadScopes);
  const requestedScopes = normalizeRequestedScopes(input.requestedScopes, approvedScopes);
  const requiresApproval =
    profile.requireApprovalForFileWrite || profile.requireApprovalForDestructive;
  const created = await createRunWithToolCall({
    sessionId: input.sessionId,
    userId: input.userId,
    providerType: input.providerType,
    modelName: input.modelName,
    deviceId: device.id,
    toolName: config.toolName,
    argsJson: {
      requestedScopes,
      requestedFileName: input.fileName.trim(),
      content: input.content ?? "",
      reasoning: input.reasoning ?? null
    },
    requiresApproval,
    approval: requiresApproval
      ? {
          type: config.approvalType,
          description: config.approvalDescription(input.fileName.trim(), device.name),
          scopeJson: {
            deviceId: device.id,
            deviceName: device.name,
            requestedScopes,
            requestedFileName: input.fileName.trim(),
            contentPreview: (input.content ?? "").slice(0, 500),
            reasoning: input.reasoning ?? null
          }
        }
      : undefined
  });

  if (created.approval) {
    return {
      ok: true as const,
      state: "awaiting_approval" as const,
      toolName: config.publicToolName,
      deviceId: device.id,
      runId: created.run.id,
      toolCallId: created.toolCall.id,
      approvalId: created.approval.id,
      outputSummary:
        "This file change requires approval before TaskMesh can continue."
    };
  }

  return waitForToolCall(created.toolCall.id, {
    timeoutMs: 20000,
    toolName: config.publicToolName,
    deviceId: device.id
  });
}

export function queueWriteFileTool(
  input: Parameters<typeof queueFileMutationTool>[0]
) {
  return queueFileMutationTool(input, {
    toolName: "write_text_file",
    publicToolName: "write_file",
    approvalType: "file_write",
    approvalDescription: (fileName, deviceName) =>
      `TaskMesh wants approval before creating ${fileName} on ${deviceName}.`
  });
}

export function queueAppendFileTool(
  input: Parameters<typeof queueFileMutationTool>[0]
) {
  return queueFileMutationTool(input, {
    toolName: "append_text_file",
    publicToolName: "append_file",
    approvalType: "file_append",
    approvalDescription: (fileName, deviceName) =>
      `TaskMesh wants approval before appending to ${fileName} on ${deviceName}.`
  });
}

export function queueReplaceFileTool(
  input: Parameters<typeof queueFileMutationTool>[0]
) {
  return queueFileMutationTool(input, {
    toolName: "replace_text_file",
    publicToolName: "replace_file",
    approvalType: "file_replace",
    approvalDescription: (fileName, deviceName) =>
      `TaskMesh wants approval before replacing the contents of ${fileName} on ${deviceName}.`
  });
}

export async function queueShellTool(input: {
  userId: string;
  sessionId: string;
  providerType: string;
  modelName: string;
  deviceId?: string | null;
  command?: string;
  reasoning?: string;
}) {
  const { device, profile } = await getDeviceAndProfile(input);

  if (!device) {
    return {
      ok: false as const,
      state: "blocked" as const,
      toolName: "shell",
      outputSummary: "No connected computer is available for this request."
    };
  }

  if (!profile?.canExecuteShell || profile.shellMode === "disabled") {
    return {
      ok: false as const,
      state: "blocked" as const,
      toolName: "shell",
      outputSummary:
        "Shell access is turned off for this computer. Enable terminal access in Permissions first."
    };
  }

  const command = input.command?.trim();
  if (!command) {
    return {
      ok: false as const,
      state: "blocked" as const,
      toolName: "shell",
      outputSummary: "A concrete shell command is required."
    };
  }

  const requiresApproval =
    profile.requireApprovalForShell || profile.shellMode !== "full";
  const created = await createRunWithToolCall({
    sessionId: input.sessionId,
    userId: input.userId,
    providerType: input.providerType,
    modelName: input.modelName,
    deviceId: device.id,
    toolName: "shell_command",
    argsJson: {
      command,
      reasoning: input.reasoning ?? null
    },
    requiresApproval,
    approval: requiresApproval
      ? {
          type: "shell_command",
          description: `TaskMesh wants approval before running a shell command on ${device.name}.`,
          scopeJson: {
            deviceId: device.id,
            deviceName: device.name,
            command,
            reasoning: input.reasoning ?? null
          }
        }
      : undefined
  });

  if (created.approval) {
    return {
      ok: true as const,
      state: "awaiting_approval" as const,
      toolName: "shell",
      deviceId: device.id,
      runId: created.run.id,
      toolCallId: created.toolCall.id,
      approvalId: created.approval.id,
      outputSummary:
        "This shell command requires approval before TaskMesh can continue."
    };
  }

  return waitForToolCall(created.toolCall.id, {
    timeoutMs: 30000,
    toolName: "shell",
    deviceId: device.id
  });
}

export async function waitForToolCall(
  toolCallId: string,
  input: {
    timeoutMs: number;
    toolName: string;
    deviceId: string;
  }
): Promise<ToolQueueResult> {
  const startedAt = Date.now();

  while (Date.now() - startedAt < input.timeoutMs) {
    const toolCall = await prisma.toolCall.findUnique({
      where: { id: toolCallId },
      include: {
        approval: true
      }
    });

    if (!toolCall) {
      return {
        ok: false,
        state: "failed",
        toolName: input.toolName,
        outputSummary: "The queued tool call could not be found."
      };
    }

    if (toolCall.status === "completed") {
      return {
        ok: true,
        state: "completed",
        toolName: input.toolName,
        deviceId: input.deviceId,
        runId: toolCall.runId,
        toolCallId: toolCall.id,
        outputSummary: toolCall.outputSummary ?? "Tool completed.",
        rawOutput: toolCall.rawOutputRef ?? null
      };
    }

    if (toolCall.status === "failed" || toolCall.status === "cancelled") {
      return {
        ok: false,
        state: "failed",
        toolName: input.toolName,
        outputSummary: toolCall.outputSummary ?? "Tool failed."
      };
    }

    if (toolCall.status === "awaiting_approval" && toolCall.approval) {
      return {
        ok: true,
        state: "awaiting_approval",
        toolName: input.toolName,
        deviceId: input.deviceId,
        runId: toolCall.runId,
        toolCallId: toolCall.id,
        approvalId: toolCall.approval.id,
        outputSummary: "This action is waiting for approval."
      };
    }

    await new Promise((resolve) => setTimeout(resolve, 1200));
  }

  const toolCall = await prisma.toolCall.findUnique({
    where: { id: toolCallId }
  });

  return {
    ok: true,
    state: "queued",
    toolName: input.toolName,
    deviceId: input.deviceId,
    runId: toolCall?.runId ?? "unknown",
    toolCallId,
    outputSummary: "The action was queued, but the connector has not returned a result yet."
  };
}
