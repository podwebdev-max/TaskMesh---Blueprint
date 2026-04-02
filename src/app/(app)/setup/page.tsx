import { OnboardingOverview } from "@/components/onboarding/OnboardingOverview";
import { prisma } from "@/lib/prisma";
import { getOnboardingSnapshot } from "@/lib/onboarding";
import { getServerSession } from "@/lib/session";

export default async function SetupPage({
  searchParams
}: {
  searchParams?: Promise<{ mode?: string; device?: string }>;
}) {
  const session = await getServerSession();
  const snapshot = await getOnboardingSnapshot(session?.user.id);
  const params = await searchParams;
  const reconnectMode = params?.mode === "reconnect";
  const reconnectDeviceId = params?.device;
  const reconnectDevice =
    reconnectMode && session?.user.id && reconnectDeviceId
      ? await prisma.device.findFirst({
          where: {
            id: reconnectDeviceId,
            userId: session.user.id
          },
          select: {
            id: true,
            name: true,
            platform: true
          }
        })
      : null;

  return (
    <OnboardingOverview
      snapshot={snapshot}
      inApp
      mode={reconnectMode ? "reconnect" : "full"}
      reconnectDevice={reconnectDevice}
    />
  );
}
