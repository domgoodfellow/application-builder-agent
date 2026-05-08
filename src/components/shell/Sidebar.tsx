"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { MenuIcon, XIcon } from "lucide-react";

export type SidebarItem = {
  href: string;
  label: string;
  description?: string;
  active?: boolean;
};

export type SidebarSection = {
  title: string;
  items: SidebarItem[];
};

type SidebarProps = {
  title: string;
  subtitle: string;
  sections: SidebarSection[];
  footer?: ReactNode;
};

function SidebarContent({
  title,
  subtitle,
  sections,
  footer,
  onNavigate,
}: SidebarProps & { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-white/10 px-4 py-5">
        <div className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-300/80">
          {title}
        </div>
        <p className="mt-2 text-sm leading-6 text-slate-400">{subtitle}</p>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5">
        <div className="space-y-6">
          {sections.map((section) => (
            <section key={section.title}>
              <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                {section.title}
              </p>
              <ul className="space-y-1">
                {section.items.map((item) => (
                  <li key={`${section.title}-${item.href}-${item.label}`}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      className={[
                        "block rounded-2xl border px-3 py-3 transition",
                        item.active
                          ? "border-cyan-400/30 bg-cyan-400/10 text-white"
                          : "border-transparent bg-white/[0.03] text-slate-300 hover:border-white/10 hover:bg-white/[0.06] hover:text-white",
                      ].join(" ")}
                    >
                      <div className="text-sm font-medium">{item.label}</div>
                      {item.description ? (
                        <div className="mt-1 text-xs leading-5 text-slate-400">
                          {item.description}
                        </div>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>

      {footer ? <div className="border-t border-white/10 p-4">{footer}</div> : null}
    </div>
  );
}

export function Sidebar(props: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="fixed left-4 top-4 z-40 rounded-xl border border-white/10 bg-slate-950/90 p-2 text-slate-100 shadow-lg backdrop-blur md:hidden"
        aria-label="Open navigation"
      >
        <MenuIcon className="h-5 w-5" />
      </button>

      <aside className="hidden min-h-screen w-80 shrink-0 border-r border-white/10 bg-slate-950/90 md:block">
        <SidebarContent {...props} />
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-slate-950/70"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation overlay"
          />

          <aside className="absolute inset-y-0 left-0 w-[21rem] max-w-[88vw] border-r border-white/10 bg-slate-950 shadow-2xl">
            <div className="flex h-full flex-col">
              <div className="flex justify-end p-3">
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-slate-200"
                  aria-label="Close navigation"
                >
                  <XIcon className="h-5 w-5" />
                </button>
              </div>
              <div className="min-h-0 flex-1">
                <SidebarContent
                  {...props}
                  onNavigate={() => {
                    setMobileOpen(false);
                  }}
                />
              </div>
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
