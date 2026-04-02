import { PublicDownloadsPage } from "@/components/downloads/PublicDownloadsPage";
import { PublicNav } from "@/components/marketing/PublicNav";
import { getServerSession } from "@/lib/session";

export default async function DownloadPage() {
  const session = await getServerSession();

  return (
    <div className="min-h-dvh text-zinc-50">
      <PublicNav signedIn={Boolean(session)} />
      <PublicDownloadsPage />
    </div>
  );
}
