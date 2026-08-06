// Shared env resolver for Supabase URLs/keys.
// Throws fast at first use if env is misconfigured.
//
// Supabase 2024+ renames `anon` to `publishable` keys (`sb_publishable_*`).
// We accept both names for forward compatibility; the new name wins.

export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !publishableKey) {
    throw new Error(
      'Supabase env not configured. Copy .env.example to .env.local and fill in NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or legacy ANON_KEY).'
    );
  }

  return { url, anonKey: publishableKey, serviceRoleKey: serviceRoleKey ?? '' };
}
