"use client";

import { APP_NAME, APP_TAGLINE, WELCOME_MESSAGE } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { ArrowRight, Activity } from "lucide-react";
import Link from "next/link";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.2,
      delayChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 100, damping: 15 },
  },
};

export default function Home() {
  return (
    <main className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden bg-background">
      {/* Animated gradient background container */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div 
          className="gradient-orb absolute -top-40 -left-40 w-[40rem] h-[40rem] bg-purple-500/20 blur-[100px] rounded-full mix-blend-screen opacity-60 animate-pulse" 
        />
        <div 
          className="gradient-orb absolute -bottom-40 -right-40 w-[40rem] h-[40rem] bg-cyan-500/20 blur-[100px] rounded-full mix-blend-screen opacity-60 animate-pulse" 
          style={{ animationDelay: '2s' }} 
        />
      </div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="relative z-10 w-full max-w-4xl px-6 flex flex-col items-center text-center space-y-12 md:space-y-16 py-12"
      >
        <motion.div variants={itemVariants} className="flex flex-col items-center space-y-6 relative">
          {/* Animated SVG Pulse */}
          <div className="relative flex justify-center items-center mb-4">
            <svg
              className="absolute -top-10 md:-top-16 text-cyan-400 opacity-70"
              width="240"
              height="80"
              viewBox="0 0 240 80"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="pulse-gradient" x1="0" y1="0" x2="240" y2="0" gradientUnits="userSpaceOnUse">
                  <stop stopColor="transparent" />
                  <stop offset="0.5" stopColor="currentColor" />
                  <stop offset="1" stopColor="transparent" />
                </linearGradient>
              </defs>
              <motion.path
                d="M0 40 L80 40 L95 15 L120 65 L145 40 L240 40"
                stroke="url(#pulse-gradient)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ 
                  duration: 2.5, 
                  repeat: Infinity, 
                  repeatType: "loop", 
                  ease: "easeInOut" 
                }}
              />
            </svg>
            
            <div className="bg-background/80 p-4 rounded-full backdrop-blur-sm border border-border/50 shadow-lg relative z-10 mt-6 md:mt-10">
              <Activity className="w-10 h-10 md:w-12 md:h-12 text-primary" />
            </div>
          </div>

          <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight">
            <span className="gradient-text text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-primary to-cyan-400">
              {APP_NAME}
            </span>
          </h1>
          
          <p className="text-xl md:text-2xl text-muted-foreground font-medium max-w-2xl text-balance">
            {APP_TAGLINE}
          </p>
        </motion.div>

        <motion.div variants={itemVariants} className="w-full max-w-xl mx-auto">
          <div className="glass relative overflow-hidden rounded-3xl p-8 md:p-12 shadow-2xl border border-border/40 backdrop-blur-xl bg-background/40">
            {/* Decorative inner glow */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-purple-500/20 to-transparent rounded-bl-full pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-cyan-500/20 to-transparent rounded-tr-full pointer-events-none" />
            
            <div className="flex flex-col items-center space-y-8 text-center relative z-10">
              <div className="space-y-3 text-lg md:text-xl">
                <p className="text-foreground/90 font-medium">
                  {WELCOME_MESSAGE.line1}
                </p>
                <p className="text-muted-foreground">
                  {WELCOME_MESSAGE.line2}
                </p>
                <p className="text-muted-foreground">
                  {WELCOME_MESSAGE.line3.split('**2 minutes**')[0]}
                  <strong className="text-foreground font-bold">2 minutes</strong>
                  {WELCOME_MESSAGE.line3.split('**2 minutes**')[1]}
                </p>
              </div>

              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="pt-4 w-full sm:w-auto"
              >
                <Link
                  href="/feedback"
                  className={cn(
                    "btn-primary w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 text-lg font-semibold rounded-full",
                    "bg-gradient-to-r from-purple-600 to-cyan-600 text-white shadow-lg shadow-purple-500/25 hover:shadow-cyan-500/40 transition-all duration-300"
                  )}
                >
                  Give Feedback
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Link>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </main>
  );
}
