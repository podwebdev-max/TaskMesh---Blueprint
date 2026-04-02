import { NextResponse } from "next/server";
import { logActivity } from "@/lib/activity";
import { normalizeAnthropicModel } from "@/lib/anthropic-models";
import { encryptSecret, maskSecret } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

export async function GET() {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const connection = await prisma.providerConnection.findFirst({
    where: {
      userId: session.user.id,
      providerType: "anthropic"
    }
  });

  if (!connection) {
    return NextResponse.json({ connection: null });
  }

  return NextResponse.json({
    connection: {
      id: connection.id,
      maskedLabel: connection.maskedLabel,
      defaultModel: connection.defaultModel,
      status: connection.status,
      testStatus: connection.testStatus,
      lastTestedAt: connection.lastTestedAt
    }
  });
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

  const apiKey = body.apiKey?.trim();
  const defaultModel = normalizeAnthropicModel(body.defaultModel);

  if (!apiKey || !defaultModel) {
    return NextResponse.json(
      { error: "apiKey_and_defaultModel_required" },
      { status: 400 }
    );
  }

  const encryptedApiKey = encryptSecret(apiKey);
  const maskedLabel = maskSecret(apiKey);

  const connection = await prisma.providerConnection.upsert({
    where: {
      userId_providerType: {
        userId: session.user.id,
        providerType: "anthropic"
      }
    },
    update: {
      maskedLabel,
      encryptedApiKey,
      defaultModel,
      status: "connected"
    },
    create: {
      userId: session.user.id,
      providerType: "anthropic",
      maskedLabel,
      encryptedApiKey,
      defaultModel,
      status: "connected"
    }
  });

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      onboardingState: "provider_connected",
      defaultModelProviderId: connection.id
    }
  });

  await logActivity({
    userId: session.user.id,
    type: "provider_connected",
    summary: "Anthropic was connected and saved as the current AI provider.",
    severity: "success",
    payloadJson: {
      providerType: "anthropic",
      defaultModel
    }
  });

  return NextResponse.json({
    connection: {
      id: connection.id,
      maskedLabel: connection.maskedLabel,
      defaultModel: connection.defaultModel,
      status: connection.status,
      testStatus: connection.testStatus,
      lastTestedAt: connection.lastTestedAt
    }
  });
}

