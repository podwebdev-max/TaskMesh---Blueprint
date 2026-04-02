import { ChatOverview } from "@/components/chat/ChatOverview";
import { redirect } from "next/navigation";
import { getChatWorkspace } from "@/lib/chat";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

export default async function ChatPage({
  searchParams
}: {
  searchParams?: Promise<{ session?: string; device?: string }>;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/sign-in");
  }
  const params = await searchParams;
  const requestedSessionId = params?.session;
  const requestedDeviceId = params?.device;
  const workspace = await getChatWorkspace(session.user.id);
  const requestedSession =
    requestedSessionId && requestedSessionId !== workspace.session.id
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
            },
            activeProviderConnection: true
          }
        })
      : null;
  const activeSession = requestedSession ?? workspace.session;
  const deviceFromQuery = requestedDeviceId
    ? workspace.devices.find((device) => device.id === requestedDeviceId) ?? null
    : null;
  const sessionWithRequestedDevice =
    deviceFromQuery && activeSession.activeDeviceId !== deviceFromQuery.id
      ? {
          ...activeSession,
          activeDeviceId: deviceFromQuery.id
        }
      : activeSession;

  if (deviceFromQuery && activeSession.activeDeviceId !== deviceFromQuery.id) {
    await prisma.chatSession.update({
      where: {
        id: activeSession.id
      },
      data: {
        activeDeviceId: deviceFromQuery.id
      }
    });
  }

  return (
    <ChatOverview
      session={sessionWithRequestedDevice}
      sessions={workspace.sessions}
      devices={workspace.devices.map((device) => ({
        ...device,
        lastSeenAt: device.lastSeenAt?.toISOString() ?? null
      }))}
      providers={workspace.providers}
    />
  );
}

