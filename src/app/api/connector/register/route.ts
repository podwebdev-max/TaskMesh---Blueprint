import { NextResponse } from "next/server";
import { store } from "@/server/inMemoryStore";

type RegisterBody = {
  pairingCode?: string;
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

  const res = store.registerDevice({
    pairingCode: body.pairingCode,
    deviceName: body.deviceName,
    platform: body.platform,
    osVersion: body.osVersion,
    architecture: body.architecture,
    connectorVersion: body.connectorVersion
  });

  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 400 });
  }

  return NextResponse.json({
    deviceId: res.device.id,
    deviceSecret: res.deviceSecret
  });
}

