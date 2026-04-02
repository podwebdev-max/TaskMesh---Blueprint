import { DocsHome } from "@/components/marketing/DocsHome";
import { getServerSession } from "@/lib/session";

export default async function DocsPage() {
  const session = await getServerSession();

  return <DocsHome signedIn={Boolean(session)} />;
}
