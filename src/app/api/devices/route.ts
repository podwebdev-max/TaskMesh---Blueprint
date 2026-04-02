import { NextResponse } from "next/server";
import { logActivity } from "@/lib/activity";
import { getDeviceConnectionState } from "@/lib/devices";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

export async function GET() {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const devices = await prisma.device.findMany({
    where: {
      userId: session.user.id
    },
    orderBy: [
      {
        lastSeenAt: "desc"
      },
      {
        createdAt: "desc"
      }
    ]
  });

  return NextResponse.json({
    devices: devices.map((device) => ({
      ...device,
      status: getDeviceConnectionState(device.lastSeenAt).status
    }))
  });
}

export async function DELETE(req: Request) {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const deviceId = url.searchParams.get("deviceId");

  if (!deviceId) {
    return NextResponse.json({ error: "deviceId_required" }, { status: 400 });
  }

  const device = await prisma.device.findFirst({
    where: {
      id: deviceId,
      userId: session.user.id
    }
  });

  if (!device) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  await prisma.device.delete({
    where: {
      id: device.id
    }
  });

  await logActivity({
    userId: session.user.id,
    type: "device_removed",
    summary: `${device.name} was removed from the account.`,
    severity: "warning",
    payloadJson: {
      deviceId: device.id,
      platform: device.platform
    }
  });

  return NextResponse.json({ ok: true });
}

