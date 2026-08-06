// Sign out route — clears the session and redirects to /login.

import { NextResponse, type NextRequest } from 'next/server';

import { recordAudit } from '@/lib/audit/log';
import { getCurrentUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const user = await getCurrentUser();
  await supabase.auth.signOut();
  if (user) {
    await recordAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'auth.logout',
      targetType: 'user',
      targetId: user.id,
      targetLabel: user.email,
    });
  }
  return NextResponse.redirect(new URL('/login', request.url));
}

export async function GET(request: NextRequest) {
  return POST(request);
}
