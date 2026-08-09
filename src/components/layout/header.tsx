"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sun, Moon, Activity } from "lucide-react";
import { useTheme } from "@/components/ui/theme-provider";
import { cn } from "@/lib/utils";

export function Header() {
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  return (
    <header className="glass sticky top-0 z-50 border-b border-[var(--glass-border)] rounded-none">
      <div className="mx-auto max-w-6xl flex items-center justify-between px-4 sm:px-6 py-3">
        <Link href="/" className="flex items-center gap-2.5 group" aria-label="AI Pulse for Pawan - Home">
          {/* Logo */}
          <div className="relative flex items-center justify-center w-9 h-9 rounded-xl gradient-bg shadow-lg shadow-purple-500/20 group-hover:shadow-purple-500/40 transition-shadow">
            <Activity className="w-5 h-5 text-white" strokeWidth={2.5} />
          </div>
          <div className="flex flex-col">
            <span className="text-sm sm:text-base font-bold gradient-text leading-tight">
              AI Pulse
            </span>
            <span className="text-[10px] sm:text-xs text-[var(--muted-fg)] leading-tight">
              for Pawan
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          {isAdmin ? (
            <Link
              href="/"
              className="text-sm text-[var(--muted-fg)] hover:text-[var(--fg)] transition-colors"
            >
              Home
            </Link>
          ) : (
            <Link
              href="/master-login"
              className="text-sm text-[var(--muted-fg)] hover:text-[var(--fg)] transition-colors hidden sm:block"
            >
              Admin
            </Link>
          )}

          <button
            onClick={toggleTheme}
            className={cn(
              "relative w-9 h-9 rounded-xl flex items-center justify-center",
              "bg-[var(--muted)] hover:bg-[var(--primary)] hover:text-white",
              "transition-all duration-300"
            )}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
