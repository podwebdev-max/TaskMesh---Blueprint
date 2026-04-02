import { NextResponse } from "next/server";
import { logActivity } from "@/lib/activity";
import { getOrCreatePermissionProfile } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

export async function GET(req: Request) {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const requestedDeviceId = url.searchParams.get("deviceId");

  const device =
    (requestedDeviceId
      ? await prisma.device.findFirst({
          where: {
            id: requestedDeviceId,
            userId: session.user.id
          }
        })
      : null) ??
    (await prisma.device.findFirst({
      where: {
        userId: session.user.id
      },
      orderBy: [{ lastSeenAt: "desc" }, { createdAt: "desc" }]
    }));

  if (!device) {
    return NextResponse.json({ profile: null, device: null });
  }

  const profile = await getOrCreatePermissionProfile({
    userId: session.user.id,
    deviceId: device.id
  });

  return NextResponse.json({ profile, device });
}

export async function PUT(req: Request) {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    deviceId?: string;
    canReadFiles?: boolean;
    canExecuteShell?: boolean;
    shellMode?: string;
    canUseBrowserAutomation?: boolean;
    requireApprovalForDestructive?: boolean;
    requireApprovalForShell?: boolean;
    requireApprovalForFileWrite?: boolean;
    fileReadScopes?: string[];
  };

  if (!body.deviceId) {
    return NextResponse.json({ error: "deviceId_required" }, { status: 400 });
  }

  const device = await prisma.device.findFirst({
    where: {
      id: body.deviceId,
      userId: session.user.id
    }
  });

  if (!device) {
    return NextResponse.json({ error: "device_not_found" }, { status: 404 });
  }

  const existing = await getOrCreatePermissionProfile({
    userId: session.user.id,
    deviceId: device.id
  });

  const profile = await prisma.permissionProfile.update({
    where: { id: existing.id },
    data: {
      canReadFiles: body.canReadFiles ?? existing.canReadFiles,
      canExecuteShell: body.canExecuteShell ?? existing.canExecuteShell,
      canUseBrowserAutomation:
        body.canUseBrowserAutomation ?? existing.canUseBrowserAutomation,
      requireApprovalForDestructive:
        body.requireApprovalForDestructive ??
        existing.requireApprovalForDestructive,
      requireApprovalForShell:
        body.requireApprovalForShell ?? existing.requireApprovalForShell,
      requireApprovalForFileWrite:
        body.requireApprovalForFileWrite ?? existing.requireApprovalForFileWrite,
      fileReadScopes:
        body.fileReadScopes ??
        (Array.isArray(existing.fileReadScopes)
          ? existing.fileReadScopes
          : ["Documents", "Downloads", "Desktop"]),
      shellMode:
        body.shellMode ??
        (body.canExecuteShell ?? existing.canExecuteShell
          ? existing.shellMode ?? "approval_required"
          : "disabled"),
      browserMode:
        body.canUseBrowserAutomation ?? existing.canUseBrowserAutomation
          ? "approval_required"
          : "disabled"
    }
  });

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      onboardingState: "permissions_configured"
    }
  });

  await logActivity({
    userId: session.user.id,
    type: "permissions_updated",
    summary: `Permissions were updated for ${device.name}.`,
    severity: "info",
    payloadJson: {
      deviceId: device.id,
      canReadFiles: profile.canReadFiles,
      canExecuteShell: profile.canExecuteShell,
      canUseBrowserAutomation: profile.canUseBrowserAutomation
    }
  });

  return NextResponse.json({ profile, device });
}

