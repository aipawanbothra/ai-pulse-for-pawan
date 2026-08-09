import type { FeedbackEntry } from "./schema";
import { EMOJI_RATINGS, TOPIC_CHIPS } from "./constants";

export interface AnalyticsData {
  totalResponses: number;
  averageRating: number;
  recommendationPercent: number;
  overallSatisfaction: number;
  ratingDistribution: { name: string; value: number; fill: string }[];
  topicFrequency: { topic: string; count: number }[];
  roleDistribution: { role: string; count: number }[];
  responsesByDate: { date: string; count: number }[];
  suggestions: string[];
}

const CHART_COLORS = [
  "#7c3aed",
  "#06b6d4",
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#f97316",
];

export function computeAnalytics(feedbacks: FeedbackEntry[]): AnalyticsData {
  const total = feedbacks.length;

  if (total === 0) {
    return {
      totalResponses: 0,
      averageRating: 0,
      recommendationPercent: 0,
      overallSatisfaction: 0,
      ratingDistribution: EMOJI_RATINGS.map((r) => ({
        name: r.label,
        value: 0,
        fill: CHART_COLORS[r.value - 1],
      })),
      topicFrequency: TOPIC_CHIPS.map((t) => ({ topic: t, count: 0 })),
      roleDistribution: [],
      responsesByDate: [],
      suggestions: [],
    };
  }

  // Average rating
  const avgRating =
    feedbacks.reduce((sum, fb) => sum + fb.overallRating, 0) / total;

  // Recommendation %
  const recommenders = feedbacks.filter(
    (fb) => fb.wouldRecommend === "definitely" || fb.wouldRecommend === "maybe"
  ).length;
  const recommendPct = Math.round((recommenders / total) * 100);

  // Overall satisfaction (average of overallSatisfaction field)
  const avgSatisfaction =
    feedbacks.reduce((sum, fb) => sum + (fb.overallSatisfaction || 0), 0) /
    total;

  // Rating distribution
  const ratingCounts = new Map<number, number>();
  feedbacks.forEach((fb) => {
    ratingCounts.set(
      fb.overallRating,
      (ratingCounts.get(fb.overallRating) || 0) + 1
    );
  });
  const ratingDistribution = EMOJI_RATINGS.map((r) => ({
    name: r.label,
    value: ratingCounts.get(r.value) || 0,
    fill: CHART_COLORS[r.value - 1],
  }));

  // Topic frequency
  const topicCounts = new Map<string, number>();
  feedbacks.forEach((fb) => {
    fb.favoriteTopics.forEach((topic) => {
      topicCounts.set(topic, (topicCounts.get(topic) || 0) + 1);
    });
  });
  const topicFrequency = TOPIC_CHIPS.map((t) => ({
    topic: t,
    count: topicCounts.get(t) || 0,
  })).sort((a, b) => b.count - a.count);

  // Role distribution
  const roleCounts = new Map<string, number>();
  feedbacks.forEach((fb) => {
    const role = fb.role.charAt(0).toUpperCase() + fb.role.slice(1);
    roleCounts.set(role, (roleCounts.get(role) || 0) + 1);
  });
  const roleDistribution = Array.from(roleCounts.entries())
    .map(([role, count]) => ({ role, count }))
    .sort((a, b) => b.count - a.count);

  // Responses by date
  const dateCounts = new Map<string, number>();
  feedbacks.forEach((fb) => {
    const date = new Date(fb.submittedAt).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
    dateCounts.set(date, (dateCounts.get(date) || 0) + 1);
  });
  const responsesByDate = Array.from(dateCounts.entries())
    .map(([date, count]) => ({ date, count }))
    .sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

  // Suggestions
  const suggestions = feedbacks
    .map((fb) => fb.suggestions)
    .filter((s): s is string => !!s && s.trim().length > 0);

  return {
    totalResponses: total,
    averageRating: Math.round(avgRating * 10) / 10,
    recommendationPercent: recommendPct,
    overallSatisfaction: Math.round(avgSatisfaction * 10) / 10,
    ratingDistribution,
    topicFrequency,
    roleDistribution,
    responsesByDate,
    suggestions,
  };
}
