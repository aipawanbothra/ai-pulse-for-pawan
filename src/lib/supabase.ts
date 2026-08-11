/**
 * Supabase REST helper using direct fetch.
 *
 * Root cause: The publishable key (sb_publishable_*) is NOT a JWT.
 * @supabase/supabase-js sends it as "Authorization: Bearer <key>" which
 * PostgREST rejects (401) for write operations.
 * Solution: Use only the "apikey" header — proven to work for INSERT/SELECT/DELETE.
 */

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export function isSupabaseConfigured(): boolean {
  return !!(supabaseUrl && supabaseKey);
}

/** Base headers — apikey only, no Bearer JWT (publishable key is NOT a JWT) */
function headers(extra?: Record<string, string>): Record<string, string> {
  return {
    apikey: supabaseKey!,
    "Content-Type": "application/json",
    ...extra,
  };
}

function baseUrl(table: string): string {
  return `${supabaseUrl}/rest/v1/${table}`;
}

// ─── INSERT ──────────────────────────────────────────────────────────────────

export async function supabaseInsert(
  table: string,
  row: Record<string, unknown>
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured()) return { error: "Not configured" };
  try {
    const res = await fetch(baseUrl(table), {
      method: "POST",
      headers: headers({ Prefer: "return=minimal" }),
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
    const query = new URLSearchParams({ select: "*", ...(params || {}) });
    const res = await fetch(`${baseUrl(table)}?${query}`, {
      method: "GET",
      headers: headers({ Accept: "application/json" }),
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
    const res = await fetch(`${baseUrl(table)}?id=eq.${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: headers(),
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

// ─── DELETE many ─────────────────────────────────────────────────────────────

export async function supabaseDeleteByIds(
  table: string,
  ids: string[]
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured() || ids.length === 0) return { error: null };
  try {
    // PostgREST: id=in.(a,b,c)
    const inList = ids.map((id) => encodeURIComponent(id)).join(",");
    const res = await fetch(`${baseUrl(table)}?id=in.(${inList})`, {
      method: "DELETE",
      headers: headers(),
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

// ─── Legacy JS client (kept for type compat, no longer used for data ops) ───

export function getSupabaseClient() {
  return null; // Replaced by direct fetch helpers above
}
