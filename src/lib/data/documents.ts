// Server-side data access for documents.

import { cache } from 'react';

import { createClient } from '@/lib/supabase/server';
import type { Database, DocumentStatus } from '@/lib/supabase/types';

export type DocumentRow = Database['public']['Tables']['documents']['Row'];

export interface DocumentFilters {
  categoryId?: string;
  status?: DocumentStatus;
  search?: string;
  uploadedBy?: string;
  tag?: string;
  limit?: number;
  offset?: number;
}

const DEFAULT_LIMIT = 24;

/** List documents visible to the current user (RLS handles viewer/admin split). */
export const getDocuments = cache(
  async (filters: DocumentFilters = {}): Promise<{ rows: DocumentRow[]; total: number }> => {
    const supabase = await createClient();
    let query = supabase
      .from('documents')
      .select('*', { count: 'exact' })
      .order('updated_at', { ascending: false })
      .range(filters.offset ?? 0, (filters.offset ?? 0) + (filters.limit ?? DEFAULT_LIMIT) - 1);

    if (filters.categoryId) query = query.eq('category_id', filters.categoryId);
    if (filters.status) query = query.eq('status', filters.status);
    if (filters.uploadedBy) query = query.eq('uploaded_by', filters.uploadedBy);
    if (filters.tag) query = query.contains('tags', [filters.tag]);
    if (filters.search) {
      // Postgres FTS over title + summary
      const q = filters.search.trim();
      if (q) {
        query = query.textSearch('title_search', q, { type: 'websearch', config: 'simple' });
      }
    }

    const { data, count, error } = await query;
    if (error) {
      console.error('[data] getDocuments failed:', error);
      return { rows: [], total: 0 };
    }
    return { rows: data ?? [], total: count ?? 0 };
  }
);

export async function getDocumentById(id: string): Promise<DocumentRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) {
    console.error('[data] getDocumentById failed:', error);
    return null;
  }
  return data;
}

export async function getRecentDocuments(limit = 10): Promise<DocumentRow[]> {
  const { rows } = await getDocuments({ limit });
  return rows;
}

export async function getDocumentStats(): Promise<{
  total: number;
  published: number;
  draft: number;
  archived: number;
}> {
  const supabase = await createClient();
  const [totalRes, pubRes, draftRes, archRes] = await Promise.all([
    supabase.from('documents').select('id', { count: 'exact', head: true }),
    supabase.from('documents').select('id', { count: 'exact', head: true }).eq('status', 'published'),
    supabase.from('documents').select('id', { count: 'exact', head: true }).eq('status', 'draft'),
    supabase.from('documents').select('id', { count: 'exact', head: true }).eq('status', 'archived'),
  ]);
  return {
    total: totalRes.count ?? 0,
    published: pubRes.count ?? 0,
    draft: draftRes.count ?? 0,
    archived: archRes.count ?? 0,
  };
}
