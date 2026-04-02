import Link from "next/link";
import { PublicNav } from "@/components/marketing/PublicNav";
import { PageHeader } from "@/components/ui/PageHeader";
import { SurfaceCard } from "@/components/ui/SurfaceCard";

const DOCS_SECTIONS = [
  {
    title: "Getting started",
    description: "The shortest path from landing on TaskMesh to connecting your first computer.",
    links: [
      { href: "/download", label: "Downloads" },
      { href: "/sign-in", label: "Sign in to set up" }
    ]
  },
  {
    title: "Installer and pairing",
    description: "Platform-specific install flow, browser approval model, and pairing fallback details.",
    links: [
      { href: "/docs/connector-roadmap", label: "Connector roadmap" },
      { href: "/docs/installer-trust", label: "Installer trust" },
      { href: "/docs/connector-troubleshooting", label: "Troubleshooting" }
    ]
  },
  {
    title: "Trust and control",
    description: "Understand approvals, diagnostics, and how TaskMesh keeps local actions visible.",
    links: [
      { href: "/sign-in", label: "Sign in to dashboard" },
      { href: "/dashboard", label: "Open dashboard" }
    ]
  }
];

export function DocsHome({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <div className="min-h-dvh text-zinc-50">
      <PublicNav signedIn={signedIn} />

      <main className="mx-auto w-full max-w-7xl px-4 py-16">
        <PageHeader
          eyebrow="Docs"
          title="TaskMesh documentation"
          description="Everything around install, pairing, troubleshooting, and the web-controlled local connector model lives here."
          actions={
            <Link
              href="/download"
              className="inline-flex items-center justify-center rounded-2xl border border-violet-400/30 bg-[linear-gradient(135deg,rgba(139,92,246,0.28),rgba(34,211,238,0.12))] px-4 py-2 text-sm font-medium text-white transition hover:translate-y-[-1px]"
            >
              Open downloads
            </Link>
          }
        />

        <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {DOCS_SECTIONS.map((section) => (
            <SurfaceCard
              key={section.title}
              title={section.title}
              description={section.description}
            >
              <div className="flex flex-wrap gap-3">
                {section.links.map((link) => (
                  <Link
                    key={link.href + link.label}
                    href={link.href}
                    className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </SurfaceCard>
          ))}
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <SurfaceCard
            title="How TaskMesh works"
            description="A simple model with a lot of power behind it."
          >
            <div className="space-y-3 text-sm leading-6 text-zinc-300">
              <p>The web app is the control center for setup, permissions, chat, approvals, and diagnostics.</p>
              <p>The local connector installs on your computer, runs in the background, and connects outward to TaskMesh.</p>
              <p>When you approve local actions, the web app queues them and the connector performs them on the target computer.</p>
            </div>
          </SurfaceCard>

          <SurfaceCard
            title="Docs focus for this preview"
            description="The current docs are meant to help real people get through install and recovery without guessing."
          >
            <div className="space-y-3 text-sm leading-6 text-zinc-300">
              <p>Platform-specific completion pages now exist for macOS, Linux, and Windows.</p>
              <p>Downloads, troubleshooting, and roadmap content are separated from the app dashboard.</p>
              <p>As packaging hardens, this docs section can grow into a fuller public documentation hub.</p>
            </div>
          </SurfaceCard>
        </div>
      </main>
    </div>
  );
}
