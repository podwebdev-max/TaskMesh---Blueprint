import { NextResponse } from "next/server";
import {
  authenticateConnector,
  completeConnectorToolCall,
  failConnectorToolCall
} from "@/lib/connector-actions";
import { logActivity } from "@/lib/activity";

type Body = {
  deviceId?: string;
  deviceSecret?: string;
  toolCallId?: string;
  runId?: string;
  success?: boolean;
  outputSummary?: string;
  rawOutputRef?: string;
  assistantText?: string;
  errorSummary?: string;
};

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Body;

  if (!body.deviceId || !body.deviceSecret || !body.toolCallId || !body.runId) {
    return NextResponse.json(
      { error: "device_credentials_and_action_ids_required" },
      { status: 400 }
    );
  }

  const device = await authenticateConnector(body.deviceId, body.deviceSecret);

  if (!device) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  if (body.success === false) {
    const failed = await failConnectorToolCall({
      toolCallId: body.toolCallId,
      runId: body.runId,
      errorSummary: body.errorSummary || "Connector action failed."
    });

    if (!failed) {
      return NextResponse.json({ error: "action_not_found" }, { status: 404 });
    }

    await logActivity({
      userId: failed.run.userId,
      type: "tool_call_failed",
      summary: `${device.name} failed a connector action.`,
      severity: "warning",
      payloadJson: {
        deviceId: device.id,
        toolCallId: body.toolCallId,
        runId: body.runId
      }
    });

    return NextResponse.json({ ok: true });
  }

  const completed = await completeConnectorToolCall({
    toolCallId: body.toolCallId,
    runId: body.runId,
    outputSummary: body.outputSummary || "Connector action completed.",
    rawOutputRef: body.rawOutputRef,
    assistantText: body.assistantText || "Connector action completed."
  });

  if (!completed) {
    return NextResponse.json({ error: "action_not_found" }, { status: 404 });
  }

  await logActivity({
    userId: completed.run.userId,
    type: "tool_call_completed",
    summary: `${device.name} completed a connector action.`,
    severity: "success",
    payloadJson: {
      deviceId: device.id,
      toolCallId: body.toolCallId,
      runId: body.runId
    }
  });

  return NextResponse.json({ ok: true });
}

