import { Activity } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-[var(--card-border)] py-6 mt-auto">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-[var(--muted-fg)]">
          <Activity className="w-4 h-4 text-[var(--primary)]" />
          <span>AI Pulse for Pawan</span>
        </div>
        <p className="text-xs text-[var(--muted-fg)]">
          &copy; {new Date().getFullYear()} All rights reserved.
        </p>
      </div>
    </footer>
  );
}
