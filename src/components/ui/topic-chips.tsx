"use client";

import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface TopicChipsProps {
  topics: readonly string[];
  selected: string[];
  onChange: (selected: string[]) => void;
}

export function TopicChips({ topics, selected, onChange }: TopicChipsProps) {
  const toggle = (topic: string) => {
    if (selected.includes(topic)) {
      onChange(selected.filter((t) => t !== topic));
    } else {
      onChange([...selected, topic]);
    }
  };

  return (
    <div className="flex flex-wrap gap-2.5" role="group" aria-label="Favorite topics">
      {topics.map((topic) => {
        const isSelected = selected.includes(topic);
        return (
          <motion.button
            key={topic}
            type="button"
            role="checkbox"
            aria-checked={isSelected}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => toggle(topic)}
            className={cn(
              "inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium cursor-pointer transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]",
              isSelected
                ? "gradient-bg text-white shadow-lg shadow-purple-500/20"
                : "bg-[var(--muted)] text-[var(--muted-fg)] hover:text-[var(--fg)] hover:border-[var(--primary)]/50 border border-transparent"
            )}
          >
            {isSelected && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
              >
                <Check className="w-3.5 h-3.5" />
              </motion.span>
            )}
            {topic}
          </motion.button>
        );
      })}
    </div>
  );
}
