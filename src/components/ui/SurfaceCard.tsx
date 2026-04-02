import type { ReactNode } from "react";

export function SurfaceCard({
  title,
  description,
  children,
  className = "",
  bodyClassName = ""
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={`flex flex-col overflow-hidden rounded-[28px] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.10),rgba(255,255,255,0.04))] shadow-[0_24px_80px_rgba(2,6,23,0.48),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl ${className}`}
    >
      {title || description ? (
        <div className="border-b border-white/10 px-6 py-5">
          {title ? (
            <div className="text-sm font-medium tracking-[0.01em] text-white">{title}</div>
          ) : null}
          {description ? (
            <p className="mt-2 text-sm leading-6 text-zinc-300">{description}</p>
          ) : null}
        </div>
      ) : null}
      <div className={`min-h-0 flex-1 px-6 py-5 ${bodyClassName}`}>{children}</div>
    </section>
  );
}

