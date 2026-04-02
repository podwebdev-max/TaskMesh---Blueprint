import {
  buildDeviceStatusToolResult,
  buildSessionStatusToolResult,
  queueAppendFileTool,
  queueListDirectoryTool,
  queueReadFileTool,
  queueReplaceFileTool,
  queueShellTool,
  queueWriteFileTool
} from "@/lib/runtime-tools";

type AnthropicConversationMessage = {
  role: "user" | "assistant";
  content: string | Array<Record<string, unknown>>;
};

type AnthropicToolUse = {
  id: string;
  name: string;
  input?: Record<string, unknown>;
};

type RuntimeMessage = {
  role: string;
  content: string;
  structuredMetadata?: unknown;
};

function readMessageMeta(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const meta = value as Record<string, unknown>;
  return {
    state: typeof meta.state === "string" ? meta.state : null,
    providerType: typeof meta.providerType === "string" ? meta.providerType : null,
    toolName: typeof meta.toolName === "string" ? meta.toolName : null
  };
}

function shouldIncludeMessageInModelHistory(message: RuntimeMessage) {
  const meta = readMessageMeta(message.structuredMetadata);

  if (!meta) {
    return true;
  }

  if (
    meta.state === "awaiting_approval" ||
    meta.state === "queued" ||
    meta.state === "rejected"
  ) {
    return false;
  }

  return true;
}

const SYSTEM_PROMPT = [
  "You are TaskMesh, a careful personal AI assistant with access to device tools.",
  "Use tools whenever a request depends on the user's connected computer rather than guessing.",
  "Prefer the least powerful tool that can accomplish the task.",
  "If the user asks to create, write, append, or replace a text file, use the matching file tool instead of listing directories first unless directory inspection is explicitly needed.",
  "If the user says a text file should be called something like test with no extension, treat it as test.txt.",
  "If the user asks to create a text file but does not specify content, create an empty text file.",
  "Shell is powerful: only use it when file tools or status tools are insufficient.",
  "When a tool result says an action is awaiting approval or still queued, explain that clearly and do not pretend the task is finished.",
  "Keep final answers concise, practical, and grounded in the tool results."
].join(" ");

const ANTHROPIC_TOOLS = [
  {
    name: "session_status",
    description: "Inspect the active TaskMesh session and active device routing.",
    input_schema: {
      type: "object",
      properties: {},
      additionalProperties: false
    }
  },
  {
    name: "device_status",
    description: "Inspect the currently targeted device and its runtime health.",
    input_schema: {
      type: "object",
      properties: {},
      additionalProperties: false
    }
  },
  {
    name: "list_directory",
    description: "List files from approved top-level scopes on the connected computer.",
    input_schema: {
      type: "object",
      properties: {
        requestedScopes: {
          type: "array",
          items: { type: "string", enum: ["Desktop", "Documents", "Downloads"] }
        },
        reasoning: { type: "string" }
      },
      additionalProperties: false
    }
  },
  {
    name: "read_file",
    description: "Read a specific text file from approved scopes on the connected computer.",
    input_schema: {
      type: "object",
      properties: {
        requestedScopes: {
          type: "array",
          items: { type: "string", enum: ["Desktop", "Documents", "Downloads"] }
        },
        fileName: { type: "string" },
        reasoning: { type: "string" }
      },
      required: ["fileName"],
      additionalProperties: false
    }
  },
  {
    name: "write_file",
    description:
      "Create a text file on the connected computer. Use this for create/write/make file requests. If the user gives a bare file name like test, use test.txt. Content may be empty.",
    input_schema: {
      type: "object",
      properties: {
        requestedScopes: {
          type: "array",
          items: { type: "string", enum: ["Desktop", "Documents", "Downloads"] }
        },
        fileName: { type: "string" },
        content: { type: "string" },
        reasoning: { type: "string" }
      },
      required: ["fileName"],
      additionalProperties: false
    }
  },
  {
    name: "append_file",
    description: "Append text to a file on the connected computer.",
    input_schema: {
      type: "object",
      properties: {
        requestedScopes: {
          type: "array",
          items: { type: "string", enum: ["Desktop", "Documents", "Downloads"] }
        },
        fileName: { type: "string" },
        content: { type: "string" },
        reasoning: { type: "string" }
      },
      required: ["fileName", "content"],
      additionalProperties: false
    }
  },
  {
    name: "replace_file",
    description: "Replace the full contents of a file on the connected computer.",
    input_schema: {
      type: "object",
      properties: {
        requestedScopes: {
          type: "array",
          items: { type: "string", enum: ["Desktop", "Documents", "Downloads"] }
        },
        fileName: { type: "string" },
        content: { type: "string" },
        reasoning: { type: "string" }
      },
      required: ["fileName", "content"],
      additionalProperties: false
    }
  },
  {
    name: "shell",
    description:
      "Run a shell command on the connected computer when broader system access is required.",
    input_schema: {
      type: "object",
      properties: {
        command: { type: "string" },
        reasoning: { type: "string" }
      },
      required: ["command"],
      additionalProperties: false
    }
  }
];

function toolTextResult(input: { summary: string; rawOutput?: string | null }) {
  return input.rawOutput
    ? `${input.summary}\n\nRaw output:\n${input.rawOutput}`
    : input.summary;
}

function getLatestUserPrompt(messageHistory: RuntimeMessage[]) {
  for (let index = messageHistory.length - 1; index >= 0; index -= 1) {
    const entry = messageHistory[index];
    if (entry.role === "user" && entry.content.trim()) {
      return entry.content.trim();
    }
  }

  return "";
}

function inferRequestedScopesFromPrompt(prompt: string) {
  const text = prompt.toLowerCase();
  const scopes = ["Desktop", "Documents", "Downloads"].filter((scope) =>
    text.includes(scope.toLowerCase())
  );

  return scopes.length > 0 ? scopes : undefined;
}

function inferFileNameFromPrompt(prompt: string) {
  const quotedWithExt = prompt.match(/["']([^"']+\.[a-z0-9]+)["']/i)?.[1];
  if (quotedWithExt) return quotedWithExt.trim();

  const bareWithExt = prompt.match(/\b([A-Za-z0-9._-]+\.[a-z0-9]+)\b/i)?.[1];
  if (bareWithExt) return bareWithExt.trim();

  const quotedBare = prompt.match(/called\s+["']([^"']+)["']/i)?.[1];
  if (quotedBare) return `${quotedBare.trim()}.txt`;

  const namedBare = prompt.match(/\b(?:called|named)\s+([A-Za-z0-9_-]+)\b/i)?.[1];
  if (namedBare) return `${namedBare.trim()}.txt`;

  return undefined;
}

function pickBestFileNameFromPrompt(prompt: string, requestedByModel: unknown) {
  const inferred = inferFileNameFromPrompt(prompt);
  const modelFileName =
    typeof requestedByModel === "string" && requestedByModel.trim()
      ? requestedByModel.trim()
      : undefined;

  if (!inferred) {
    return modelFileName;
  }

  if (!modelFileName) {
    return inferred;
  }

  if (inferred.toLowerCase() !== modelFileName.toLowerCase()) {
    return inferred;
  }

  return modelFileName;
}

function inferContentFromPrompt(prompt: string) {
  const quoted = prompt.match(/(?:saying|with content|containing)\s+["']([^"']*)["']/i)?.[1];
  if (quoted !== undefined) return quoted;

  const trailing = prompt.match(/(?:saying|with content|containing)\s+(.+)$/i)?.[1];
  if (trailing) return trailing.trim();

  return "";
}

async function createAnthropicToolResponse(input: {
  apiKey: string;
  model: string;
  messages: AnthropicConversationMessage[];
}) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": input.apiKey,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model: input.model,
      max_tokens: 1200,
      system: SYSTEM_PROMPT,
      tools: ANTHROPIC_TOOLS,
      messages: input.messages
    }),
    cache: "no-store"
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(
      response.status === 401 || response.status === 403
        ? "Anthropic rejected the saved API key."
        : text || "Anthropic request failed."
    );
  }

  return (await response.json()) as {
    stop_reason?: string;
    content?: Array<
      | {
          type: "text";
          text: string;
        }
      | {
          type: "tool_use";
          id: string;
          name: string;
          input?: Record<string, unknown>;
        }
    >;
  };
}

async function executeToolUse(input: {
  toolUse: AnthropicToolUse;
  userId: string;
  sessionId: string;
  deviceId?: string | null;
  providerType: string;
  modelName: string;
  messageHistory: RuntimeMessage[];
}) {
  const toolInput = input.toolUse.input ?? {};
  const latestUserPrompt = getLatestUserPrompt(input.messageHistory);
  const requestedScopes =
    toolInput.requestedScopes ?? inferRequestedScopesFromPrompt(latestUserPrompt);

  switch (input.toolUse.name) {
    case "session_status":
      return buildSessionStatusToolResult({
        sessionId: input.sessionId,
        deviceId: input.deviceId
      });
    case "device_status":
      return buildDeviceStatusToolResult({
        userId: input.userId,
        deviceId: input.deviceId
      });
    case "list_directory":
      return queueListDirectoryTool({
        userId: input.userId,
        sessionId: input.sessionId,
        providerType: input.providerType,
        modelName: input.modelName,
        deviceId: input.deviceId,
        requestedScopes,
        reasoning:
          typeof toolInput.reasoning === "string" ? toolInput.reasoning : undefined
      });
    case "read_file":
      return queueReadFileTool({
        userId: input.userId,
        sessionId: input.sessionId,
        providerType: input.providerType,
        modelName: input.modelName,
        deviceId: input.deviceId,
        requestedScopes,
        fileName: pickBestFileNameFromPrompt(latestUserPrompt, toolInput.fileName),
        reasoning:
          typeof toolInput.reasoning === "string" ? toolInput.reasoning : undefined
      });
    case "write_file":
      return queueWriteFileTool({
        userId: input.userId,
        sessionId: input.sessionId,
        providerType: input.providerType,
        modelName: input.modelName,
        deviceId: input.deviceId,
        requestedScopes,
        fileName: pickBestFileNameFromPrompt(latestUserPrompt, toolInput.fileName),
        content:
          typeof toolInput.content === "string"
            ? toolInput.content
            : inferContentFromPrompt(latestUserPrompt),
        reasoning:
          typeof toolInput.reasoning === "string" ? toolInput.reasoning : undefined
      });
    case "append_file":
      return queueAppendFileTool({
        userId: input.userId,
        sessionId: input.sessionId,
        providerType: input.providerType,
        modelName: input.modelName,
        deviceId: input.deviceId,
        requestedScopes,
        fileName: pickBestFileNameFromPrompt(latestUserPrompt, toolInput.fileName),
        content:
          typeof toolInput.content === "string"
            ? toolInput.content
            : inferContentFromPrompt(latestUserPrompt),
        reasoning:
          typeof toolInput.reasoning === "string" ? toolInput.reasoning : undefined
      });
    case "replace_file":
      return queueReplaceFileTool({
        userId: input.userId,
        sessionId: input.sessionId,
        providerType: input.providerType,
        modelName: input.modelName,
        deviceId: input.deviceId,
        requestedScopes,
        fileName: pickBestFileNameFromPrompt(latestUserPrompt, toolInput.fileName),
        content:
          typeof toolInput.content === "string"
            ? toolInput.content
            : inferContentFromPrompt(latestUserPrompt),
        reasoning:
          typeof toolInput.reasoning === "string" ? toolInput.reasoning : undefined
      });
    case "shell":
      return queueShellTool({
        userId: input.userId,
        sessionId: input.sessionId,
        providerType: input.providerType,
        modelName: input.modelName,
        deviceId: input.deviceId,
        command: typeof toolInput.command === "string" ? toolInput.command : undefined,
        reasoning:
          typeof toolInput.reasoning === "string" ? toolInput.reasoning : undefined
      });
    default:
      return {
        ok: false as const,
        state: "failed" as const,
        toolName: input.toolUse.name,
        outputSummary: `Unsupported tool: ${input.toolUse.name}`
      };
  }
}

export async function runAnthropicAgentLoop(input: {
  apiKey: string;
  model: string;
  userId: string;
  sessionId: string;
  deviceId?: string | null;
  messageHistory: RuntimeMessage[];
}) {
  const messages: AnthropicConversationMessage[] = input.messageHistory
    .filter(shouldIncludeMessageInModelHistory)
    .map((entry) => ({
      role: entry.role === "assistant" ? "assistant" : "user",
      content: entry.content
    }));

  let finalText = "";
  let lastToolState = "completed";
  let lastResultMeta: Record<string, unknown> = {};

  for (let step = 0; step < 4; step += 1) {
    const response = await createAnthropicToolResponse({
      apiKey: input.apiKey,
      model: input.model,
      messages
    });

    const blocks = response.content ?? [];
    const toolUses = blocks.filter(
      (block): block is Extract<(typeof blocks)[number], { type: "tool_use" }> =>
        block.type === "tool_use"
    );
    const text = blocks
      .filter((block): block is Extract<(typeof blocks)[number], { type: "text" }> =>
        block.type === "text"
      )
      .map((block) => block.text)
      .join("\n\n")
      .trim();

    if (toolUses.length === 0) {
      finalText = text;
      break;
    }

    messages.push({
      role: "assistant",
      content: blocks as Array<Record<string, unknown>>
    });

    const toolResults: Array<Record<string, unknown>> = [];

    for (const toolUse of toolUses) {
      const result = await executeToolUse({
        toolUse,
        userId: input.userId,
        sessionId: input.sessionId,
        deviceId: input.deviceId,
        providerType: "anthropic_agent",
        modelName: input.model,
        messageHistory: input.messageHistory
      });

      lastToolState = result.state;
      lastResultMeta = {
        toolName: result.toolName,
        ...(result.ok ? { deviceId: result.deviceId, runId: result.runId, toolCallId: result.toolCallId } : {}),
        ...(result.ok && result.state === "awaiting_approval"
          ? { approvalId: result.approvalId }
          : {})
      };
      toolResults.push({
        type: "tool_result",
        tool_use_id: toolUse.id,
        content:
          result.ok && result.state === "completed"
            ? toolTextResult({
                summary: result.outputSummary,
                rawOutput: result.rawOutput
              })
            : result.outputSummary,
        is_error: !result.ok
      });
    }

    messages.push({
      role: "user",
      content: toolResults
    });
  }

  if (!finalText) {
    finalText =
      lastToolState === "queued"
        ? "I queued that action for your connected computer, but it has not returned a result yet."
        : lastToolState === "awaiting_approval"
          ? "That action now needs your approval before I can continue."
          : "I couldn't complete that action right now.";
  }

  return {
    finalText,
    metadata: {
      providerType: "anthropic",
      model: input.model,
      state: lastToolState,
      ...lastResultMeta
    }
  };
}
