// Server-side data access for categories.

import { cache } from 'react';

import { createClient } from '@/lib/supabase/server';
import type { Database } from '@/lib/supabase/types';

export type CategoryRow = Database['public']['Tables']['categories']['Row'];

/** All categories (top-level only for sidebar). Cached per-request. */
export const getCategories = cache(async (): Promise<CategoryRow[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .is('parent_id', null)
    .order('sort_order', { ascending: true });

  if (error) {
    console.error('[data] getCategories failed:', error);
    return [];
  }
  return data ?? [];
});

/** All categories including children, for admin management. */
export const getAllCategories = cache(async (): Promise<CategoryRow[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('parent_id', { ascending: true, nullsFirst: true })
    .order('sort_order', { ascending: true });

  if (error) {
    console.error('[data] getAllCategories failed:', error);
    return [];
  }
  return data ?? [];
});

export async function getCategoryBySlug(slug: string): Promise<CategoryRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (error) {
    console.error('[data] getCategoryBySlug failed:', error);
    return null;
  }
  return data;
}
