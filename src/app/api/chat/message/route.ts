import { NextResponse } from "next/server";
import { runAnthropicAgentLoop } from "@/lib/agent-runtime";
import { logActivity } from "@/lib/activity";
import { rejectPendingApprovalsForSession } from "@/lib/approvals";
import { getAnthropicConnectionForUser } from "@/lib/anthropic";
import { getOrCreateLatestChatSession } from "@/lib/chat";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

export async function POST(req: Request) {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    content?: string;
    sessionId?: string;
  };
  const content = body.content?.trim();

  if (!content) {
    return NextResponse.json({ error: "content_required" }, { status: 400 });
  }

  const chatSession =
    (body.sessionId
      ? await prisma.chatSession.findFirst({
          where: {
            id: body.sessionId,
            userId: session.user.id
          }
        })
      : null) ?? (await getOrCreateLatestChatSession(session.user.id));

  const runContextMetadata = {
    sessionId: chatSession.id,
    deviceId: chatSession.activeDeviceId ?? null
  };

  await rejectPendingApprovalsForSession({
    userId: session.user.id,
    sessionId: chatSession.id,
    reason: "Pending chat approvals were automatically rejected when a new message was sent."
  });

  const userMessage = await prisma.message.create({
    data: {
      sessionId: chatSession.id,
      role: "user",
      content,
      structuredMetadata: runContextMetadata
    }
  });

  const messageHistory = await prisma.message.findMany({
    where: {
      sessionId: chatSession.id
    },
    orderBy: {
      createdAt: "asc"
    },
    take: 20
  });

  const anthropicConnection = await getAnthropicConnectionForUser(session.user.id);

  await prisma.chatSession.update({
    where: { id: chatSession.id },
    data: {
      title:
        chatSession.title === "New chat"
          ? content.slice(0, 60)
          : chatSession.title
    }
  });

  await logActivity({
    userId: session.user.id,
    type: "chat_message_sent",
    summary: "A new chat message was sent.",
    severity: "info",
    payloadJson: {
      sessionId: chatSession.id,
      providerType: anthropicConnection ? "anthropic" : null,
      deviceId: chatSession.activeDeviceId ?? null
    }
  });

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const send = (payload: unknown) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));
      };

      void (async () => {
        send({
          type: "user_message",
          message: userMessage
        });

        if (!anthropicConnection) {
          const assistantContent =
            "Your message was saved, but Anthropic is not connected yet. Add your API key in Integrations so TaskMesh can answer here.";
          const structuredMetadata = {
            ...runContextMetadata,
            state: "provider_not_connected"
          };

          send({
            type: "assistant_start",
            meta: structuredMetadata
          });
          send({
            type: "assistant_delta",
            delta: assistantContent
          });

          const assistantMessage = await prisma.message.create({
            data: {
              sessionId: chatSession.id,
              role: "assistant",
              content: assistantContent,
              structuredMetadata
            }
          });

          send({
            type: "assistant_done",
            message: assistantMessage
          });
          controller.close();
          return;
        }

        const structuredMetadata = {
          ...runContextMetadata,
          providerType: "anthropic",
          model: anthropicConnection.model
        };

        send({
          type: "assistant_start",
          meta: structuredMetadata
        });

        try {
          const result = await runAnthropicAgentLoop({
            apiKey: anthropicConnection.apiKey,
            model: anthropicConnection.model,
            userId: session.user.id,
            sessionId: chatSession.id,
            deviceId: chatSession.activeDeviceId,
            messageHistory: messageHistory.map((entry) => ({
              role: entry.role,
              content: entry.content,
              structuredMetadata: entry.structuredMetadata
            }))
          });

          send({
            type: "assistant_delta",
            delta: result.finalText
          });

          const assistantMessage = await prisma.message.create({
            data: {
              sessionId: chatSession.id,
              role: "assistant",
              content: result.finalText,
              structuredMetadata: {
                ...structuredMetadata,
                ...result.metadata
              }
            }
          });

          await logActivity({
            userId: session.user.id,
            type: "tool_call_completed",
            summary: "Anthropic completed a model-driven TaskMesh run.",
            severity: "info",
            payloadJson: {
              sessionId: chatSession.id,
              deviceId: chatSession.activeDeviceId ?? null
            }
          });

          send({
            type: "assistant_done",
            message: assistantMessage
          });
        } catch (error) {
          const assistantContent =
            error instanceof Error
              ? `TaskMesh could not reach Anthropic: ${error.message}`
              : "TaskMesh could not reach Anthropic right now.";

          send({
            type: "assistant_delta",
            delta: assistantContent
          });

          const assistantMessage = await prisma.message.create({
            data: {
              sessionId: chatSession.id,
              role: "assistant",
              content: assistantContent,
              structuredMetadata: {
                ...runContextMetadata,
                state: "provider_error"
              }
            }
          });

          send({
            type: "assistant_done",
            message: assistantMessage
          });
        } finally {
          controller.close();
        }
      })().catch((error) => {
        controller.error(error);
      });
    }
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

