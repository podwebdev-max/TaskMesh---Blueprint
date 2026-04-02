import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

export async function GET(req: Request) {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const sessionId = url.searchParams.get("sessionId");

  const approvals = await prisma.approvalRequest.findMany({
    where: {
      userId: session.user.id,
      status: "pending",
      ...(sessionId
        ? {
            run: {
              sessionId
            }
          }
        : {})
    },
    orderBy: {
      createdAt: "desc"
    },
    take: 20
  });

  return NextResponse.json({ approvals });
}
