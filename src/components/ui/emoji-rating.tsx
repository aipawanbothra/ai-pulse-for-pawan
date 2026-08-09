"use client";

import { motion } from "framer-motion";
import { EMOJI_RATINGS } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface EmojiRatingProps {
  value: number;
  onChange: (value: number) => void;
}

export function EmojiRating({ value, onChange }: EmojiRatingProps) {
  return (
    <div
      className="flex flex-wrap justify-center gap-3 sm:gap-4"
      role="radiogroup"
      aria-label="Overall rating"
    >
      {EMOJI_RATINGS.map((rating) => {
        const isSelected = value === rating.value;
        return (
          <motion.button
            key={rating.value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={rating.label}
            whileHover={{ scale: 1.1, y: -4 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onChange(rating.value)}
            className={cn(
              "flex flex-col items-center gap-2 p-3 sm:p-4 rounded-xl cursor-pointer transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] min-w-[70px] sm:min-w-[80px]",
              isSelected
                ? "bg-[var(--primary)]/15 border-2 border-[var(--primary)] shadow-lg shadow-purple-500/10"
                : "bg-[var(--muted)]/50 border-2 border-transparent hover:border-[var(--primary)]/30"
            )}
          >
            <span className="text-3xl sm:text-4xl" role="img" aria-hidden="true">
              {rating.emoji}
            </span>
            <span
              className={cn(
                "text-xs font-medium transition-colors",
                isSelected ? "text-[var(--primary)]" : "text-[var(--muted-fg)]"
              )}
            >
              {rating.label}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
