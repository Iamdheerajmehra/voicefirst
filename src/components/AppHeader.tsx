"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AppHeader() {
  const pathname = usePathname();
  const isDashboard = pathname?.startsWith("/dashboard");

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-zinc-950 text-white font-display text-xs font-bold tracking-tight">
              VF
            </span>
            <span className="font-display text-sm font-bold tracking-tight text-zinc-950">
              VoiceFirst
            </span>
          </Link>
          <span className="hidden sm:inline text-zinc-300">/</span>
          <span className="hidden sm:inline text-xs font-medium text-zinc-500 truncate">
            Hospital Patient Feedback
          </span>
        </div>

        <nav className="flex items-center gap-1" aria-label="Main navigation">
          <Link
            href="/"
            className={`rounded-md px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
              !isDashboard
                ? "bg-zinc-100 text-zinc-950"
                : "text-zinc-600 hover:bg-zinc-100/70 hover:text-zinc-950"
            }`}
          >
            Give Feedback
          </Link>
          <Link
            href="/dashboard"
            className={`rounded-md px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
              isDashboard
                ? "bg-zinc-100 text-zinc-950"
                : "text-zinc-600 hover:bg-zinc-100/70 hover:text-zinc-950"
            }`}
          >
            Dashboard
          </Link>
        </nav>
      </div>
    </header>
  );
}
