import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthForm } from "@/components/auth/AuthForm";
import { getServerSession } from "@/lib/session";

export default async function SignInPage({
  searchParams
}: {
  searchParams?: Promise<{ callbackURL?: string }>;
}) {
  const session = await getServerSession();
  const callbackURL = (await searchParams)?.callbackURL;

  if (session) {
    redirect(callbackURL || "/dashboard");
  }

  return (
    <AuthCard
      title="Sign in"
      description="Use your account to connect the polished web UI, your paired devices, and your future Anthropic provider settings."
    >
      <AuthForm mode="sign-in" callbackURL={callbackURL || "/dashboard"} />
    </AuthCard>
  );
}

