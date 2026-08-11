import { isSupabaseConfigured, supabaseInsert, supabaseSelect, supabaseDeleteById, supabaseDeleteByIds } from "./supabase";
import type { FeedbackEntry, FeedbackFormData } from "./schema";

const LOCAL_STORAGE_KEY = "ai-pulse-feedbacks";
const FINGERPRINT_KEY = "ai-pulse-fingerprint";
const AUTH_KEY = "ai-pulse-admin-auth";
const WORKSHOP_KEY = "ai-pulse-workshop";

// ─── Workshop Config ──────────────────────────────────────────────────────────

export interface WorkshopConfig {
  title: string;
  date: string;   // e.g. "9 August 2026"
  venue: string;
}

const DEFAULT_WORKSHOP: WorkshopConfig = {
  title: "AI Pulse Workshop",
  date: "",
  venue: "",
};

export function getWorkshopConfig(): WorkshopConfig {
  if (typeof window === "undefined") return DEFAULT_WORKSHOP;
  try {
    const raw = localStorage.getItem(WORKSHOP_KEY);
    return raw ? { ...DEFAULT_WORKSHOP, ...JSON.parse(raw) } : DEFAULT_WORKSHOP;
  } catch {
    return DEFAULT_WORKSHOP;
  }
}

export function setWorkshopConfig(config: Partial<WorkshopConfig>): void {
  const current = getWorkshopConfig();
  localStorage.setItem(WORKSHOP_KEY, JSON.stringify({ ...current, ...config }));
}

/** Convenience — just the title string */
export function getWorkshopTitle(): string {
  return getWorkshopConfig().title || DEFAULT_WORKSHOP.title;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function generateId(): string {
  return `fb_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function getFingerprint(): string {
  if (typeof window === "undefined") return "";
  let fp = localStorage.getItem(FINGERPRINT_KEY);
  if (!fp) {
    fp = `fp_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
    localStorage.setItem(FINGERPRINT_KEY, fp);
  }
  return fp;
}

// ─── localStorage layer ──────────────────────────────────────────────────────

function getLocalFeedbacks(): FeedbackEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const data = localStorage.getItem(LOCAL_STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function saveLocalFeedback(entry: FeedbackEntry): void {
  const all = getLocalFeedbacks();
  all.push(entry);
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(all));
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Add a new feedback entry.
 * - Always saves to localStorage immediately (instant, no network dependency).
 * - Also sends to Supabase asynchronously if configured.
 * - This ensures admin can always see data regardless of Supabase status.
 */
export async function addFeedback(data: FeedbackFormData): Promise<{
  success: boolean;
  message: string;
}> {
  const fingerprint = getFingerprint();
  const id = generateId();
  const submittedAt = new Date().toISOString();

  const localEntry: FeedbackEntry = {
    ...data,
    id,
    submittedAt,
    fingerprint,
  };

  // Duplicate prevention — same fingerprint within 24 hours
  const existing = getLocalFeedbacks();
  const recent = existing.find((e) => {
    if (e.fingerprint !== fingerprint) return false;
    return Date.now() - new Date(e.submittedAt).getTime() < 24 * 60 * 60 * 1000;
  });

  if (recent) {
    return {
      success: false,
      message: "You've already submitted feedback recently. Thank you!",
    };
  }

  // ── 1. Always save to localStorage first (instant, reliable) ─────────────
  saveLocalFeedback(localEntry);

  // ── 2. Also send to Supabase if configured ────────────────────────────────
  if (isSupabaseConfigured()) {
    const supabaseRow = {
      id,
      fingerprint,
      submitted_at: submittedAt,
      name: data.name,
      email: data.email,
      role: data.role,
      overall_rating: data.overallRating,
      content_quality: data.contentQuality,
      speaker_delivery: data.speakerDelivery,
      hands_on_demo: data.handsOnDemo,
      topic_relevance: data.topicRelevance,
      overall_satisfaction: data.overallSatisfaction,
      was_useful: data.wasUseful,
      would_recommend: data.wouldRecommend,
      duration_feedback: data.durationFeedback,
      favorite_topics: data.favoriteTopics,
      suggestions: data.suggestions,
    };
    const { error } = await supabaseInsert("feedbacks", supabaseRow);
    if (error) {
      console.warn("Supabase insert failed (data saved locally):", error);
    }
  }

  return { success: true, message: "Feedback submitted successfully!" };
}

/**
 * Fetch all feedbacks.
 * - Tries Supabase first if configured.
 * - Falls back to localStorage (which always has data since addFeedback saves there too).
 * - Merges both sources to avoid gaps.
 */
export async function getFeedbacksAsync(): Promise<FeedbackEntry[]> {
  const localData = getLocalFeedbacks();

  if (isSupabaseConfigured()) {
    const { data, error } = await supabaseSelect<Record<string, unknown>>("feedbacks", {
      order: "submitted_at.desc",
    });

    if (error) {
      console.warn("Supabase fetch failed, using local data:", error);
      return localData;
    }

    if (data && data.length > 0) {
      const supabaseEntries: FeedbackEntry[] = data.map((row) => ({
        id: row.id as string,
        name: (row.name as string) ?? "",
        email: (row.email as string) ?? "",
        role: (row.role as string) ?? "",
        overallRating: (row.overall_rating as number) ?? 0,
        contentQuality: (row.content_quality as number) ?? 0,
        speakerDelivery: (row.speaker_delivery as number) ?? 0,
        handsOnDemo: (row.hands_on_demo as number) ?? 0,
        topicRelevance: (row.topic_relevance as number) ?? 0,
        overallSatisfaction: (row.overall_satisfaction as number) ?? 0,
        wasUseful: (row.was_useful as string) ?? "",
        wouldRecommend: (row.would_recommend as string) ?? "",
        durationFeedback: (row.duration_feedback as string) ?? "",
        favoriteTopics: (row.favorite_topics as string[]) ?? [],
        suggestions: (row.suggestions as string) ?? "",
        submittedAt: (row.submitted_at as string) ?? new Date().toISOString(),
        fingerprint: (row.fingerprint as string) ?? "",
      }));

      // Merge: include local-only entries not yet in Supabase
      const supabaseIds = new Set(supabaseEntries.map((e) => e.id));
      const localOnly = localData.filter((e) => !supabaseIds.has(e.id));
      return [...supabaseEntries, ...localOnly];
    }
  }

  return localData;
}

/** Synchronous localStorage-only version */
export function getFeedbacks(): FeedbackEntry[] {
  return getLocalFeedbacks();
}

/** Delete a single feedback by ID from localStorage and Supabase */
export async function deleteFeedback(id: string): Promise<void> {
  const all = getLocalFeedbacks();
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(all.filter((e) => e.id !== id)));
  const { error } = await supabaseDeleteById("feedbacks", id);
  if (error) console.warn("Supabase delete error:", error);
}

/** Bulk delete multiple feedbacks by IDs from localStorage and Supabase */
export async function deleteFeedbacks(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const all = getLocalFeedbacks();
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(all.filter((e) => !ids.includes(e.id))));
  const { error } = await supabaseDeleteByIds("feedbacks", ids);
  if (error) console.warn("Supabase bulk delete error:", error);
}


// ─── Admin Auth ───────────────────────────────────────────────────────────────

export function isAdminAuthenticated(): boolean {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem(AUTH_KEY) === "true";
}

export function setAdminAuth(authenticated: boolean): void {
  if (authenticated) {
    sessionStorage.setItem(AUTH_KEY, "true");
  } else {
    sessionStorage.removeItem(AUTH_KEY);
  }
}

// ─── Export utilities ─────────────────────────────────────────────────────────

export function exportToCSV(feedbacks: FeedbackEntry[]): void {
  if (feedbacks.length === 0) return;

  const headers = [
    "ID", "Name", "Email", "Role",
    "Overall Rating", "Content Quality", "Speaker Delivery",
    "Hands-on Demo", "Topic Relevance", "Overall Satisfaction",
    "Was Useful", "Would Recommend", "Duration Feedback",
    "Favorite Topics", "Suggestions", "Submitted At",
  ];

  const rows = feedbacks.map((fb) => [
    fb.id, fb.name || "Anonymous", fb.email || "N/A", fb.role,
    fb.overallRating, fb.contentQuality, fb.speakerDelivery,
    fb.handsOnDemo, fb.topicRelevance, fb.overallSatisfaction,
    fb.wasUseful, fb.wouldRecommend, fb.durationFeedback,
    fb.favoriteTopics.join("; "), fb.suggestions || "", fb.submittedAt,
  ]);

  const csv = [
    headers.join(","),
    ...rows.map((r) =>
      r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")
    ),
  ].join("\n");

  downloadFile(csv, "feedback-export.csv", "text/csv");
}

export function exportToExcel(feedbacks: FeedbackEntry[]): void {
  import("xlsx").then((XLSX) => {
    const wsData = feedbacks.map((fb) => ({
      ID: fb.id,
      Name: fb.name || "Anonymous",
      Email: fb.email || "N/A",
      Role: fb.role,
      "Overall Rating": fb.overallRating,
      "Content Quality": fb.contentQuality,
      "Speaker Delivery": fb.speakerDelivery,
      "Hands-on Demo": fb.handsOnDemo,
      "Topic Relevance": fb.topicRelevance,
      "Overall Satisfaction": fb.overallSatisfaction,
      "Was Useful": fb.wasUseful,
      "Would Recommend": fb.wouldRecommend,
      "Duration Feedback": fb.durationFeedback,
      "Favorite Topics": fb.favoriteTopics.join("; "),
      Suggestions: fb.suggestions || "",
      "Submitted At": fb.submittedAt,
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(wsData);
    XLSX.utils.book_append_sheet(wb, ws, "Feedback");
    XLSX.writeFile(wb, "feedback-export.xlsx");
  });
}

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
