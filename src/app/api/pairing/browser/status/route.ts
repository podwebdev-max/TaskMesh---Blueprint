import { NextResponse } from "next/server";
import { getBrowserDevicePairing } from "@/lib/devices";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token") ?? "";
  if (!token) {
    return NextResponse.json({ error: "token_required" }, { status: 400 });
  }

  const rec = await getBrowserDevicePairing(token);
  if (!rec) return NextResponse.json({ error: "not_found" }, { status: 404 });

  return NextResponse.json({
    status: rec.status,
    expiresAt: rec.expiresAt,
    issuedDeviceId: rec.deviceId ?? null
  });
}

