const TONE_STYLES = {
  neutral:
    "border border-white/10 bg-white/8 text-zinc-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]",
  success:
    "border border-emerald-400/25 bg-emerald-400/12 text-emerald-100 shadow-[0_0_24px_rgba(16,185,129,0.18)]",
  warning:
    "border border-amber-400/25 bg-amber-400/12 text-amber-100 shadow-[0_0_24px_rgba(245,158,11,0.14)]",
  accent:
    "border border-violet-400/30 bg-violet-500/14 text-violet-100 shadow-[0_0_28px_rgba(139,92,246,0.22)]"
} as const;

export function StatusBadge({
  children,
  tone = "neutral"
}: {
  children: React.ReactNode;
  tone?: keyof typeof TONE_STYLES;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] backdrop-blur ${TONE_STYLES[tone]}`}
    >
      {children}
    </span>
  );
}

