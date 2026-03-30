import { NextResponse } from "next/server";
import { store } from "@/server/inMemoryStore";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { token?: string };
  if (!body.token) {
    return NextResponse.json({ error: "token_required" }, { status: 400 });
  }

  const rec = store.getBrowserPairing(body.token);
  if (!rec) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (rec.status !== "approved" || !rec.issuedDeviceId) {
    return NextResponse.json({ error: "not_approved" }, { status: 400 });
  }

  // Demo mode: fetch secret from in-memory cred store.
  const devices = store.listDevices();
  const device = devices.find((d) => d.id === rec.issuedDeviceId);
  if (!device) return NextResponse.json({ error: "unknown_device" }, { status: 404 });

  const cred = store.getDeviceCredential(rec.issuedDeviceId);
  if (!cred?.deviceSecret) return NextResponse.json({ error: "missing_secret" }, { status: 500 });

  return NextResponse.json({
    deviceId: rec.issuedDeviceId,
    deviceSecret: cred.deviceSecret
  });
}

