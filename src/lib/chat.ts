import { getDeviceConnectionState } from "@/lib/devices";
import { prisma } from "@/lib/prisma";

export async function getOrCreateLatestChatSession(userId: string) {
  const existing = await prisma.chatSession.findFirst({
    where: {
      userId,
      archivedAt: null
    },
    orderBy: {
      updatedAt: "desc"
    },
    include: {
      messages: {
        orderBy: {
          createdAt: "asc"
        }
      }
    }
  });

  if (existing) {
    return existing;
  }

  const defaultDevice = await prisma.device.findFirst({
    where: {
      userId
    },
    orderBy: [{ lastSeenAt: "desc" }, { createdAt: "desc" }]
  });

  const defaultProvider = await prisma.providerConnection.findFirst({
    where: {
      userId,
      providerType: "anthropic"
    },
    orderBy: {
      updatedAt: "desc"
    }
  });

  return prisma.chatSession.create({
    data: {
      userId,
      title: "New chat",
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
}

export async function getChatWorkspace(userId: string) {
  const session = await getOrCreateLatestChatSession(userId);

  const [sessions, devices, providers] = await Promise.all([
    prisma.chatSession.findMany({
      where: {
        userId,
        archivedAt: null
      },
      orderBy: {
        updatedAt: "desc"
      },
      take: 12,
      select: {
        id: true,
        title: true,
        updatedAt: true,
        activeDeviceId: true,
        activeProviderConnectionId: true
      }
    }),
    prisma.device.findMany({
      where: {
        userId
      },
      orderBy: [{ lastSeenAt: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        name: true,
        platform: true,
        status: true,
        lastSeenAt: true
      }
    }),
    prisma.providerConnection.findMany({
      where: {
        userId
      },
      orderBy: {
        updatedAt: "desc"
      },
      select: {
        id: true,
        providerType: true,
        status: true,
        defaultModel: true,
        maskedLabel: true,
        testStatus: true
      }
    })
  ]);

  return {
    session,
    sessions,
    devices: devices.map((device) => ({
      ...device,
      status: getDeviceConnectionState(device.lastSeenAt).status
    })),
    providers
  };
}

