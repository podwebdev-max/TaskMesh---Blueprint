import { NextResponse } from "next/server";
import { store } from "@/server/inMemoryStore";

export async function GET() {
  const devices = store.listDevices();
  return NextResponse.json({ devices });
}

