import { getSupabaseClient, isSupabaseConfigured } from "./supabase";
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
    const supabase = getSupabaseClient();
    if (supabase) {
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

      const { error } = await supabase.from("feedbacks").insert(supabaseRow);
      if (error) {
        // Log but don't fail — data is already saved in localStorage
        console.warn("Supabase insert failed (data saved locally):", error.message);
      }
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
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("feedbacks")
        .select("*")
        .order("submitted_at", { ascending: false });

      if (error) {
        console.warn("Supabase fetch failed, using local data:", error.message);
        // Fall back to localStorage
        return localData;
      }

      if (data && data.length > 0) {
        // Map snake_case DB columns back to camelCase
        const supabaseEntries: FeedbackEntry[] = data.map((row) => ({
          id: row.id,
          name: row.name ?? "",
          email: row.email ?? "",
          role: row.role ?? "",
          overallRating: row.overall_rating ?? 0,
          contentQuality: row.content_quality ?? 0,
          speakerDelivery: row.speaker_delivery ?? 0,
          handsOnDemo: row.hands_on_demo ?? 0,
          topicRelevance: row.topic_relevance ?? 0,
          overallSatisfaction: row.overall_satisfaction ?? 0,
          wasUseful: row.was_useful ?? "",
          wouldRecommend: row.would_recommend ?? "",
          durationFeedback: row.duration_feedback ?? "",
          favoriteTopics: row.favorite_topics ?? [],
          suggestions: row.suggestions ?? "",
          submittedAt: row.submitted_at ?? new Date().toISOString(),
          fingerprint: row.fingerprint ?? "",
        }));

        // Merge: include local entries not yet in Supabase (e.g. during network issues)
        const supabaseIds = new Set(supabaseEntries.map((e) => e.id));
        const localOnly = localData.filter((e) => !supabaseIds.has(e.id));
        return [...supabaseEntries, ...localOnly];
      }
    }
  }

  // No Supabase or empty result — return localStorage data
  return localData;
}

/** Synchronous localStorage-only version */
export function getFeedbacks(): FeedbackEntry[] {
  return getLocalFeedbacks();
}

/** Delete a single feedback by ID from localStorage and Supabase */
export async function deleteFeedback(id: string): Promise<void> {
  // Remove from localStorage
  const all = getLocalFeedbacks();
  const updated = all.filter((e) => e.id !== id);
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));

  // Remove from Supabase
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from("feedbacks").delete().eq("id", id);
      if (error) console.warn("Supabase delete error:", error.message);
    }
  }
}

/** Bulk delete multiple feedbacks by IDs from localStorage and Supabase */
export async function deleteFeedbacks(ids: string[]): Promise<void> {
  if (ids.length === 0) return;

  // Remove from localStorage
  const all = getLocalFeedbacks();
  const updated = all.filter((e) => !ids.includes(e.id));
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));

  // Remove from Supabase
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase
        .from("feedbacks")
        .delete()
        .in("id", ids);
      if (error) console.warn("Supabase bulk delete error:", error.message);
    }
  }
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
