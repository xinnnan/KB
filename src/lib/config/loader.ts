// Runtime config loader for API keys (OpenAI, MiniMax, ...).
// Priority: 1) system_config table (admin-managed)  2) env var fallback  3) null
// Server-side only. Cached per-request via React `cache`.

import { cache } from 'react';

import { createServiceClient } from '@/lib/supabase/service';
import type { Database } from '@/lib/supabase/types';

import { decrypt } from './encryption';

type Row = Database['public']['Tables']['system_config']['Row'];

export type ConfigKey = 'openai_api_key' | 'minimax_api_key';

export interface ConfigEntry {
  /** The decrypted key, or null if not configured anywhere. */
  value: string | null;
  /** Where the value came from. */
  source: 'db' | 'env' | 'none';
  /** ISO timestamp of last DB update, or null if from env. */
  updatedAt: string | null;
  /** Description, from system_config.description. */
  description: string | null;
}

const ENV_VAR_MAP: Record<ConfigKey, string | undefined> = {
  openai_api_key: process.env.OPENAI_API_KEY,
  minimax_api_key: process.env.MINIMAX_API_KEY,
};

const DESC_MAP: Record<ConfigKey, string> = {
  openai_api_key: 'OpenAI API key (used for embeddings)',
  minimax_api_key: 'MiniMax API key (used for chat + translations)',
};

/**
 * Read one config entry. Encrypted value is decrypted transparently.
 * Server-side only. Result is cached per-request.
 */
export const getConfig = cache(async (key: ConfigKey): Promise<ConfigEntry> => {
  const envValue = ENV_VAR_MAP[key];
  const description = DESC_MAP[key];

  try {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from('system_config')
      .select('*')
      .eq('key', key)
      .maybeSingle<Row>();

    if (!error && data) {
      try {
        const plaintext = decrypt({
          value: data.value_encrypted,
          iv: data.iv,
          authTag: data.auth_tag,
        });
        return {
          value: plaintext,
          source: 'db',
          updatedAt: data.updated_at,
          description: data.description ?? description,
        };
      } catch (err) {
        // Decryption failed — log and fall through to env.
        console.error(`[config] Failed to decrypt ${key}, falling back to env:`, err);
      }
    }
  } catch (err) {
    console.error(`[config] Failed to read system_config.${key}, falling back to env:`, err);
  }

  if (envValue) {
    return { value: envValue, source: 'env', updatedAt: null, description };
  }

  return { value: null, source: 'none', updatedAt: null, description };
});

export interface ConfigSummary {
  key: ConfigKey;
  source: 'db' | 'env' | 'none';
  hasValue: boolean;
  updatedAt: string | null;
  description: string;
}

/** Lightweight summary for the admin settings page (no decryption). */
export const listConfigSummary = cache(async (): Promise<ConfigSummary[]> => {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('system_config')
    .select('key, updated_at, description')
    .in('key', ['openai_api_key', 'minimax_api_key'] as ConfigKey[]);

  const dbMap = new Map<string, { updated_at: string; description: string | null }>();
  if (!error && data) {
    for (const row of data) {
      dbMap.set(row.key, { updated_at: row.updated_at, description: row.description });
    }
  }

  return (Object.keys(ENV_VAR_MAP) as ConfigKey[]).map((key) => {
    const dbRow = dbMap.get(key);
    const envValue = ENV_VAR_MAP[key];
    if (dbRow) {
      return {
        key,
        source: 'db',
        hasValue: true,
        updatedAt: dbRow.updated_at,
        description: dbRow.description ?? DESC_MAP[key],
      };
    }
    if (envValue) {
      return { key, source: 'env', hasValue: true, updatedAt: null, description: DESC_MAP[key] };
    }
    return { key, source: 'none', hasValue: false, updatedAt: null, description: DESC_MAP[key] };
  });
});
