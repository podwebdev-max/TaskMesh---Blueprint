import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthForm } from "@/components/auth/AuthForm";
import { getServerSession } from "@/lib/session";

export default async function SignUpPage() {
  const session = await getServerSession();

  if (session) {
    redirect("/dashboard");
  }

  return (
    <AuthCard
      title="Create account"
      description="This links your onboarding progress, paired devices, and future provider connections to a real user account."
    >
      <AuthForm mode="sign-up" />
    </AuthCard>
  );
}

