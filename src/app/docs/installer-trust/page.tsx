import Link from "next/link";
import { PublicNav } from "@/components/marketing/PublicNav";
import { PageHeader } from "@/components/ui/PageHeader";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { getServerSession } from "@/lib/session";

const PLATFORM_TRUST = [
  {
    title: "macOS",
    body: "TaskMesh should ship a signed and notarized .pkg so normal users can open it without the unidentified developer warning."
  },
  {
    title: "Windows",
    body: "TaskMesh should ship a signed installer and a signed connector binary, with SmartScreen behavior validated on a fresh machine."
  },
  {
    title: "Linux",
    body: "TaskMesh should ship a signed .deb first, plus published checksums and detached signatures for verification."
  }
];

export default async function InstallerTrustPage() {
  const session = await getServerSession();

  return (
    <div className="min-h-dvh text-zinc-50">
      <PublicNav signedIn={Boolean(session)} />
      <main className="mx-auto w-full max-w-7xl px-4 py-16">
        <div className="space-y-6">
          <PageHeader
            eyebrow="Trust"
            title="Installer trust"
            description="How TaskMesh turns preview installers into trustworthy public install paths across macOS, Windows, and Linux."
            actions={
              <Link
                href="/download"
                className="inline-flex items-center justify-center rounded-2xl border border-violet-400/30 bg-[linear-gradient(135deg,rgba(139,92,246,0.28),rgba(34,211,238,0.12))] px-4 py-2 text-sm font-medium text-white transition hover:translate-y-[-1px]"
              >
                Open downloads
              </Link>
            }
          />

          <SurfaceCard title="Release standard">
            <p className="text-sm leading-6 text-zinc-300">
              The public release goal is straightforward: users should be able to
              download TaskMesh, open the installer, and trust that the artifact
              was produced and signed by TaskMesh for their platform.
            </p>
          </SurfaceCard>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {PLATFORM_TRUST.map((item) => (
              <SurfaceCard key={item.title} title={item.title}>
                <p className="text-sm leading-6 text-zinc-300">{item.body}</p>
              </SurfaceCard>
            ))}
          </div>

          <SurfaceCard title="What TaskMesh publishes">
            <div className="space-y-3 text-sm leading-6 text-zinc-300">
              <p>Packaged installer artifacts for each platform.</p>
              <p>A release manifest so the website knows which trusted artifact to prefer.</p>
              <p>Checksums for published artifacts, with Linux signatures as part of the public verification path.</p>
            </div>
          </SurfaceCard>

          <SurfaceCard title="Current implementation note">
            <p className="text-sm leading-6 text-zinc-300">
              The repository now includes the manual release scaffolding for macOS
              packaging, Windows package scaffolds, Linux package scaffolds, and
              release metadata generation. Real public trust still depends on
              applying actual signing certificates and notarization credentials at
              release time.
            </p>
          </SurfaceCard>
        </div>
      </main>
    </div>
  );
}
