import { z } from "zod";
import { SUGGESTION_MAX_LENGTH } from "./constants";

export const feedbackSchema = z.object({
  // Section 1 - Basic Details
  name: z.string(),
  email: z
    .string()
    .refine((val) => val === "" || z.string().email().safeParse(val).success, {
      message: "Please enter a valid email address",
    }),
  role: z.string().min(1, "Please select your role"),

  // Section 2 - Overall Experience
  overallRating: z
    .number()
    .min(1, "Please provide an overall rating")
    .max(5),

  // Section 3 - Quick Ratings
  contentQuality: z.number().min(0).max(5),
  speakerDelivery: z.number().min(0).max(5),
  handsOnDemo: z.number().min(0).max(5),
  topicRelevance: z.number().min(0).max(5),
  overallSatisfaction: z.number().min(0).max(5),

  // Section 4 - One-click Questions
  wasUseful: z.string().min(1, "Please select an option"),
  wouldRecommend: z.string().min(1, "Please select an option"),
  durationFeedback: z.string().min(1, "Please select an option"),

  // Section 5 - Favorite Topics
  favoriteTopics: z.array(z.string()),

  // Section 6 - Suggestions
  suggestions: z
    .string()
    .max(SUGGESTION_MAX_LENGTH, `Maximum ${SUGGESTION_MAX_LENGTH} characters`),
});

export type FeedbackFormData = z.infer<typeof feedbackSchema>;

export interface FeedbackEntry extends FeedbackFormData {
  id: string;
  submittedAt: string;
  fingerprint: string;
}
