import { NextResponse } from "next/server";
import { store } from "@/server/inMemoryStore";

export async function POST() {
  const token = store.createPairingToken({ ttlMinutes: 10 });
  return NextResponse.json({
    code: token.code,
    expiresAt: token.expiresAt
  });
}

