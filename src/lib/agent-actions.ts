import { prisma } from "@/lib/prisma";
import { getOrCreatePermissionProfile } from "@/lib/permissions";

const ALLOWED_SCOPE_NAMES = ["Desktop", "Documents", "Downloads"] as const;

type AllowedScopeName = (typeof ALLOWED_SCOPE_NAMES)[number];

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

function detectRequestedScopes(prompt: string, approvedScopes: AllowedScopeName[]) {
  const text = prompt.toLowerCase();
  const requested = approvedScopes.filter((scope) =>
    text.includes(scope.toLowerCase())
  );

  return requested.length > 0 ? requested : approvedScopes;
}

export function shouldRunScopedFileList(prompt: string) {
  const text = prompt.toLowerCase();

  return (
    text.includes("downloads") ||
    text.includes("desktop") ||
    text.includes("documents") ||
    text.includes("approved folder") ||
    text.includes("approved folders") ||
    text.includes("list files") ||
    text.includes("show files") ||
    text.includes("what files")
  );
}

export function shouldRunApprovedTextFileRead(prompt: string) {
  const text = prompt.toLowerCase();

  return (
    (text.includes("latest text file") ||
      text.includes("read text file") ||
      text.includes("read the latest")) &&
    (text.includes("desktop") ||
      text.includes("documents") ||
      text.includes("downloads"))
  );
}

function extractRequestedFileName(prompt: string) {
  const quotedMatch = prompt.match(/["']([^"']+\.[a-z0-9]+)["']/i);
  if (quotedMatch?.[1]) {
    return quotedMatch[1].trim();
  }

  const bareMatch = prompt.match(/([A-Za-z0-9._-]+\.(txt|md|mdx|json|csv))/i);
  return bareMatch?.[1]?.trim() ?? null;
}

export function shouldRunSpecificApprovedFileRead(prompt: string) {
  const text = prompt.toLowerCase();
  const fileName = extractRequestedFileName(prompt);

  return Boolean(
    fileName &&
      (text.includes("read") ||
        text.includes("open") ||
        text.includes("show") ||
        text.includes("summarize"))
  );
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

export async function queueScopedFileListTool(input: {
  userId: string;
  sessionId: string;
  providerType: string;
  modelName: string;
  prompt: string;
  deviceId?: string | null;
}) {
  const { device, profile } = await getDeviceAndProfile(input);

  if (!device) {
    return {
      usedTool: false as const,
      reason: "no_device",
      assistantText:
        "I can only inspect approved folders after you connect a computer in TaskMesh."
    };
  }

  if (!profile?.canReadFiles) {
    return {
      usedTool: false as const,
      reason: "read_files_disabled",
      assistantText:
        "File reading is turned off for this computer. Enable 'Read files in approved folders' in Permissions to use this action."
    };
  }

  const approvedScopes = getApprovedFileReadScopes(profile.fileReadScopes);
  const requestedScopes = detectRequestedScopes(input.prompt, approvedScopes);

  const run = await prisma.agentRun.create({
    data: {
      sessionId: input.sessionId,
      userId: input.userId,
      status: "running",
      providerType: input.providerType,
      modelName: input.modelName,
      deviceId: device.id
    }
  });

  const toolCall = await prisma.toolCall.create({
    data: {
      runId: run.id,
      toolName: "list_approved_files",
      argsJson: {
        requestedScopes,
        approvedScopes,
        prompt: input.prompt
      },
      status: "queued",
      requiresApproval: false
    }
  });

  return {
    usedTool: true as const,
    assistantText:
      "I queued a safe file-list action for your connected computer. I will return the approved-folder results as soon as the connector reports back.",
    metadata: {
      providerType: "taskmesh_tool",
      model: "list_approved_files",
      toolCallId: toolCall.id,
      runId: run.id,
      deviceId: device.id,
      state: "queued"
    }
  };
}

export async function queueApprovedTextFileReadTool(input: {
  userId: string;
  sessionId: string;
  providerType: string;
  modelName: string;
  prompt: string;
  deviceId?: string | null;
}) {
  const { device, profile } = await getDeviceAndProfile(input);

  if (!device) {
    return {
      usedTool: false as const,
      reason: "no_device",
      assistantText:
        "I can only read approved text files after you connect a computer in TaskMesh."
    };
  }

  if (!profile?.canReadFiles) {
    return {
      usedTool: false as const,
      reason: "read_files_disabled",
      assistantText:
        "File reading is turned off for this computer. Enable 'Read files in approved folders' in Permissions to use this action."
    };
  }

  const approvedScopes = getApprovedFileReadScopes(profile.fileReadScopes);
  const requestedScopes = detectRequestedScopes(input.prompt, approvedScopes);

  const run = await prisma.agentRun.create({
    data: {
      sessionId: input.sessionId,
      userId: input.userId,
      status: "running",
      providerType: input.providerType,
      modelName: input.modelName,
      deviceId: device.id
    }
  });

  const toolCall = await prisma.toolCall.create({
    data: {
      runId: run.id,
      toolName: "read_latest_text_file",
      argsJson: {
        requestedScopes,
        approvedScopes,
        prompt: input.prompt
      },
      status: "queued",
      requiresApproval: false
    }
  });

  return {
    usedTool: true as const,
    assistantText:
      "I queued a safe text-file read for your connected computer. I will return the file contents as soon as the connector reports back.",
    metadata: {
      providerType: "taskmesh_tool",
      model: "read_latest_text_file",
      toolCallId: toolCall.id,
      runId: run.id,
      deviceId: device.id,
      state: "queued"
    }
  };
}

export async function queueSpecificApprovedFileReadTool(input: {
  userId: string;
  sessionId: string;
  providerType: string;
  modelName: string;
  prompt: string;
  deviceId?: string | null;
}) {
  const { device, profile } = await getDeviceAndProfile(input);

  if (!device) {
    return {
      usedTool: false as const,
      reason: "no_device",
      assistantText:
        "I can only read approved files after you connect a computer in TaskMesh."
    };
  }

  if (!profile?.canReadFiles) {
    return {
      usedTool: false as const,
      reason: "read_files_disabled",
      assistantText:
        "File reading is turned off for this computer. Enable 'Read files in approved folders' in Permissions to use this action."
    };
  }

  const requestedFileName = extractRequestedFileName(input.prompt);
  if (!requestedFileName) {
    return {
      usedTool: false as const,
      reason: "file_name_missing",
      assistantText:
        "Tell me the exact filename you want, like `notes.txt` or `todo.md`, and I can look for it in your approved folders."
    };
  }

  const approvedScopes = getApprovedFileReadScopes(profile.fileReadScopes);
  const requestedScopes = detectRequestedScopes(input.prompt, approvedScopes);

  const run = await prisma.agentRun.create({
    data: {
      sessionId: input.sessionId,
      userId: input.userId,
      status: "running",
      providerType: input.providerType,
      modelName: input.modelName,
      deviceId: device.id
    }
  });

  const toolCall = await prisma.toolCall.create({
    data: {
      runId: run.id,
      toolName: "read_specific_text_file",
      argsJson: {
        requestedScopes,
        approvedScopes,
        requestedFileName,
        prompt: input.prompt
      },
      status: "queued",
      requiresApproval: false
    }
  });

  return {
    usedTool: true as const,
    assistantText: `I queued a safe file read for \`${requestedFileName}\` on your connected computer. I will return the contents if it exists in your approved folders.`,
    metadata: {
      providerType: "taskmesh_tool",
      model: "read_specific_text_file",
      toolCallId: toolCall.id,
      runId: run.id,
      deviceId: device.id,
      state: "queued"
    }
  };
}

