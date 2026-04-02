import { NextResponse } from "next/server";
import { logActivity } from "@/lib/activity";
import { normalizeAnthropicModel } from "@/lib/anthropic-models";
import { decryptSecret, encryptSecret, maskSecret } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

async function validateAnthropicApiKey(apiKey: string) {
  const response = await fetch("https://api.anthropic.com/v1/models", {
    method: "GET",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01"
    },
    cache: "no-store"
  });

  if (!response.ok) {
    const text = await response.text();
    return {
      ok: false as const,
      message:
        response.status === 401 || response.status === 403
          ? "Anthropic rejected this key."
          : text || "Could not validate this key."
    };
  }

  return { ok: true as const };
}

export async function POST(req: Request) {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    apiKey?: string;
    defaultModel?: string;
  };

  let apiKey = body.apiKey?.trim();
  const normalizedModel = normalizeAnthropicModel(body.defaultModel);

  if (!apiKey) {
    const connection = await prisma.providerConnection.findFirst({
      where: {
        userId: session.user.id,
        providerType: "anthropic"
      }
    });

    if (!connection) {
      return NextResponse.json({ error: "missing_api_key" }, { status: 400 });
    }

    apiKey = decryptSecret(connection.encryptedApiKey);
  }

  const validation = await validateAnthropicApiKey(apiKey);

  const connection = await prisma.providerConnection.findFirst({
    where: {
      userId: session.user.id,
      providerType: "anthropic"
    }
  });

  if (connection) {
    await prisma.providerConnection.update({
      where: { id: connection.id },
      data: {
        maskedLabel: maskSecret(apiKey),
        encryptedApiKey: body.apiKey?.trim()
          ? encryptSecret(apiKey)
          : connection.encryptedApiKey,
        defaultModel: normalizedModel || connection.defaultModel,
        testStatus: validation.ok ? "success" : "failed",
        lastTestedAt: new Date(),
        status: validation.ok ? "connected" : "error"
      }
    });
  }

  await logActivity({
    userId: session.user.id,
    type: validation.ok ? "provider_test_succeeded" : "provider_test_failed",
    summary: validation.ok
      ? "Anthropic connection test succeeded."
      : "Anthropic connection test failed.",
    severity: validation.ok ? "success" : "warning",
    payloadJson: {
      providerType: "anthropic",
      defaultModel: normalizedModel || connection?.defaultModel || null
    }
  });

  return NextResponse.json(
    validation.ok
      ? { ok: true }
      : {
          ok: false,
          error: validation.message
        },
    { status: validation.ok ? 200 : 400 }
  );
}

