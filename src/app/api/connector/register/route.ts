import { NextResponse } from "next/server";
import { logActivity } from "@/lib/activity";
import { registerDeviceFromPairing } from "@/lib/devices";

type RegisterBody = {
  pairingCode?: string;
  existingDeviceId?: string;
  deviceName?: string;
  platform?: string;
  osVersion?: string;
  architecture?: string;
  connectorVersion?: string;
};

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as RegisterBody;
  if (!body.pairingCode || typeof body.pairingCode !== "string") {
    return NextResponse.json(
      { error: "pairingCode_required" },
      { status: 400 }
    );
  }

  const res = await registerDeviceFromPairing({
    code: body.pairingCode,
    existingDeviceId: body.existingDeviceId,
    deviceName: body.deviceName,
    platform: body.platform,
    osVersion: body.osVersion,
    architecture: body.architecture,
    connectorVersion: body.connectorVersion
  });

  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 400 });
  }

  await logActivity({
    userId: res.device.userId,
    type: "device_connected",
    summary: `${res.device.name} was connected to the account.`,
    severity: "success",
    payloadJson: {
      deviceId: res.device.id,
      platform: res.device.platform
    }
  });

  return NextResponse.json({
    deviceId: res.device.id,
    deviceSecret: res.deviceSecret
  });
}

