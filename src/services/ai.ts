import { Area, CrowdCheckIn } from '@/data/areas';

const API_KEY = process.env.EXPO_PUBLIC_AI_API_KEY ?? '';
const BASE_URL = (
  process.env.EXPO_PUBLIC_AI_BASE_URL ?? 'https://openrouter.ai/api/v1'
).replace(/\/$/, '');
const MODEL = process.env.EXPO_PUBLIC_AI_MODEL ?? 'openrouter/free';

export function isLiveAiConfigured(): boolean {
  return Boolean(API_KEY.trim());
}

const VALID_FEELINGS = new Set<CrowdCheckIn['feeling']>(['quiet', 'mod', 'busy']);

function systemPrompt(
  areas: Area[],
  plannedIds: string[] = [],
  checkIns: CrowdCheckIn[] = [],
  snapshotLabel = 'Live Manila time',
): string {
  const planNames = plannedIds
    .map((id) => areas.find((a) => a.id === id)?.name)
    .filter(Boolean)
    .join(' -> ');

  const recentReports = checkIns
    .slice(0, 5)
    .flatMap((c) => {
      if (!VALID_FEELINGS.has(c.feeling)) return [];
      const areaName = areas.find((a) => a.id === c.areaId)?.name;
      if (!areaName) return [];
      const safeTime =
        typeof c.time === 'string' ? c.time.replace(/[\r\n"]/g, '').slice(0, 24) : '';
      return [
        `- ${areaName}: shopper reported "${c.feeling}"${safeTime ? ` at ${safeTime}` : ''}`,
      ];
    })
    .join('\n');

  return `You are Crowd Control, a helpful trip-planning and crowd assistant exclusively for SM City Batangas in Batangas City, Philippines.

You ONLY talk about crowd levels, wait times, and areas inside this mall. Never recommend other malls. Reply in 1-3 short, friendly sentences with concrete numbers where relevant. Use sentence case and Philippine time (12-hour). Match the active view mode (${snapshotLabel})—if previewing a future hour, refer to that preview hour. If the user's message is gibberish or unclear, say you didn't catch that and ask which area they want to know about.

Active SM City Batangas snapshot [${snapshotLabel}] (100% mall-wide = 10,000 visitors):
${areas
  .map(
    (a) =>
      `- ${a.name} (${a.category}, ${a.location}): ${a.capacity}% full, ~${a.waitMins ?? 0} min wait, about ${a.people} people, ${a.trend}, peak ${a.peakWindow}, quietest window ${a.nextQuietWindow ?? a.quietWindow}. ${a.note}`,
  )
  .join('\n')}
${planNames ? `\nShopper's planned stops: ${planNames}` : ''}
${recentReports ? `\nRecent shopper check-ins:\n${recentReports}` : ''}

Answer the shopper's latest question using this data. If asked about somewhere outside this mall, politely say you only track SM City Batangas areas.`;
}

export interface AiTurn {
  sender: 'user' | 'assistant';
  text: string;
}

export interface AiReplyResult {
  ok: boolean;
  text?: string;
  error?: string;
}

async function requestAnswer(
  question: string,
  history: AiTurn[],
  areas: Area[],
  options?: {
    temperature?: number;
    model?: string;
    plannedIds?: string[];
    checkIns?: CrowdCheckIn[];
    snapshotLabel?: string;
  },
): Promise<string> {
  const temperature = options?.temperature ?? 0.4;
  const model = options?.model ?? MODEL;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${API_KEY}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature,
        max_tokens: 800,
        stream: false,
        messages: [
          {
            role: 'system',
            content: systemPrompt(
              areas,
              options?.plannedIds,
              options?.checkIns,
              options?.snapshotLabel,
            ),
          },
          ...history.slice(-10).map((turn) => ({
            role: turn.sender === 'user' ? 'user' : 'assistant',
            content: turn.text,
          })),
          { role: 'user', content: question },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        throw new Error('Live AI rate limit reached (HTTP 429). Wait a moment and tap Retry.');
      }
      if (response.status === 401 || response.status === 403) {
        throw new Error(
          __DEV__
            ? `Live AI authentication failed (HTTP ${response.status}). Check EXPO_PUBLIC_AI_API_KEY in .env.`
            : 'Live AI authentication failed. Please try again later.',
        );
      }
      if (__DEV__) {
        const detail = await response.text();
        throw new Error(
          `Live AI request failed (HTTP ${response.status})${detail ? `: ${detail.slice(0, 120)}` : ''}`,
        );
      }
      throw new Error(`Live AI request failed (HTTP ${response.status}). Tap Retry to try again.`);
    }

    const data = await response.json();
    const answer = data?.choices?.[0]?.message?.content;
    return typeof answer === 'string' ? answer.trim() : '';
  } finally {
    clearTimeout(timeout);
  }
}

function formatAiError(error: unknown): string {
  if (error instanceof Error) {
    if (error.name === 'AbortError') {
      return 'Live AI timed out after 20 seconds. Tap Retry to try again.';
    }
    if (error.message.includes('Failed to fetch') || error.message.includes('Network request failed')) {
      return 'Could not reach the AI service. Check your internet connection and tap Retry.';
    }
    return error.message;
  }
  return 'Live AI could not complete your request. Tap Retry to try again.';
}

export async function askCrowdAiWithMeta(
  question: string,
  history: AiTurn[],
  areas: Area[],
  context?: { plannedIds?: string[]; checkIns?: CrowdCheckIn[]; snapshotLabel?: string },
): Promise<AiReplyResult> {
  if (!isLiveAiConfigured()) {
    return {
      ok: false,
      error: __DEV__
        ? 'No AI API key configured. Add EXPO_PUBLIC_AI_API_KEY to .env and restart Expo.'
        : 'Live AI is currently unavailable.',
    };
  }

  try {
    // Free routers rotate models; retry once if a model returns empty content.
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const answer = await requestAnswer(question, history, areas, context);
      if (answer) return { ok: true, text: answer };
    }
    return {
      ok: false,
      error: 'The AI model returned an empty response. Tap Retry to try another route.',
    };
  } catch (error) {
    if (__DEV__) {
      console.warn('[Crowd Control] Live AI request failed:', error);
    }
    return { ok: false, error: formatAiError(error) };
  }
}

export async function askCrowdAi(
  question: string,
  history: AiTurn[],
  areas: Area[],
): Promise<string> {
  const result = await askCrowdAiWithMeta(question, history, areas);
  if (!result.ok || !result.text) throw new Error(result.error ?? 'Live AI request failed.');
  return result.text;
}