import { NextResponse } from "next/server";
import { logActivity } from "@/lib/activity";
import { getOrCreateLatestChatSession } from "@/lib/chat";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

export async function GET(req: Request) {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const requestedSessionId = url.searchParams.get("sessionId");

  const chatSession =
    (requestedSessionId
      ? await prisma.chatSession.findFirst({
          where: {
            id: requestedSessionId,
            userId: session.user.id
          },
          include: {
            messages: {
              orderBy: {
                createdAt: "asc"
              }
            }
          }
        })
      : null) ?? (await getOrCreateLatestChatSession(session.user.id));

  return NextResponse.json({ session: chatSession });
}

export async function POST(req: Request) {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    title?: string;
    sessionId?: string;
    activeDeviceId?: string | null;
    activeProviderConnectionId?: string | null;
  };

  if (body.sessionId) {
    const existingSession = await prisma.chatSession.findFirst({
      where: {
        id: body.sessionId,
        userId: session.user.id
      }
    });

    if (!existingSession) {
      return NextResponse.json({ error: "session_not_found" }, { status: 404 });
    }

    let nextDeviceId: string | null = null;
    let nextProviderConnectionId: string | null = null;

    if (body.activeDeviceId) {
      const device = await prisma.device.findFirst({
        where: {
          id: body.activeDeviceId,
          userId: session.user.id
        },
        select: {
          id: true,
          name: true
        }
      });

      if (!device) {
        return NextResponse.json({ error: "device_not_found" }, { status: 404 });
      }

      nextDeviceId = device.id;
    }

    if (body.activeProviderConnectionId) {
      const providerConnection = await prisma.providerConnection.findFirst({
        where: {
          id: body.activeProviderConnectionId,
          userId: session.user.id
        },
        select: {
          id: true
        }
      });

      if (!providerConnection) {
        return NextResponse.json({ error: "provider_not_found" }, { status: 404 });
      }

      nextProviderConnectionId = providerConnection.id;
    }

    const updatedSession = await prisma.chatSession.update({
      where: { id: existingSession.id },
      data: {
        activeDeviceId: nextDeviceId,
        activeProviderConnectionId: nextProviderConnectionId
      },
      include: {
        messages: {
          orderBy: {
            createdAt: "asc"
          }
        }
      }
    });

    await logActivity({
      userId: session.user.id,
      type: "chat_target_updated",
      summary: nextDeviceId
        ? "The chat target was updated."
        : "The chat target settings were updated.",
      severity: "info",
      payloadJson: {
        sessionId: updatedSession.id,
        deviceId: nextDeviceId,
        providerConnectionId: nextProviderConnectionId
      }
    });

    return NextResponse.json({ session: updatedSession });
  }

  const defaultDevice = await prisma.device.findFirst({
    where: {
      userId: session.user.id
    },
    orderBy: [{ lastSeenAt: "desc" }, { createdAt: "desc" }]
  });

  const defaultProvider = await prisma.providerConnection.findFirst({
    where: {
      userId: session.user.id,
      providerType: "anthropic"
    },
    orderBy: {
      updatedAt: "desc"
    }
  });

  const chatSession = await prisma.chatSession.create({
    data: {
      userId: session.user.id,
      title: body.title?.trim() || "New chat",
      activeDeviceId: defaultDevice?.id,
      activeProviderConnectionId: defaultProvider?.id
    },
    include: {
      messages: {
        orderBy: {
          createdAt: "asc"
        }
      }
    }
  });

  await logActivity({
    userId: session.user.id,
    type: "chat_session_created",
    summary: "A new chat session was created.",
    severity: "info",
    payloadJson: {
      sessionId: chatSession.id
    }
  });

  return NextResponse.json({ session: chatSession });
}

export async function DELETE(req: Request) {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const sessionId = url.searchParams.get("sessionId");

  if (!sessionId) {
    return NextResponse.json({ error: "sessionId_required" }, { status: 400 });
  }

  const existingSession = await prisma.chatSession.findFirst({
    where: {
      id: sessionId,
      userId: session.user.id,
      archivedAt: null
    }
  });

  if (!existingSession) {
    return NextResponse.json({ error: "session_not_found" }, { status: 404 });
  }

  await prisma.chatSession.update({
    where: { id: existingSession.id },
    data: {
      archivedAt: new Date()
    }
  });

  await logActivity({
    userId: session.user.id,
    type: "chat_session_archived",
    summary: "A chat session was deleted from the active workspace.",
    severity: "info",
    payloadJson: {
      sessionId: existingSession.id
    }
  });

  return NextResponse.json({ ok: true });
}

