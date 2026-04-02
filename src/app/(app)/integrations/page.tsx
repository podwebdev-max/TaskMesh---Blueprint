import { IntegrationsOverview } from "@/components/integrations/IntegrationsOverview";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

export default async function IntegrationsPage() {
  const session = await getServerSession();
  const [devices, anthropicConnection] = session
    ? await Promise.all([
        prisma.device.findMany({
          where: {
            userId: session.user.id
          },
          orderBy: [{ lastSeenAt: "desc" }, { createdAt: "desc" }],
          select: {
            id: true,
            name: true,
            status: true
          }
        }),
        prisma.providerConnection.findFirst({
          where: {
            userId: session.user.id,
            providerType: "anthropic"
          },
          select: {
            status: true,
            defaultModel: true,
            testStatus: true
          }
        })
      ])
    : [[], null];

  return (
    <IntegrationsOverview
      devices={devices}
      anthropicSummary={
        anthropicConnection
          ? {
              status: anthropicConnection.status,
              defaultModel: anthropicConnection.defaultModel,
              testStatus: anthropicConnection.testStatus
            }
          : null
      }
    />
  );
}

