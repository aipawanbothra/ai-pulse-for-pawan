"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { Home } from "lucide-react";
import confetti from "canvas-confetti";
import { cn } from "@/lib/utils";

export default function ThankYouPage() {
  useEffect(() => {
    const duration = 3000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ["#7c3aed", "#3b82f6", "#06b6d4"],
      });
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ["#7c3aed", "#3b82f6", "#06b6d4"],
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };
    frame();
  }, []);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { type: "spring" as const, stiffness: 300, damping: 24 },
    },
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-slate-950 text-slate-50">
      {/* Background Orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-cyan-600/10 rounded-full blur-3xl pointer-events-none" />

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="relative z-10 max-w-2xl w-full mx-auto px-6 text-center space-y-8 p-12 rounded-3xl glass-panel"
      >
        <motion.div
          variants={itemVariants}
          initial={{ scale: 0, rotate: 0 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring" as const, stiffness: 200, damping: 15, delay: 0.2 }}
          className="text-8xl flex justify-center mb-6"
        >
          🎉
        </motion.div>

        <motion.div variants={itemVariants} className="space-y-4">
          <h1 className="text-5xl font-extrabold tracking-tight sm:text-6xl gradient-text pb-2">
            Thank you!
          </h1>
          <div className="space-y-2">
            <p className="text-xl text-slate-300 font-medium">
              Your feedback has been recorded successfully.
            </p>
            <p className="text-lg text-slate-400">
              See you in the next AI workshop.
            </p>
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="pt-8">
          <Link
            href="/"
            className={cn(
              "btn-primary inline-flex items-center gap-2 px-8 py-4 text-lg font-semibold rounded-full",
              "transition-transform hover:scale-105 active:scale-95 shadow-lg shadow-purple-500/25"
            )}
          >
            <Home className="w-5 h-5" />
            Back to Home
          </Link>
        </motion.div>
      </motion.div>
    </div>
  );
}
