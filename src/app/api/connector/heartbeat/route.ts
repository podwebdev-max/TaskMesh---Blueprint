import { NextResponse } from "next/server";
import { store } from "@/server/inMemoryStore";

type HeartbeatBody = {
  deviceId?: string;
  deviceSecret?: string;
};

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as HeartbeatBody;
  if (!body.deviceId || !body.deviceSecret) {
    return NextResponse.json(
      { error: "deviceId_and_deviceSecret_required" },
      { status: 400 }
    );
  }

  const res = store.heartbeat({
    deviceId: body.deviceId,
    deviceSecret: body.deviceSecret
  });
  if (!res.ok) return NextResponse.json({ error: res.error }, { status: 401 });

  return NextResponse.json({ ok: true, device: res.device });
}

