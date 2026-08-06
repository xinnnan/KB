// Audit log helper. Server-side only.

import 'server-only';

import { headers } from 'next/headers';

import { createServiceClient } from '@/lib/supabase/service';
import type { Database, Json } from '@/lib/supabase/types';

type AuditInsert = Database['public']['Tables']['audit_logs']['Insert'];

export interface AuditEvent {
  actorId: string | null;
  actorEmail: string;
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  targetLabel?: string | null;
  metadata?: Json;
}

export async function recordAudit(event: AuditEvent): Promise<void> {
  try {
    const supabase = createServiceClient();
    let ipAddress: string | null = null;
    let userAgent: string | null = null;

    try {
      const h = await headers();
      ipAddress =
        h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? h.get('x-real-ip') ?? null;
      userAgent = h.get('user-agent') ?? null;
    } catch {
      // Outside a request context (e.g. background job).
    }

    const row: AuditInsert = {
      actor_id: event.actorId,
      actor_email: event.actorEmail,
      action: event.action,
      target_type: event.targetType ?? null,
      target_id: event.targetId ?? null,
      target_label: event.targetLabel ?? null,
      metadata: event.metadata ?? {},
      ip_address: ipAddress,
      user_agent: userAgent,
    };

    const { error } = await supabase.from('audit_logs').insert(row);
    if (error) {
      console.error('[audit] Failed to write audit log:', error);
    }
  } catch (err) {
    // Never let audit failures break the main flow.
    console.error('[audit] Unexpected error:', err);
  }
}
