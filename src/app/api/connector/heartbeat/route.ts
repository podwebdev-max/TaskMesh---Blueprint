import { NextResponse } from "next/server";
import { heartbeatDevice } from "@/lib/devices";

type HeartbeatBody = {
  deviceId?: string;
  deviceSecret?: string;
  connectorVersion?: string;
  platform?: string;
  architecture?: string;
  supportedTools?: string[];
};

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as HeartbeatBody;
  if (!body.deviceId || !body.deviceSecret) {
    return NextResponse.json(
      { error: "deviceId_and_deviceSecret_required" },
      { status: 400 }
    );
  }

  const res = await heartbeatDevice({
    deviceId: body.deviceId,
    deviceSecret: body.deviceSecret,
    connectorVersion: body.connectorVersion,
    platform: body.platform,
    architecture: body.architecture,
    supportedTools: Array.isArray(body.supportedTools)
      ? body.supportedTools.filter((value): value is string => typeof value === "string")
      : undefined
  });
  if (!res.ok) return NextResponse.json({ error: res.error }, { status: 401 });

  return NextResponse.json({ ok: true, device: res.device });
}

