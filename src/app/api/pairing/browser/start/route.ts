import { NextResponse } from "next/server";
import { createBrowserDevicePairing } from "@/lib/devices";
import { getServerSession } from "@/lib/session";

type Body = {
  deviceName?: string;
  platform?: string;
  osVersion?: string;
  architecture?: string;
  connectorVersion?: string;
};

export async function POST(req: Request) {
  const session = await getServerSession();

  const body = (await req.json().catch(() => ({}))) as Body;
  const { token, pairing } = await createBrowserDevicePairing({
    userId: session?.user.id ?? null,
    ttlMinutes: 10,
    deviceName: body.deviceName,
    platform: body.platform,
    osVersion: body.osVersion,
    architecture: body.architecture,
    connectorVersion: body.connectorVersion
  });

  return NextResponse.json({
    token,
    expiresAt: pairing.expiresAt.toISOString(),
    approveUrl: `/pair/${encodeURIComponent(token)}`
  });
}

