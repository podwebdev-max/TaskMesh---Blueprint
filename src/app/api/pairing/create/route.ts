import { NextResponse } from "next/server";
import { createDevicePairing } from "@/lib/devices";
import { getServerSession } from "@/lib/session";

export async function POST() {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { code, pairing } = await createDevicePairing(session.user.id, 10);

  return NextResponse.json({
    code,
    expiresAt: pairing.expiresAt.toISOString()
  });
}

