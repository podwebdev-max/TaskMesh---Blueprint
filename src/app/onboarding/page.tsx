import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/session";

export default async function OnboardingPage() {
  const session = await getServerSession();

  redirect(session ? "/setup" : "/sign-in");
}

