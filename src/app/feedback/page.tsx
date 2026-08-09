"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, AnimatePresence } from "framer-motion";
import { AlertCircle, Send } from "lucide-react";

import {
  ROLE_OPTIONS,
  QUICK_RATING_CATEGORIES,
  USEFULNESS_OPTIONS,
  RECOMMEND_OPTIONS,
  DURATION_OPTIONS,
  TOPIC_CHIPS,
  SUGGESTION_MAX_LENGTH,
  FORM_STEPS,
} from "@/lib/constants";
import { feedbackSchema, type FeedbackFormData } from "@/lib/schema";
import { addFeedback } from "@/lib/feedback-store";
import { getWorkshopConfig } from "@/lib/feedback-store";
import { sendCertificateEmail } from "@/lib/email";
import { cn } from "@/lib/utils";

import { StarRating } from "@/components/ui/star-rating";
import { EmojiRating } from "@/components/ui/emoji-rating";
import { TopicChips } from "@/components/ui/topic-chips";
import { ProgressSteps } from "@/components/ui/progress-steps";

const sectionVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: "easeOut" as const },
  },
};

export default function FeedbackFormPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const sectionRefs = useRef<(HTMLElement | null)[]>([]);
  const [workshopTitle, setWorkshopTitle] = useState("AI Pulse Workshop");
  const [workshopVenue, setWorkshopVenue] = useState("");

  useEffect(() => {
    const cfg = getWorkshopConfig();
    setWorkshopTitle(cfg.title || "AI Pulse Workshop");
    setWorkshopVenue(cfg.venue || "");
  }, []);

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FeedbackFormData>({
    resolver: zodResolver(feedbackSchema),
    defaultValues: {
      name: "",
      email: "",
      role: "",
      overallRating: 0,
      contentQuality: 0,
      speakerDelivery: 0,
      handsOnDemo: 0,
      topicRelevance: 0,
      overallSatisfaction: 0,
      wasUseful: "",
      wouldRecommend: "",
      durationFeedback: "",
      favoriteTopics: [],
      suggestions: "",
    },
  });

  const suggestionsText = watch("suggestions") || "";

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntries = entries.filter((entry) => entry.isIntersecting);
        if (visibleEntries.length > 0) {
          const sorted = visibleEntries.sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top
          );
          const target = sorted[0].target;
          const index = sectionRefs.current.findIndex(
            (ref) => ref === target
          );
          if (index !== -1) {
            setCurrentStep(Math.min(index + 1, FORM_STEPS.length));
          }
        }
      },
      {
        root: null,
        rootMargin: "-20% 0px -40% 0px",
        threshold: 0.2,
      }
    );

    const validRefs = sectionRefs.current.filter(Boolean) as HTMLElement[];
    validRefs.forEach((ref) => observer.observe(ref));

    return () => {
      validRefs.forEach((ref) => observer.unobserve(ref));
    };
  }, []);

  const onSubmit = async (data: FeedbackFormData) => {
    setSubmitError(null);
    const result = await addFeedback(data);
    if (result.success) {
      // Fire certificate email if participant provided email (non-blocking)
      if (data.email) {
        sendCertificateEmail({
          name: data.name || "Participant",
          email: data.email,
          role: data.role,
          date: new Date().toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric",
          }),
          workshopTitle,
        }).catch(() => {}); // Never block form redirect on email failure
      }
      router.push("/thank-you");
    } else {
      setSubmitError(result.message);
    }
  };

  const renderRadioGroup = (
    options: readonly { value: string; label: string }[],
    currentValue: string,
    onChange: (val: string) => void,
    groupName: string
  ) => {
    return (
      <div className="flex flex-wrap gap-3 mt-3" role="radiogroup" aria-label={groupName}>
        {options.map((option) => (
          <motion.button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={currentValue === option.value}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onChange(option.value)}
            className={cn(
              "px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]",
              currentValue === option.value
                ? "gradient-bg text-white shadow-lg shadow-purple-500/20"
                : "bg-[var(--muted)] text-[var(--muted-fg)] hover:text-[var(--fg)] hover:bg-[var(--muted)]/80"
            )}
          >
            {option.label}
          </motion.button>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen pb-24 pt-8 px-4 md:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-medium mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
            Feedback Form
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3">
            <span className="gradient-text">{workshopTitle}</span>
          </h1>
          {workshopVenue && (
            <p className="text-[var(--muted-fg)] text-sm mb-2">📍 {workshopVenue}</p>
          )}
          <p className="text-[var(--muted-fg)] text-lg">
            Help us improve future workshops by sharing your experience.
          </p>
        </div>

        <div className="sticky top-[60px] z-40 mb-10 py-3 glass rounded-xl px-4">
          <ProgressSteps currentStep={currentStep} />
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
          {/* Section 1: Basic Details */}
          <motion.section
            ref={(el) => {
              sectionRefs.current[0] = el;
            }}
            variants={sectionVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            className="card p-6 md:p-8"
          >
            <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full gradient-bg text-white text-sm font-bold">
                1
              </span>
              Basic Details
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label htmlFor="name" className="label">
                  Name <span className="text-[var(--muted-fg)] text-xs">(Optional)</span>
                </label>
                <input
                  id="name"
                  type="text"
                  placeholder="Your full name"
                  className="input"
                  {...register("name")}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="email" className="label">
                  Email <span className="text-[var(--muted-fg)] text-xs">(Optional)</span>
                </label>
                <input
                  id="email"
                  type="email"
                  placeholder="your.email@example.com"
                  className="input"
                  {...register("email")}
                />
                {errors.email && (
                  <p className="text-sm text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" /> {errors.email.message}
                  </p>
                )}
              </div>
              <div className="space-y-2 md:col-span-2">
                <label htmlFor="role" className="label">
                  Role <span className="text-red-400">*</span>
                </label>
                <select id="role" className="select" {...register("role")}>
                  <option value="">Select your role</option>
                  {ROLE_OPTIONS.map((role) => (
                    <option key={role.value} value={role.value}>
                      {role.label}
                    </option>
                  ))}
                </select>
                {errors.role && (
                  <p className="text-sm text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" /> {errors.role.message}
                  </p>
                )}
              </div>
            </div>
          </motion.section>

          {/* Section 2: Overall Experience */}
          <motion.section
            ref={(el) => {
              sectionRefs.current[1] = el;
            }}
            variants={sectionVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            className="card p-6 md:p-8"
          >
            <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full gradient-bg text-white text-sm font-bold">
                2
              </span>
              Overall Experience
            </h2>
            <div className="flex flex-col items-center py-4">
              <Controller
                name="overallRating"
                control={control}
                render={({ field }) => (
                  <EmojiRating value={field.value} onChange={field.onChange} />
                )}
              />
              {errors.overallRating && (
                <p className="text-sm text-red-500 mt-4 flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" />{" "}
                  {errors.overallRating.message}
                </p>
              )}
            </div>
          </motion.section>

          {/* Section 3: Quick Ratings */}
          <motion.section
            ref={(el) => {
              sectionRefs.current[2] = el;
            }}
            variants={sectionVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            className="card p-6 md:p-8"
          >
            <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full gradient-bg text-white text-sm font-bold">
                3
              </span>
              Quick Ratings
            </h2>
            <div className="space-y-5">
              {QUICK_RATING_CATEGORIES.map((category) => (
                <div
                  key={category.key}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2 border-b border-[var(--card-border)] last:border-0"
                >
                  <span className="text-sm font-medium text-[var(--fg)]">
                    {category.label}
                  </span>
                  <Controller
                    name={category.key as keyof FeedbackFormData}
                    control={control}
                    render={({ field }) => (
                      <StarRating
                        value={field.value as number}
                        onChange={field.onChange}
                        size="md"
                      />
                    )}
                  />
                </div>
              ))}
            </div>
          </motion.section>

          {/* Section 4: One-click Questions */}
          <motion.section
            ref={(el) => {
              sectionRefs.current[3] = el;
            }}
            variants={sectionVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            className="card p-6 md:p-8"
          >
            <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full gradient-bg text-white text-sm font-bold">
                4
              </span>
              Quick Questions
            </h2>
            <div className="space-y-8">
              <div>
                <label className="label text-base font-medium text-[var(--fg)]">
                  Was the workshop useful?
                </label>
                <Controller
                  name="wasUseful"
                  control={control}
                  render={({ field }) =>
                    renderRadioGroup(
                      USEFULNESS_OPTIONS,
                      field.value,
                      field.onChange,
                      "usefulness"
                    )
                  }
                />
                {errors.wasUseful && (
                  <p className="text-sm text-red-500 mt-2 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />{" "}
                    {errors.wasUseful.message}
                  </p>
                )}
              </div>

              <div>
                <label className="label text-base font-medium text-[var(--fg)]">
                  Would you recommend this workshop?
                </label>
                <Controller
                  name="wouldRecommend"
                  control={control}
                  render={({ field }) =>
                    renderRadioGroup(
                      RECOMMEND_OPTIONS,
                      field.value,
                      field.onChange,
                      "recommend"
                    )
                  }
                />
                {errors.wouldRecommend && (
                  <p className="text-sm text-red-500 mt-2 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />{" "}
                    {errors.wouldRecommend.message}
                  </p>
                )}
              </div>

              <div>
                <label className="label text-base font-medium text-[var(--fg)]">
                  Was the workshop duration appropriate?
                </label>
                <Controller
                  name="durationFeedback"
                  control={control}
                  render={({ field }) =>
                    renderRadioGroup(
                      DURATION_OPTIONS,
                      field.value,
                      field.onChange,
                      "duration"
                    )
                  }
                />
                {errors.durationFeedback && (
                  <p className="text-sm text-red-500 mt-2 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />{" "}
                    {errors.durationFeedback.message}
                  </p>
                )}
              </div>
            </div>
          </motion.section>

          {/* Section 5: Favorite Topics */}
          <motion.section
            ref={(el) => {
              sectionRefs.current[4] = el;
            }}
            variants={sectionVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            className="card p-6 md:p-8"
          >
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full gradient-bg text-white text-sm font-bold">
                5
              </span>
              Favorite Topics
            </h2>
            <p className="text-sm text-[var(--muted-fg)] mb-5">
              Select the topics you found most valuable (multiple allowed):
            </p>
            <Controller
              name="favoriteTopics"
              control={control}
              render={({ field }) => (
                <TopicChips
                  topics={TOPIC_CHIPS}
                  selected={field.value || []}
                  onChange={field.onChange}
                />
              )}
            />
          </motion.section>

          {/* Section 6: Suggestions */}
          <motion.section
            ref={(el) => {
              sectionRefs.current[5] = el;
            }}
            variants={sectionVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            className="card p-6 md:p-8"
          >
            <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full gradient-bg text-white text-sm font-bold">
                6
              </span>
              Suggestions
            </h2>
            <div className="space-y-2">
              <label htmlFor="suggestions" className="label">
                What would you like to see in the next workshop?
              </label>
              <textarea
                id="suggestions"
                className="textarea min-h-[120px]"
                placeholder="What would you like to see in the next workshop?"
                maxLength={SUGGESTION_MAX_LENGTH}
                {...register("suggestions")}
              />
              <div className="flex justify-between items-center text-sm">
                {errors.suggestions ? (
                  <p className="text-red-500 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />{" "}
                    {errors.suggestions.message}
                  </p>
                ) : (
                  <span />
                )}
                <span
                  className={cn(
                    "text-[var(--muted-fg)]",
                    suggestionsText.length >= SUGGESTION_MAX_LENGTH - 20 &&
                      "text-amber-500",
                    suggestionsText.length >= SUGGESTION_MAX_LENGTH &&
                      "text-red-500 font-medium"
                  )}
                >
                  {suggestionsText.length}/{SUGGESTION_MAX_LENGTH}
                </span>
              </div>
            </div>
          </motion.section>

          {/* Error message */}
          <AnimatePresence>
            {submitError && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-red-500/10 text-red-400 border border-red-500/20 p-4 rounded-xl flex items-center gap-3"
              >
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <p>{submitError}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Submit button */}
          <div className="flex justify-center pt-4 pb-8">
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary w-full sm:w-auto min-w-[240px] text-lg py-4"
            >
              {isSubmitting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <span>Submit Feedback</span>
                  <Send className="w-5 h-5" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
