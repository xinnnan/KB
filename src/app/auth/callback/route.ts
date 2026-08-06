// OAuth callback route handler.
// Verifies the user, syncs their role, then redirects to next (or /).

import { NextResponse, type NextRequest } from 'next/server';

import { recordAudit } from '@/lib/audit/log';
import { syncAuthAppMetadata, syncUserRole } from '@/lib/auth/whitelist';
import { isAllowedDomain } from '@/lib/auth/whitelist';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const next = url.searchParams.get('next') ?? '/';
  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/';

  if (!code) {
    return NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent('Missing OAuth code')}`, request.url)
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    return NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent(error?.message ?? 'Auth failed')}`, request.url)
    );
  }

  const email = data.user.email ?? '';

  // Domain allowlist check.
  if (!isAllowedDomain(email)) {
    // Sign them out immediately.
    await supabase.auth.signOut();
    return NextResponse.redirect(
      new URL(
        `/login?error=${encodeURIComponent('此知识库仅限公司邮箱 (@dropletai.services) 访问')}`,
        request.url
      )
    );
  }

  // Sync role (admin whitelist) and push into JWT app_metadata.
  try {
    const result = await syncUserRole(data.user.id, email);
    if (result.changed) {
      await syncAuthAppMetadata(data.user.id, result.role);
    }
  } catch (err) {
    console.error('[auth] Role sync failed:', err);
  }

  // Audit log.
  await recordAudit({
    actorId: data.user.id,
    actorEmail: email,
    action: 'auth.login',
    targetType: 'user',
    targetId: data.user.id,
    targetLabel: email,
  });

  return NextResponse.redirect(new URL(safeNext, request.url));
}
