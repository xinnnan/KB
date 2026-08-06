// Admin email whitelist + role sync.
//
// On first login, we look at the email and:
//   - if it ends with the allowed domain (@dropletai.services), let them in as 'viewer'
//   - if it's in the admin whitelist, also bump them to 'admin' and insert into admin_users
//
// All role changes go through this module so the JWT app_metadata.role is
// authoritative for RLS.

import { createServiceClient } from '@/lib/supabase/service';
import type { UserRole } from '@/lib/supabase/types';

const RAW_ADMIN_EMAILS = process.env.ADMIN_EMAILS ?? '';
const ALLOWED_DOMAIN = (process.env.NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN ?? 'dropletai.services').toLowerCase();

export const ADMIN_EMAILS: ReadonlySet<string> = new Set(
  RAW_ADMIN_EMAILS.split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

export const ALLOWED_EMAIL_DOMAIN = ALLOWED_DOMAIN;

/** Email belongs to the Google Workspace domain. */
export function isAllowedDomain(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.toLowerCase().endsWith(`@${ALLOWED_DOMAIN}`);
}

/** Email is one of the three fixed admin accounts. */
export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.has(email.toLowerCase());
}

export interface SyncResult {
  role: UserRole;
  isAdmin: boolean;
  changed: boolean;
}

/**
 * Sync a user's role based on their email.
 * - non-domain emails should never reach this (rejected upstream)
 * - admin emails get 'admin' role
 * - everyone else gets 'viewer'
 *
 * Idempotent: safe to call on every login.
 */
export async function syncUserRole(
  userId: string,
  email: string
): Promise<SyncResult> {
  const supabase = createServiceClient();

  const targetRole: UserRole = isAdminEmail(email) ? 'admin' : 'viewer';

  // Read current role.
  const { data: profile, error: readError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .single();

  if (readError) {
    throw new Error(`Failed to read profile for ${email}: ${readError.message}`);
  }

  const currentRole = profile?.role as UserRole | undefined;
  const changed = currentRole !== targetRole;

  if (changed) {
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ role: targetRole })
      .eq('id', userId);

    if (updateError) {
      throw new Error(`Failed to update role for ${email}: ${updateError.message}`);
    }
  }

  // Keep admin_users table in sync.
  if (targetRole === 'admin') {
    const { error: adminError } = await supabase
      .from('admin_users')
      .upsert({ user_id: userId }, { onConflict: 'user_id', ignoreDuplicates: true });

    if (adminError) {
      console.error(`[whitelist] Failed to upsert admin_users for ${email}:`, adminError);
    }
  }

  return { role: targetRole, isAdmin: targetRole === 'admin', changed };
}

/**
 * Push the current role into Supabase auth app_metadata so the JWT carries it
 * for RLS policies. We call this after every role change.
 */
export async function syncAuthAppMetadata(
  userId: string,
  role: UserRole
): Promise<void> {
  const supabase = createServiceClient();
  const { error } = await supabase.auth.admin.updateUserById(userId, {
    app_metadata: { role },
  });
  if (error) {
    throw new Error(`Failed to update app_metadata.role for ${userId}: ${error.message}`);
  }
}
