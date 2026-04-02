import { logActivity } from "@/lib/activity";
import { prisma } from "@/lib/prisma";

function extractRequestedFileName(prompt: string) {
  const quotedMatch = prompt.match(/["']([^"']+\.[a-z0-9]+)["']/i);
  if (quotedMatch?.[1]) {
    return quotedMatch[1].trim();
  }

  const bareMatch = prompt.match(/([A-Za-z0-9._-]+\.(txt|md|mdx|json|csv))/i);
  return bareMatch?.[1]?.trim() ?? null;
}

function detectRequestedScopes(prompt: string) {
  const text = prompt.toLowerCase();
  const scopes = ["Desktop", "Documents", "Downloads"].filter((scope) =>
    text.includes(scope.toLowerCase())
  );

  return scopes.length > 0 ? scopes : ["Desktop"];
}

function extractWriteContent(prompt: string) {
  const quotedContent = prompt.match(/(?:saying|with content|containing)\s+["']([^"']+)["']/i);
  if (quotedContent?.[1]) {
    return quotedContent[1].trim();
  }

  const trailing = prompt.match(/(?:saying|with content|containing)\s+(.+)$/i);
  return trailing?.[1]?.trim() ?? "Created by TaskMesh.";
}

export function shouldRequireShellApproval(prompt: string) {
  const text = prompt.toLowerCase();

  return (
    text.includes("terminal") ||
    text.includes("shell") ||
    text.includes("command") ||
    text.includes("run ") ||
    text.includes("execute ")
  );
}

export function shouldRequireFileWriteApproval(prompt: string) {
  const text = prompt.toLowerCase();

  return Boolean(
    extractRequestedFileName(prompt) &&
      (text.includes("create") ||
        text.includes("write") ||
        text.includes("make")) &&
      (text.includes("file") || text.includes("note") || text.includes("text file"))
  );
}

export function shouldRequireFileAppendApproval(prompt: string) {
  const text = prompt.toLowerCase();

  return Boolean(
    extractRequestedFileName(prompt) &&
      (text.includes("append") ||
        text.includes("add to") ||
        text.includes("add this to")) &&
      (text.includes("file") || text.includes("note") || text.includes("text file"))
  );
}

export function shouldRequireFileReplaceApproval(prompt: string) {
  const text = prompt.toLowerCase();

  return Boolean(
    extractRequestedFileName(prompt) &&
      (text.includes("replace") ||
        text.includes("overwrite") ||
        text.includes("update")) &&
      (text.includes("file") || text.includes("note") || text.includes("text file"))
  );
}

export async function queueShellApprovalRequest(input: {
  userId: string;
  sessionId: string;
  providerType: string;
  modelName: string;
  prompt: string;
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
    return {
      created: false as const,
      assistantText:
        "I can only request shell actions after you connect a computer in TaskMesh."
    };
  }

  const profile = await prisma.permissionProfile.findFirst({
    where: {
      userId: input.userId,
      deviceId: device.id
    }
  });

  if (!profile?.canExecuteShell) {
    return {
      created: false as const,
      assistantText:
        "Terminal access is currently turned off for this computer. Enable it in Permissions before I can request shell actions."
    };
  }

  const run = await prisma.agentRun.create({
    data: {
      sessionId: input.sessionId,
      userId: input.userId,
      status: "awaiting_approval",
      providerType: input.providerType,
      modelName: input.modelName,
      deviceId: device.id
    }
  });

  const toolCall = await prisma.toolCall.create({
    data: {
      runId: run.id,
      toolName: "shell_command",
      argsJson: {
        prompt: input.prompt,
        deviceId: device.id
      },
      status: "awaiting_approval",
      requiresApproval: true
    }
  });

  const approval = await prisma.approvalRequest.create({
    data: {
      userId: input.userId,
      runId: run.id,
      toolCallId: toolCall.id,
      type: "shell_command",
      description: `TaskMesh wants approval before requesting a terminal action on ${device.name}.`,
      scopeJson: {
        prompt: input.prompt,
        deviceId: device.id,
        deviceName: device.name
      },
      status: "pending"
    }
  });

  await logActivity({
    userId: input.userId,
    type: "approval_requested",
    summary: `A shell approval request was created for ${device.name}.`,
    severity: "warning",
    payloadJson: {
      approvalId: approval.id,
      deviceId: device.id,
      toolCallId: toolCall.id,
      runId: run.id
    }
  });

  return {
    created: true as const,
    assistantText:
      "This request needs your approval before TaskMesh can continue. Review it in Activity and approve or reject it there.",
    metadata: {
      state: "awaiting_approval",
      toolName: "shell_command",
      approvalId: approval.id,
      toolCallId: toolCall.id,
      runId: run.id,
      deviceId: device.id
    }
  };
}

export async function queueFileWriteApprovalRequest(input: {
  userId: string;
  sessionId: string;
  providerType: string;
  modelName: string;
  prompt: string;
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
    return {
      created: false as const,
      assistantText:
        "I can only create files after you connect a computer in TaskMesh."
    };
  }

  const profile = await prisma.permissionProfile.findFirst({
    where: {
      userId: input.userId,
      deviceId: device.id
    }
  });

  if (!profile?.canReadFiles) {
    return {
      created: false as const,
      assistantText:
        "File access is currently turned off for this computer. Enable approved folder access in Permissions before I can create files there."
    };
  }

  const requestedFileName = extractRequestedFileName(input.prompt);
  if (!requestedFileName) {
    return {
      created: false as const,
      assistantText:
        "Tell me the exact filename you want, like `notes.txt`, so I can prepare the write request for approval."
    };
  }

  const requestedScopes = detectRequestedScopes(input.prompt);
  const content = extractWriteContent(input.prompt);

  const run = await prisma.agentRun.create({
    data: {
      sessionId: input.sessionId,
      userId: input.userId,
      status: "awaiting_approval",
      providerType: input.providerType,
      modelName: input.modelName,
      deviceId: device.id
    }
  });

  const toolCall = await prisma.toolCall.create({
    data: {
      runId: run.id,
      toolName: "write_text_file",
      argsJson: {
        prompt: input.prompt,
        deviceId: device.id,
        requestedScopes,
        requestedFileName,
        content
      },
      status: "awaiting_approval",
      requiresApproval: true
    }
  });

  const approval = await prisma.approvalRequest.create({
    data: {
      userId: input.userId,
      runId: run.id,
      toolCallId: toolCall.id,
      type: "file_write",
      description: `TaskMesh wants approval before creating ${requestedFileName} on ${device.name}.`,
      scopeJson: {
        prompt: input.prompt,
        deviceId: device.id,
        deviceName: device.name,
        requestedFileName,
        requestedScopes
      },
      status: "pending"
    }
  });

  await logActivity({
    userId: input.userId,
    type: "approval_requested",
    summary: `A file-write approval request was created for ${device.name}.`,
    severity: "warning",
    payloadJson: {
      approvalId: approval.id,
      deviceId: device.id,
      toolCallId: toolCall.id,
      runId: run.id
    }
  });

  return {
    created: true as const,
    assistantText:
      "This file creation request needs your approval before TaskMesh can continue. Review it in Activity and approve or reject it there.",
    metadata: {
      state: "awaiting_approval",
      toolName: "write_text_file",
      approvalId: approval.id,
      toolCallId: toolCall.id,
      runId: run.id,
      deviceId: device.id
    }
  };
}

export async function queueFileAppendApprovalRequest(input: {
  userId: string;
  sessionId: string;
  providerType: string;
  modelName: string;
  prompt: string;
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
    return {
      created: false as const,
      assistantText:
        "I can only append to files after you connect a computer in TaskMesh."
    };
  }

  const profile = await prisma.permissionProfile.findFirst({
    where: {
      userId: input.userId,
      deviceId: device.id
    }
  });

  if (!profile?.canReadFiles) {
    return {
      created: false as const,
      assistantText:
        "File access is currently turned off for this computer. Enable approved folder access in Permissions before I can append to files there."
    };
  }

  const requestedFileName = extractRequestedFileName(input.prompt);
  if (!requestedFileName) {
    return {
      created: false as const,
      assistantText:
        "Tell me the exact filename you want to update, like `notes.txt`, so I can prepare the append request for approval."
    };
  }

  const requestedScopes = detectRequestedScopes(input.prompt);
  const content = extractWriteContent(input.prompt);

  const run = await prisma.agentRun.create({
    data: {
      sessionId: input.sessionId,
      userId: input.userId,
      status: "awaiting_approval",
      providerType: input.providerType,
      modelName: input.modelName,
      deviceId: device.id
    }
  });

  const toolCall = await prisma.toolCall.create({
    data: {
      runId: run.id,
      toolName: "append_text_file",
      argsJson: {
        prompt: input.prompt,
        deviceId: device.id,
        requestedScopes,
        requestedFileName,
        content
      },
      status: "awaiting_approval",
      requiresApproval: true
    }
  });

  const approval = await prisma.approvalRequest.create({
    data: {
      userId: input.userId,
      runId: run.id,
      toolCallId: toolCall.id,
      type: "file_append",
      description: `TaskMesh wants approval before appending to ${requestedFileName} on ${device.name}.`,
      scopeJson: {
        prompt: input.prompt,
        deviceId: device.id,
        deviceName: device.name,
        requestedFileName,
        requestedScopes
      },
      status: "pending"
    }
  });

  await logActivity({
    userId: input.userId,
    type: "approval_requested",
    summary: `A file-append approval request was created for ${device.name}.`,
    severity: "warning",
    payloadJson: {
      approvalId: approval.id,
      deviceId: device.id,
      toolCallId: toolCall.id,
      runId: run.id
    }
  });

  return {
    created: true as const,
    assistantText:
      "This file update request needs your approval before TaskMesh can continue. Review it in Activity and approve or reject it there.",
    metadata: {
      state: "awaiting_approval",
      toolName: "append_text_file",
      approvalId: approval.id,
      toolCallId: toolCall.id,
      runId: run.id,
      deviceId: device.id
    }
  };
}

export async function queueFileReplaceApprovalRequest(input: {
  userId: string;
  sessionId: string;
  providerType: string;
  modelName: string;
  prompt: string;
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
    return {
      created: false as const,
      assistantText:
        "I can only replace file contents after you connect a computer in TaskMesh."
    };
  }

  const profile = await prisma.permissionProfile.findFirst({
    where: {
      userId: input.userId,
      deviceId: device.id
    }
  });

  if (!profile?.canReadFiles) {
    return {
      created: false as const,
      assistantText:
        "File access is currently turned off for this computer. Enable approved folder access in Permissions before I can replace file contents there."
    };
  }

  const requestedFileName = extractRequestedFileName(input.prompt);
  if (!requestedFileName) {
    return {
      created: false as const,
      assistantText:
        "Tell me the exact filename you want to replace, like `notes.txt`, so I can prepare the update request for approval."
    };
  }

  const requestedScopes = detectRequestedScopes(input.prompt);
  const content = extractWriteContent(input.prompt);

  const run = await prisma.agentRun.create({
    data: {
      sessionId: input.sessionId,
      userId: input.userId,
      status: "awaiting_approval",
      providerType: input.providerType,
      modelName: input.modelName,
      deviceId: device.id
    }
  });

  const toolCall = await prisma.toolCall.create({
    data: {
      runId: run.id,
      toolName: "replace_text_file",
      argsJson: {
        prompt: input.prompt,
        deviceId: device.id,
        requestedScopes,
        requestedFileName,
        content
      },
      status: "awaiting_approval",
      requiresApproval: true
    }
  });

  const approval = await prisma.approvalRequest.create({
    data: {
      userId: input.userId,
      runId: run.id,
      toolCallId: toolCall.id,
      type: "file_replace",
      description: `TaskMesh wants approval before replacing the contents of ${requestedFileName} on ${device.name}.`,
      scopeJson: {
        prompt: input.prompt,
        deviceId: device.id,
        deviceName: device.name,
        requestedFileName,
        requestedScopes
      },
      status: "pending"
    }
  });

  await logActivity({
    userId: input.userId,
    type: "approval_requested",
    summary: `A file-replace approval request was created for ${device.name}.`,
    severity: "warning",
    payloadJson: {
      approvalId: approval.id,
      deviceId: device.id,
      toolCallId: toolCall.id,
      runId: run.id
    }
  });

  return {
    created: true as const,
    assistantText:
      "This file replace request needs your approval before TaskMesh can continue. Review it in Activity and approve or reject it there.",
    metadata: {
      state: "awaiting_approval",
      toolName: "replace_text_file",
      approvalId: approval.id,
      toolCallId: toolCall.id,
      runId: run.id,
      deviceId: device.id
    }
  };
}

export async function resolveApprovalRequest(input: {
  userId: string;
  approvalId: string;
  decision: "approved" | "rejected";
}) {
  const approval = await prisma.approvalRequest.findFirst({
    where: {
      id: input.approvalId,
      userId: input.userId
    },
    include: {
      run: true,
      toolCall: true
    }
  });

  if (!approval) {
    return { ok: false as const, error: "approval_not_found" };
  }

  if (approval.status !== "pending") {
    return { ok: false as const, error: "approval_not_pending" };
  }

  const nextStatus = input.decision === "approved" ? "approved" : "rejected";

  await prisma.approvalRequest.update({
    where: { id: approval.id },
    data: {
      status: nextStatus,
      resolvedAt: new Date(),
      resolverUserId: input.userId
    }
  });

  const toolName = approval.toolCall?.toolName ?? "shell_command";
  const queuedLabel =
    toolName === "write_text_file"
      ? "User approved this file write request. It is queued for connector handling."
      : toolName === "append_text_file"
        ? "User approved this file append request. It is queued for connector handling."
        : toolName === "replace_text_file"
          ? "User approved this file replace request. It is queued for connector handling."
      : "User approved this shell request. It is queued for connector handling.";
  const rejectedLabel =
    toolName === "write_text_file"
      ? "User rejected this file write request."
      : toolName === "append_text_file"
        ? "User rejected this file append request."
        : toolName === "replace_text_file"
          ? "User rejected this file replace request."
      : "User rejected this shell request.";

  await prisma.toolCall.update({
    where: { id: approval.toolCallId! },
    data: {
      status: input.decision === "approved" ? "queued" : "cancelled",
      completedAt: input.decision === "rejected" ? new Date() : null,
      outputSummary: input.decision === "approved" ? queuedLabel : rejectedLabel
    }
  });

  await prisma.agentRun.update({
    where: { id: approval.runId },
    data: {
      status: input.decision === "approved" ? "running" : "aborted",
      completedAt: input.decision === "rejected" ? new Date() : null,
      abortedAt: input.decision === "rejected" ? new Date() : null,
      errorSummary:
        input.decision === "rejected"
          ? "User rejected the approval request."
          : null
    }
  });

  const assistantText =
    input.decision === "approved"
      ? toolName === "write_text_file"
        ? "You approved the file creation request. TaskMesh queued it for your connected computer."
        : toolName === "append_text_file"
          ? "You approved the file update request. TaskMesh queued it for your connected computer."
          : toolName === "replace_text_file"
            ? "You approved the file replace request. TaskMesh queued it for your connected computer."
        : "You approved the shell request. TaskMesh queued it for your connected computer."
      : toolName === "write_text_file"
        ? "You rejected the file creation request. TaskMesh will not create that file."
        : toolName === "append_text_file"
          ? "You rejected the file update request. TaskMesh will not change that file."
          : toolName === "replace_text_file"
            ? "You rejected the file replace request. TaskMesh will not replace that file."
        : "You rejected the shell request. TaskMesh will not run that terminal action.";

  const message = await prisma.message.create({
    data: {
      sessionId: approval.run.sessionId,
      role: "assistant",
      content: assistantText,
      structuredMetadata: {
        state: input.decision === "approved" ? "queued" : "rejected",
        providerType: input.decision === "approved" ? "taskmesh_tool" : undefined,
        model: input.decision === "approved" ? "shell_command" : undefined,
        toolName,
        approvalId: approval.id,
        toolCallId: approval.toolCallId,
        runId: approval.runId,
        deviceId: approval.run.deviceId
      }
    }
  });

  await logActivity({
    userId: input.userId,
    type:
      input.decision === "approved" ? "approval_approved" : "approval_rejected",
    summary:
      input.decision === "approved"
        ? toolName === "write_text_file"
          ? "A file-write approval request was approved."
          : toolName === "append_text_file"
            ? "A file-append approval request was approved."
            : toolName === "replace_text_file"
              ? "A file-replace approval request was approved."
          : "A shell approval request was approved."
        : toolName === "write_text_file"
          ? "A file-write approval request was rejected."
          : toolName === "append_text_file"
            ? "A file-append approval request was rejected."
            : toolName === "replace_text_file"
              ? "A file-replace approval request was rejected."
          : "A shell approval request was rejected.",
    severity: input.decision === "approved" ? "success" : "warning",
    payloadJson: {
      approvalId: approval.id,
      runId: approval.runId,
      toolCallId: approval.toolCallId
    }
  });

  return {
    ok: true as const,
    message
  };
}

export async function rejectPendingApprovalsForSession(input: {
  userId: string;
  sessionId: string;
  reason?: string;
}) {
  const approvals = await prisma.approvalRequest.findMany({
    where: {
      userId: input.userId,
      status: "pending",
      run: {
        sessionId: input.sessionId
      }
    },
    select: {
      id: true
    }
  });

  if (approvals.length === 0) {
    return { ok: true as const, count: 0 };
  }

  for (const approval of approvals) {
    await resolveApprovalRequest({
      userId: input.userId,
      approvalId: approval.id,
      decision: "rejected"
    });
  }

  await logActivity({
    userId: input.userId,
    type: "approval_rejected",
    summary: input.reason ?? "Pending chat approvals were automatically rejected.",
    severity: "warning",
    payloadJson: {
      sessionId: input.sessionId,
      count: approvals.length
    }
  });

  return { ok: true as const, count: approvals.length };
}

