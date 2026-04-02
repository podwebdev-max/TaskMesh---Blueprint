import { PostSignupWelcome } from "@/components/onboarding/PostSignupWelcome";
import { getOnboardingSnapshot } from "@/lib/onboarding";
import { getServerSession } from "@/lib/session";

export default async function WelcomePage() {
  const session = await getServerSession();

  if (!session) {
    return null;
  }

  const snapshot = await getOnboardingSnapshot(session.user.id);

  return (
    <PostSignupWelcome
      snapshot={{
        name: session.user.name,
        completedSteps: snapshot.completedSteps,
        totalSteps: snapshot.totalSteps
      }}
    />
  );
}
