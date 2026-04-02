import { DownloadsOverview } from "@/components/downloads/DownloadsOverview";
import { getOnboardingSnapshot } from "@/lib/onboarding";
import { getServerSession } from "@/lib/session";

export default async function DownloadsPage() {
  const session = await getServerSession();
  const snapshot = await getOnboardingSnapshot(session?.user.id);

  return <DownloadsOverview snapshot={snapshot} />;
}
