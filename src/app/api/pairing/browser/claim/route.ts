import { NextResponse } from "next/server";
import { claimBrowserDevicePairing } from "@/lib/devices";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { token?: string };
  if (!body.token) {
    return NextResponse.json({ error: "token_required" }, { status: 400 });
  }

  const res = await claimBrowserDevicePairing(body.token);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 400 });
  }

  return NextResponse.json({
    deviceId: res.deviceId,
    deviceSecret: res.deviceSecret
  });
}

