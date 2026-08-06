// Service-role Supabase client — bypasses RLS.
// SERVER SIDE ONLY. Never import this in a client component.

import { createClient as createSupabaseClient } from '@supabase/supabase-js';

import type { Database } from './types';

import { getSupabaseEnv } from './env';

export function createServiceClient() {
  const { url, serviceRoleKey } = getSupabaseEnv();
  return createSupabaseClient<Database>(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
