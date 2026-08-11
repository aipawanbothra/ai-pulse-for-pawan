/**
 * Supabase REST helper using direct fetch.
 *
 * Requires TWO env vars:
 *   NEXT_PUBLIC_SUPABASE_URL      = https://your-project.supabase.co
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY = eyJhbGci... (JWT anon key from Supabase Settings → API)
 *
 * The publishable key (sb_publishable_*) is NOT a JWT and cannot be used
 * as a Bearer token for PostgREST — rows inserted/selected become invisible
 * because PostgREST cannot resolve the anon role from a non-JWT token.
 */

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

// Try JWT anon key first, fall back to publishable key as apikey-only mode
const jwtAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// The key used for apikey header (either works for routing)
const apiKey = jwtAnonKey || publishableKey;

// Only the JWT key works for Authorization Bearer (PostgREST role resolution)
const bearerKey = jwtAnonKey || null;

export function isSupabaseConfigured(): boolean {
  return !!(supabaseUrl && apiKey);
}

export function hasJwtKey(): boolean {
  return !!(jwtAnonKey && jwtAnonKey.startsWith("eyJ"));
}

/** Build request headers — uses JWT Bearer when available for proper RLS */
function buildHeaders(extra?: Record<string, string>): Record<string, string> {
  const h: Record<string, string> = {
    apikey: apiKey!,
    "Content-Type": "application/json",
  };
  // Only add Authorization if we have a real JWT (not the publishable key)
  if (bearerKey) {
    h["Authorization"] = `Bearer ${bearerKey}`;
  }
  return { ...h, ...extra };
}

function tableUrl(table: string): string {
  return `${supabaseUrl}/rest/v1/${table}`;
}

// ─── INSERT ──────────────────────────────────────────────────────────────────

export async function supabaseInsert(
  table: string,
  row: Record<string, unknown>
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured()) return { error: "Not configured" };
  try {
    const res = await fetch(tableUrl(table), {
      method: "POST",
      headers: buildHeaders({ Prefer: "return=minimal" }),
      body: JSON.stringify(row),
    });
    if (!res.ok) {
      const body = await res.text();
      return { error: `${res.status}: ${body}` };
    }
    return { error: null };
  } catch (err) {
    return { error: String(err) };
  }
}

// ─── SELECT ──────────────────────────────────────────────────────────────────

export async function supabaseSelect<T>(
  table: string,
  params?: Record<string, string>
): Promise<{ data: T[] | null; error: string | null }> {
  if (!isSupabaseConfigured()) return { data: null, error: "Not configured" };
  try {
    const query = new URLSearchParams({ select: "*", order: "submitted_at.desc", ...(params || {}) });
    const res = await fetch(`${tableUrl(table)}?${query}`, {
      method: "GET",
      headers: buildHeaders({ Accept: "application/json" }),
    });
    if (!res.ok) {
      const body = await res.text();
      return { data: null, error: `${res.status}: ${body}` };
    }
    const data = await res.json();
    return { data, error: null };
  } catch (err) {
    return { data: null, error: String(err) };
  }
}

// ─── DELETE single ───────────────────────────────────────────────────────────

export async function supabaseDeleteById(
  table: string,
  id: string
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured()) return { error: "Not configured" };
  try {
    const res = await fetch(
      `${tableUrl(table)}?id=eq.${encodeURIComponent(id)}`,
      { method: "DELETE", headers: buildHeaders() }
    );
    if (!res.ok) {
      const body = await res.text();
      return { error: `${res.status}: ${body}` };
    }
    return { error: null };
  } catch (err) {
    return { error: String(err) };
  }
}

// ─── DELETE many ─────────────────────────────────────────────────────────────

export async function supabaseDeleteByIds(
  table: string,
  ids: string[]
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured() || ids.length === 0) return { error: null };
  try {
    const inList = ids.map((id) => encodeURIComponent(id)).join(",");
    const res = await fetch(
      `${tableUrl(table)}?id=in.(${inList})`,
      { method: "DELETE", headers: buildHeaders() }
    );
    if (!res.ok) {
      const body = await res.text();
      return { error: `${res.status}: ${body}` };
    }
    return { error: null };
  } catch (err) {
    return { error: String(err) };
  }
}

// ─── Legacy stub (kept so no other imports break) ────────────────────────────
export function getSupabaseClient() {
  return null;
}
