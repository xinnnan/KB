// Server-side session helpers.

import { cache } from 'react';

import { createClient } from '@/lib/supabase/server';
import type { Database, UserRole } from '@/lib/supabase/types';

export interface SessionUser {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  role: UserRole;
}

type ProfileRow = Database['public']['Tables']['profiles']['Row'];

/** Get the current logged-in user (with profile joined). Null if not signed in. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single<ProfileRow>();

  if (error || !profile) {
    // Profile should always exist (created by handle_new_user trigger).
    // If missing, treat as a partial state.
    return {
      id: user.id,
      email: user.email ?? '',
      fullName: null,
      avatarUrl: null,
      role: 'viewer',
    };
  }

  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.full_name,
    avatarUrl: profile.avatar_url,
    role: profile.role,
  };
});

/** Throws redirect to /login if not signed in. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error('UNAUTHORIZED');
  }
  return user;
}

/** Throws if not admin. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== 'admin') {
    throw new Error('FORBIDDEN');
  }
  return user;
}
