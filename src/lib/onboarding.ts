import { cache } from "react";
import { prisma } from "@/lib/prisma";

export type OnboardingSnapshot = {
  hasAccount: boolean;
  hasConnectedDevice: boolean;
  connectedDeviceCount: number;
  hasAnthropic: boolean;
  hasPermissions: boolean;
  onboardingState: string;
  completedSteps: number;
  totalSteps: number;
};

function getStickyCompletedSteps(onboardingState: string) {
  if (onboardingState === "permissions_configured") return 4;
  if (onboardingState === "provider_connected") return 3;
  if (onboardingState === "device_connected") return 2;
  return 1;
}

export const getOnboardingSnapshot = cache(
  async (
    userId?: string
  ): Promise<OnboardingSnapshot> => {
    const totalSteps = 4;

    if (!userId) {
      return {
        hasAccount: false,
        hasConnectedDevice: false,
        connectedDeviceCount: 0,
        hasAnthropic: false,
        hasPermissions: false,
        onboardingState: "welcome",
        completedSteps: 0,
        totalSteps
      };
    }

    const [user, anthropicConnection, connectedDeviceCount, permissionProfile] =
      await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          onboardingState: true
        }
      }),
      prisma.providerConnection.findFirst({
        where: {
          userId,
          providerType: "anthropic",
          status: "connected"
        },
        select: {
          id: true
        }
      }),
      prisma.device.count({
        where: {
          userId,
          status: "online"
        }
      }),
      prisma.permissionProfile.findFirst({
        where: {
          userId
        },
        select: {
          id: true
        }
      })
    ]);

    const hasConnectedDevice = connectedDeviceCount > 0;
    const hasAnthropic = Boolean(anthropicConnection);
    const hasPermissions = Boolean(permissionProfile);
    const liveCompletedSteps =
      1 +
      (hasConnectedDevice ? 1 : 0) +
      (hasAnthropic ? 1 : 0) +
      (hasPermissions ? 1 : 0);
    const onboardingState = user?.onboardingState ?? "welcome";
    const completedSteps = Math.max(
      liveCompletedSteps,
      getStickyCompletedSteps(onboardingState)
    );

    return {
      hasAccount: true,
      hasConnectedDevice,
      connectedDeviceCount,
      hasAnthropic,
      hasPermissions,
      onboardingState,
      completedSteps,
      totalSteps
    };
  }
);

