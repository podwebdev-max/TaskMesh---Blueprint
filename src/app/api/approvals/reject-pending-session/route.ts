import { NextResponse } from "next/server";
import { rejectPendingApprovalsForSession } from "@/lib/approvals";
import { getServerSession } from "@/lib/session";

export async function POST(req: Request) {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    sessionId?: string;
    reason?: string;
  };

  if (!body.sessionId) {
    return NextResponse.json({ error: "sessionId_required" }, { status: 400 });
  }

  const result = await rejectPendingApprovalsForSession({
    userId: session.user.id,
    sessionId: body.sessionId,
    reason: body.reason
  });

  return NextResponse.json(result);
}
