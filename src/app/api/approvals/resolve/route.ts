import { NextResponse } from "next/server";
import { resolveApprovalRequest } from "@/lib/approvals";
import { getServerSession } from "@/lib/session";

export async function POST(req: Request) {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    approvalId?: string;
    decision?: "approved" | "rejected";
  };

  if (!body.approvalId || !body.decision) {
    return NextResponse.json(
      { error: "approvalId_and_decision_required" },
      { status: 400 }
    );
  }

  const result = await resolveApprovalRequest({
    userId: session.user.id,
    approvalId: body.approvalId,
    decision: body.decision
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true, message: result.message });
}

