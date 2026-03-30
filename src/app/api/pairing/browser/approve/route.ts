import { NextResponse } from "next/server";
import { store } from "@/server/inMemoryStore";

type Body = { token?: string };

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Body;
  if (!body.token) {
    return NextResponse.json({ error: "token_required" }, { status: 400 });
  }

  const res = store.approveBrowserPairing(body.token);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    deviceId: res.deviceId
  });
}

