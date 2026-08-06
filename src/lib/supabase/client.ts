// Browser-side Supabase client
// Used in client components for auth state, real-time subscriptions, etc.

'use client';

import { createBrowserClient } from '@supabase/ssr';

import type { Database } from './types';

import { getSupabaseEnv } from './env';

export function createClient() {
  const { url, anonKey } = getSupabaseEnv();
  return createBrowserClient<Database>(url, anonKey);
}
