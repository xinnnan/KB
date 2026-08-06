// OpenAI client — used for embeddings (text-embedding-3-small).
// Server-side only.

import 'server-only';

import { getConfig } from '@/lib/config/loader';

const DEFAULT_EMBEDDING_MODEL = 'text-embedding-3-small';
const DEFAULT_EMBEDDING_DIMS = 1536;

export class OpenAIError extends Error {
  status: number;
  body: unknown;
  constructor(message: string, status: number, body: unknown) {
    super(message);
    this.name = 'OpenAIError';
    this.status = status;
    this.body = body;
  }
}

export interface EmbeddingResult {
  embedding: number[];
  index: number;
  usage: { promptTokens: number; totalTokens: number };
}

/**
 * Generate embeddings for one or more text inputs.
 * Returns one embedding per input, in the same order.
 */
export async function embedTexts(
  inputs: string[],
  model: string = DEFAULT_EMBEDDING_MODEL
): Promise<EmbeddingResult[]> {
  if (inputs.length === 0) return [];

  const cfg = await getConfig('openai_api_key');
  if (!cfg.value) {
    throw new OpenAIError(
      'OpenAI API key not configured. Set it at /admin/settings or in OPENAI_API_KEY env.',
      0,
      null
    );
  }

  const res = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.value}`,
    },
    body: JSON.stringify({ model, input: inputs }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new OpenAIError(
      `OpenAI API error: ${res.status} ${res.statusText}`,
      res.status,
      body
    );
  }

  const data = (await res.json()) as {
    data: Array<{ embedding: number[]; index: number }>;
    usage: { prompt_tokens: number; total_tokens: number };
  };

  return data.data.map((d) => ({
    embedding: d.embedding,
    index: d.index,
    usage: { promptTokens: data.usage.prompt_tokens, totalTokens: data.usage.total_tokens },
  }));
}

export async function embedOne(
  input: string,
  model: string = DEFAULT_EMBEDDING_MODEL
): Promise<number[]> {
  const [first] = await embedTexts([input], model);
  if (!first) {
    throw new OpenAIError('OpenAI returned no embedding for single input', 0, null);
  }
  return first.embedding;
}

export const EMBEDDING_DIMS = DEFAULT_EMBEDDING_DIMS;
export const DEFAULT_MODEL = DEFAULT_EMBEDDING_MODEL;

/** Lightweight connectivity check for the admin "Test connection" button. */
export async function testOpenAIConnection(): Promise<{ ok: boolean; message: string; model?: string }> {
  try {
    const [first] = await embedTexts(['ping']);
    if (!first) {
      return { ok: false, message: 'OpenAI returned no embedding' };
    }
    return {
      ok: true,
      message: `Embedding OK (${first.embedding.length} dims)`,
      model: DEFAULT_EMBEDDING_MODEL,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, message };
  }
}
