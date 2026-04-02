import { PermissionsOverview } from "@/components/permissions/PermissionsOverview";
import { getOrCreatePermissionProfile } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

export default async function PermissionsPage({
  searchParams
}: {
  searchParams?: Promise<{ device?: string }>;
}) {
  const session = await getServerSession();
  const requestedDeviceId = (await searchParams)?.device;

  const devices = session
    ? await prisma.device.findMany({
        where: {
          userId: session.user.id
        },
        orderBy: [{ lastSeenAt: "desc" }, { createdAt: "desc" }]
      })
    : [];
  const device =
    devices.find((entry) => entry.id === requestedDeviceId) ??
    devices[0] ??
    null;

  const profile =
    session && device
      ? await getOrCreatePermissionProfile({
          userId: session.user.id,
          deviceId: device.id
        })
      : null;

  return <PermissionsOverview device={device} devices={devices} profile={profile} />;
}

