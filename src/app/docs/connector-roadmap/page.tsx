import { PublicNav } from "@/components/marketing/PublicNav";
import { PageHeader } from "@/components/ui/PageHeader";
import { SurfaceCard } from "@/components/ui/SurfaceCard";

const PHASES = [
  {
    title: "Phase 1: Preview installer flow",
    body: "Keep the website as the control center while the connector installs in the background and pairs through browser approval."
  },
  {
    title: "Phase 2: Native packaging",
    body: "Replace the shell-first story with proper Mac and Windows installers, and improve Linux packaging without changing the account approval model."
  },
  {
    title: "Phase 3: Maintenance and updates",
    body: "Add release metadata, diagnostics, auto-update planning, and recovery flows so connected devices stay healthy over time."
  }
];

export default function ConnectorRoadmapPage() {
  return (
    <div className="min-h-dvh text-zinc-50">
      <PublicNav />
      <main className="mx-auto w-full max-w-7xl px-4 py-16">
        <div className="space-y-6">
          <PageHeader
            eyebrow="Roadmap"
            title="Connector roadmap"
            description="This is the path from today’s preview installer to the fully polished TaskMesh computer app experience."
          />

          <SurfaceCard title="Product goal">
            <p className="text-sm leading-6 text-zinc-300">
              The web app should stay in charge of setup, permissions, provider
              selection, and chat. The local connector should feel invisible:
              install it once, approve the device, and let it run quietly in the
              background.
            </p>
          </SurfaceCard>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {PHASES.map((phase) => (
              <SurfaceCard key={phase.title} title={phase.title}>
                <p className="text-sm leading-6 text-zinc-300">{phase.body}</p>
              </SurfaceCard>
            ))}
          </div>

          <SurfaceCard
            title="Roadmap file"
            description="The fuller written plan also lives in the repo for reference while we keep building."
          >
            <div className="space-y-3 text-sm text-zinc-300">
              <p>
                The internal planning document lives in{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 text-zinc-100">
                  docs/connector-roadmap.md
                </code>
                .
              </p>
              <p>
                This public page is the simpler product-facing version, focused on the
                installer and device experience.
              </p>
            </div>
          </SurfaceCard>
        </div>
      </main>
    </div>
  );
}
