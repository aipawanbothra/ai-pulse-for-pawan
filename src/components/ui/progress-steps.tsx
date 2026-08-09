"use client";

import { FORM_STEPS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

interface ProgressStepsProps {
  currentStep: number;
}

export function ProgressSteps({ currentStep }: ProgressStepsProps) {
  const progress = ((currentStep - 1) / (FORM_STEPS.length - 1)) * 100;

  return (
    <div className="w-full" aria-label={`Step ${currentStep} of ${FORM_STEPS.length}`}>
      {/* Step label */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium text-[var(--fg)]">
          Step {currentStep} of {FORM_STEPS.length}
        </span>
        <span className="text-sm text-[var(--muted-fg)]">
          {FORM_STEPS[currentStep - 1]?.title}
        </span>
      </div>

      {/* Progress bar */}
      <div className="relative h-2 bg-[var(--muted)] rounded-full overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 gradient-bg rounded-full transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Step dots */}
      <div className="flex justify-between mt-2">
        {FORM_STEPS.map((step) => (
          <div
            key={step.id}
            className={cn(
              "w-3 h-3 rounded-full transition-all duration-300 flex items-center justify-center",
              step.id < currentStep
                ? "gradient-bg"
                : step.id === currentStep
                ? "bg-[var(--primary)] ring-4 ring-[var(--primary)]/20"
                : "bg-[var(--muted)]"
            )}
          >
            {step.id < currentStep && (
              <Check className="w-2 h-2 text-white" strokeWidth={3} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
