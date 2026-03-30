import { NextResponse } from "next/server";
import { store } from "@/server/inMemoryStore";

type Body = {
  deviceName?: string;
  platform?: string;
  osVersion?: string;
  architecture?: string;
  connectorVersion?: string;
};

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Body;
  const rec = store.createBrowserPairing({
    ttlMinutes: 10,
    deviceName: body.deviceName,
    platform: body.platform,
    osVersion: body.osVersion,
    architecture: body.architecture,
    connectorVersion: body.connectorVersion
  });

  return NextResponse.json({
    token: rec.token,
    expiresAt: rec.expiresAt,
    approveUrl: `/pair/${encodeURIComponent(rec.token)}`
  });
}

