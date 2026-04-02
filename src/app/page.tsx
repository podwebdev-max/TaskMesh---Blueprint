import { MarketingHome } from "@/components/marketing/MarketingHome";
import { getServerSession } from "@/lib/session";

export default async function HomePage() {
  const session = await getServerSession();

  return <MarketingHome signedIn={Boolean(session)} />;
}

