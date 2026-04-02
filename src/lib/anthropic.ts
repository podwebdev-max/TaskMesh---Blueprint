import { decryptSecret } from "@/lib/crypto";
import { normalizeAnthropicModel } from "@/lib/anthropic-models";
import { prisma } from "@/lib/prisma";

type AnthropicMessage = {
  role: "user" | "assistant";
  content: string;
};

export async function getAnthropicConnectionForUser(userId: string) {
  const connection = await prisma.providerConnection.findFirst({
    where: {
      userId,
      providerType: "anthropic",
      status: "connected"
    }
  });

  if (!connection) {
    return null;
  }

  return {
    ...connection,
    apiKey: decryptSecret(connection.encryptedApiKey),
    model: normalizeAnthropicModel(connection.defaultModel)
  };
}

export async function createAnthropicChatCompletion({
  apiKey,
  model,
  messages
}: {
  apiKey: string;
  model: string;
  messages: AnthropicMessage[];
}) {
  const system =
    "You are TaskMesh, a careful personal AI assistant. Be clear, practical, and concise. If a requested computer action is not yet wired into the product, say so plainly and offer the closest supported next step.";

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model,
      max_tokens: 900,
      system,
      messages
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

  const data = (await response.json()) as {
    content?: Array<
      | {
          type: "text";
          text: string;
        }
      | {
          type: string;
        }
    >;
  };

  const text = (data.content || [])
    .filter((part): part is { type: "text"; text: string } => part.type === "text")
    .map((part) => part.text)
    .join("\n\n")
    .trim();

  if (!text) {
    throw new Error("Anthropic returned an empty response.");
  }

  return text;
}

export async function streamAnthropicChatCompletion({
  apiKey,
  model,
  messages,
  onText
}: {
  apiKey: string;
  model: string;
  messages: AnthropicMessage[];
  onText: (chunk: string) => void;
}) {
  const system =
    "You are TaskMesh, a careful personal AI assistant. Be clear, practical, and concise. If a requested computer action is not yet wired into the product, say so plainly and offer the closest supported next step.";

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model,
      max_tokens: 900,
      system,
      stream: true,
      messages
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

  if (!response.body) {
    throw new Error("Anthropic did not return a stream.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let fullText = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    while (buffer.includes("\n\n")) {
      const boundary = buffer.indexOf("\n\n");
      const rawEvent = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);

      const dataLines = rawEvent
        .split("\n")
        .filter((line) => line.startsWith("data: "))
        .map((line) => line.slice(6));

      for (const line of dataLines) {
        if (!line || line === "[DONE]") {
          continue;
        }

        const parsed = JSON.parse(line) as {
          type?: string;
          delta?: {
            type?: string;
            text?: string;
          };
        };

        if (
          parsed.type === "content_block_delta" &&
          parsed.delta?.type === "text_delta" &&
          parsed.delta.text
        ) {
          fullText += parsed.delta.text;
          onText(parsed.delta.text);
        }
      }
    }
  }

  const remainder = decoder.decode();
  if (remainder) {
    buffer += remainder;
  }

  if (!fullText.trim()) {
    throw new Error("Anthropic returned an empty response.");
  }

  return fullText.trim();
}

