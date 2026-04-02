import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/nav/AppShell";
import { getOnboardingSnapshot } from "@/lib/onboarding";
import { getServerSession } from "@/lib/session";

export default async function AppGroupLayout({
  children
}: {
  children: ReactNode;
}) {
  const session = await getServerSession();

  if (!session) {
    redirect("/sign-in");
  }

  const onboarding = await getOnboardingSnapshot(session.user.id);

  return <AppShell session={session} onboarding={onboarding}>{children}</AppShell>;
}

