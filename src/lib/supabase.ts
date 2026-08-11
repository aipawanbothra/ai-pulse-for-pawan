/**
 * Supabase REST helper using direct fetch with apikey header only.
 *
 * Works with the publishable key (sb_publishable_*) once the feedbacks
 * table has RLS disabled and direct GRANT permissions set.
 *
 * Required env vars:
 *   NEXT_PUBLIC_SUPABASE_URL              = https://your-project.supabase.co
 *   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY  = sb_publishable_...
 */

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||      // JWT key if available
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;  // publishable key fallback

export function isSupabaseConfigured(): boolean {
  return !!(supabaseUrl && supabaseKey);
}

/** Request headers — uses JWT as Bearer if it's a real JWT, apikey otherwise */
function buildHeaders(extra?: Record<string, string>): Record<string, string> {
  const isJwt = supabaseKey?.startsWith("eyJ");
  return {
    apikey: supabaseKey!,
    // Only send Authorization Bearer when the key is an actual JWT
    ...(isJwt ? { Authorization: `Bearer ${supabaseKey}` } : {}),
    "Content-Type": "application/json",
    ...extra,
  };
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
    const query = new URLSearchParams({
      select: "*",
      order: "submitted_at.desc",
      ...(params || {}),
    });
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
    const inList = ids.map(encodeURIComponent).join(",");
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

// ─── Legacy stub ─────────────────────────────────────────────────────────────
export function getSupabaseClient() {
  return null;
}
