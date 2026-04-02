import { ActivityOverview } from "@/components/activity/ActivityOverview";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

export default async function ActivityPage() {
  const session = await getServerSession();

  const [events, approvals, devices, chatSessions] = session
    ? await Promise.all([
        prisma.activityEvent.findMany({
          where: {
            userId: session.user.id
          },
          orderBy: {
            createdAt: "desc"
          },
          take: 30
        }),
        prisma.approvalRequest.findMany({
          where: {
            userId: session.user.id
          },
          orderBy: [{ status: "asc" }, { createdAt: "desc" }],
          take: 30
        }),
        prisma.device.findMany({
          where: {
            userId: session.user.id
          },
          select: {
            id: true,
            name: true
          }
        }),
        prisma.chatSession.findMany({
          where: {
            userId: session.user.id
          },
          select: {
            id: true,
            title: true
          }
        })
      ])
    : [[], [], [], []];

  return (
    <ActivityOverview
      events={events}
      approvals={approvals}
      deviceLabels={Object.fromEntries(devices.map((device) => [device.id, device.name]))}
      sessionLabels={Object.fromEntries(
        chatSessions.map((chatSession) => [chatSession.id, chatSession.title])
      )}
    />
  );
}

