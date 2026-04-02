import { prisma } from "@/lib/prisma";

export async function logActivity(input: {
  userId: string;
  type: string;
  summary: string;
  severity?: string;
  payloadJson?: unknown;
}) {
  return prisma.activityEvent.create({
    data: {
      userId: input.userId,
      type: input.type,
      summary: input.summary,
      severity: input.severity ?? "info",
      payloadJson:
        input.payloadJson === undefined ? undefined : (input.payloadJson as object)
    }
  });
}

