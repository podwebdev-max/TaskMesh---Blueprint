import { prisma } from "@/lib/prisma";

export async function getOrCreatePermissionProfile(input: {
  userId: string;
  deviceId: string;
}) {
  const existing = await prisma.permissionProfile.findFirst({
    where: {
      userId: input.userId,
      deviceId: input.deviceId
    }
  });

  if (existing) {
    return existing;
  }

  return prisma.permissionProfile.create({
    data: {
      userId: input.userId,
      deviceId: input.deviceId,
      canReadFiles: true,
      fileReadScopes: ["Documents", "Downloads", "Desktop"],
      canExecuteShell: false,
      shellMode: "approval_required",
      canUseBrowserAutomation: false,
      browserMode: "disabled",
      requireApprovalForDestructive: true,
      requireApprovalForShell: true,
      requireApprovalForFileWrite: true
    }
  });
}

