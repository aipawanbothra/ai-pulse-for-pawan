export const APP_NAME = "AI Pulse for Pawan";
export const APP_TAGLINE = "Your Voice Shapes the Next Workshop.";
export const APP_DESCRIPTION =
  "Workshop feedback platform for AI sessions by Pawan. Share your experience and help shape future workshops.";

export const WELCOME_MESSAGE = {
  line1: "Thank you for attending the AI Workshop.",
  line2: "Your feedback helps us improve future sessions.",
  line3: 'This survey takes less than **2 minutes**.',
};

export const ROLE_OPTIONS = [
  { value: "student", label: "Student" },
  { value: "professional", label: "Professional" },
  { value: "faculty", label: "Faculty" },
  { value: "manager", label: "Manager" },
  { value: "developer", label: "Developer" },
  { value: "architect", label: "Architect" },
  { value: "other", label: "Other" },
] as const;

export const EMOJI_RATINGS = [
  { value: 5, emoji: "😀", label: "Excellent" },
  { value: 4, emoji: "🙂", label: "Good" },
  { value: 3, emoji: "😐", label: "Average" },
  { value: 2, emoji: "😕", label: "Poor" },
  { value: 1, emoji: "😞", label: "Very Poor" },
] as const;

export const QUICK_RATING_CATEGORIES = [
  { key: "contentQuality", label: "Content Quality" },
  { key: "speakerDelivery", label: "Speaker Delivery" },
  { key: "handsOnDemo", label: "Hands-on Demonstration" },
  { key: "topicRelevance", label: "Relevance of Topics" },
  { key: "overallSatisfaction", label: "Overall Satisfaction" },
] as const;

export const USEFULNESS_OPTIONS = [
  { value: "yes", label: "Yes" },
  { value: "somewhat", label: "Somewhat" },
  { value: "no", label: "No" },
] as const;

export const RECOMMEND_OPTIONS = [
  { value: "definitely", label: "Definitely" },
  { value: "maybe", label: "Maybe" },
  { value: "no", label: "No" },
] as const;

export const DURATION_OPTIONS = [
  { value: "too-short", label: "Too Short" },
  { value: "perfect", label: "Perfect" },
  { value: "too-long", label: "Too Long" },
] as const;

export const TOPIC_CHIPS = [
  "Generative AI",
  "ChatGPT",
  "AI Agents",
  "Prompt Engineering",
  "Copilot",
  "MCP",
  "RAG",
  "LLM",
  "AI Tools",
  "Automation",
] as const;

export const SUGGESTION_MAX_LENGTH = 300;

export const ADMIN_CREDENTIALS = {
  username: "admin",
  password: "Success$$",
};

export const FORM_STEPS = [
  { id: 1, title: "Basic Details" },
  { id: 2, title: "Overall Experience" },
  { id: 3, title: "Quick Ratings" },
  { id: 4, title: "Quick Questions" },
  { id: 5, title: "Favorite Topics" },
  { id: 6, title: "Suggestions" },
] as const;
