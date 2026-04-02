import { NextResponse } from "next/server";
import { approveBrowserDevicePairing } from "@/lib/devices";
import { getServerSession } from "@/lib/session";

type Body = { token?: string };

export async function POST(req: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as Body;
  if (!body.token) {
    return NextResponse.json({ error: "token_required" }, { status: 400 });
  }

  const res = await approveBrowserDevicePairing(body.token, session.user.id);
  if (!res.ok) {
    return NextResponse.json(
      { error: res.error },
      { status: res.error === "wrong_user" ? 403 : 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    deviceId: res.deviceId
  });
}

