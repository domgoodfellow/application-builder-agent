import type { ReactNode } from "react";

type AppShellProps = {
  sidebar: ReactNode;
  header?: ReactNode;
  children: ReactNode;
};

export function AppShell({ sidebar, header, children }: AppShellProps) {
  return (
    <main className="min-h-screen bg-[var(--app-background)] text-[var(--app-foreground)]">
      <div className="flex min-h-screen">
        {sidebar}

        <section className="flex min-w-0 flex-1 flex-col">
          {header}
          <div className="flex-1 overflow-auto p-4 md:p-6">{children}</div>
        </section>
      </div>
    </main>
  );
}
