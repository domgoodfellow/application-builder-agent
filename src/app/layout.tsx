import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Builder Merge Studio",
  description:
    "AI-assisted local app builder with project sandboxing and structured agent streaming",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[var(--app-background)] text-[var(--app-foreground)]">
        {children}
      </body>
    </html>
  );
}
