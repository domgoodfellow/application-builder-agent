import type { ReactNode } from "react";

type PanelProps = {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
};

export function Panel({
  title,
  description,
  children,
  className = "",
}: PanelProps) {
  return (
    <section
      className={`rounded-3xl border border-white/10 bg-white/[0.04] p-5 shadow-[0_24px_80px_rgba(15,23,42,0.35)] ${className}`}
    >
      {title || description ? (
        <div className="mb-4">
          {title ? <h2 className="text-base font-semibold text-white">{title}</h2> : null}
          {description ? (
            <p className="mt-1 text-sm leading-6 text-slate-400">{description}</p>
          ) : null}
        </div>
      ) : null}

      {children}
    </section>
  );
}
