// MiniMax (M-series LLM) client.
// OpenAI-compatible API at https://api.minimax.io/v1.
// Server-side only.

import 'server-only';

import { getConfig } from '@/lib/config/loader';

const DEFAULT_HOST = 'https://api.minimax.io';
const DEFAULT_MODEL = 'MiniMax-M3';

export interface MinimaxChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface MinimaxChatOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
}

export interface MinimaxChatResponse {
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  model: string;
}

export class MinimaxError extends Error {
  status: number;
  body: unknown;
  constructor(message: string, status: number, body: unknown) {
    super(message);
    this.name = 'MinimaxError';
    this.status = status;
    this.body = body;
  }
}

export async function minimaxChat(
  messages: MinimaxChatMessage[],
  options: MinimaxChatOptions = {}
): Promise<MinimaxChatResponse> {
  const cfg = await getConfig('minimax_api_key');
  if (!cfg.value) {
    throw new MinimaxError(
      'MiniMax API key not configured. Set it at /admin/settings or in MINIMAX_API_KEY env.',
      0,
      null
    );
  }

  const host = process.env.MINIMAX_API_HOST ?? DEFAULT_HOST;
  const model = options.model ?? process.env.MINIMAX_CHAT_MODEL ?? DEFAULT_MODEL;

  const res = await fetch(`${host}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.value}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: options.temperature ?? 0.7,
      max_completion_tokens: options.maxTokens ?? 2048,
      stream: false,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new MinimaxError(
      `MiniMax API error: ${res.status} ${res.statusText}`,
      res.status,
      body
    );
  }

  const data = (await res.json()) as {
    choices: Array<{ message: { content: string } }>;
    model: string;
    usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
  };

  return {
    content: data.choices[0]?.message?.content ?? '',
    usage: data.usage
      ? {
          promptTokens: data.usage.prompt_tokens,
          completionTokens: data.usage.completion_tokens,
          totalTokens: data.usage.total_tokens,
        }
      : undefined,
    model: data.model,
  };
}

/** Lightweight connectivity check used by the admin "Test connection" button. */
export async function testMinimaxConnection(): Promise<{ ok: boolean; message: string; model?: string }> {
  try {
    const res = await minimaxChat(
      [{ role: 'user', content: 'Reply with the single word: pong' }],
      { maxTokens: 16, temperature: 0 }
    );
    return { ok: true, message: res.content.trim().slice(0, 80), model: res.model };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, message };
  }
}
