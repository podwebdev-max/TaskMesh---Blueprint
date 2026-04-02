import { NextResponse } from "next/server";
import {
  authenticateConnector,
  claimQueuedToolCallForDevice
} from "@/lib/connector-actions";

type Body = {
  deviceId?: string;
  deviceSecret?: string;
};

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Body;

  if (!body.deviceId || !body.deviceSecret) {
    return NextResponse.json(
      { error: "deviceId_and_deviceSecret_required" },
      { status: 400 }
    );
  }

  const device = await authenticateConnector(body.deviceId, body.deviceSecret);

  if (!device) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const toolCall = await claimQueuedToolCallForDevice(device.id);

  if (!toolCall) {
    return NextResponse.json({ action: null });
  }

  return NextResponse.json({
    action: {
      toolCallId: toolCall.id,
      runId: toolCall.runId,
      toolName: toolCall.toolName,
      args: toolCall.argsJson
    }
  });
}

