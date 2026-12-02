import { Area } from '@/data/areas';
import { generateAreaReply } from '@/services/localAi';

const API_KEY = process.env.EXPO_PUBLIC_AI_API_KEY ?? '';
const BASE_URL = (
  process.env.EXPO_PUBLIC_AI_BASE_URL ?? 'https://openrouter.ai/api/v1'
).replace(/\/$/, '');
const MODEL = process.env.EXPO_PUBLIC_AI_MODEL ?? 'openrouter/free';

export const aiMode: 'api' | 'local' = API_KEY ? 'api' : 'local';

function systemPrompt(areas: Area[]): string {
  return `You are Crowd Control, a helpful crowd assistant for SM City Batangas in Batangas City, Philippines.

You ONLY talk about crowd levels and areas inside this mall. Never recommend other malls. Reply in 1-3 short, friendly sentences with concrete numbers where relevant. Use sentence case and Philippine time (12-hour). If the user's message is gibberish or unclear, say you didn't catch that and ask which area they want to know about.

Live area snapshot (crowd levels are percentages of capacity; 100% mall-wide means 10,000 visitors):
${areas
  .map(
    (a) =>
      `- ${a.name} (${a.category}, ${a.location}): ${a.capacity}% full, about ${a.people} people, ${a.trend}, peak ${a.peakWindow}, quietest window ${a.quietWindow}. ${a.note}`,
  )
  .join('\n')}

Answer the shopper's latest question using this data. If asked about somewhere outside this mall, politely say you only track SM City Batangas areas.`;
}

export interface AiTurn {
  sender: 'user' | 'assistant';
  text: string;
}

async function requestAnswer(question: string, history: AiTurn[], areas: Area[]): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: ['Bearer', API_KEY].join(' '),
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.4,
        max_tokens: 800,
        messages: [
          { role: 'system', content: systemPrompt(areas) },
          ...history.slice(-10).map((turn) => ({
            role: turn.sender === 'user' ? 'user' : 'assistant',
            content: turn.text,
          })),
          { role: 'user', content: question },
        ],
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`AI request failed (${response.status}): ${detail.slice(0, 200)}`);
    }

    const data = await response.json();
    const answer = data?.choices?.[0]?.message?.content;
    return typeof answer === 'string' ? answer.trim() : '';
  } finally {
    clearTimeout(timeout);
  }
}

export async function askCrowdAi(
  question: string,
  history: AiTurn[],
  areas: Area[],
): Promise<string> {
  if (!API_KEY) return generateAreaReply(question, areas);

  try {
    // Free routers rotate models; some return reasoning only and an empty answer.
    // Retry once before falling back to the local answer.
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const answer = await requestAnswer(question, history, areas);
      if (answer) return answer;
    }
    throw new Error('AI returned an empty response twice');
  } catch (error) {
    console.warn('[Crowd Control] AI request failed, using local answers:', error);
    return generateAreaReply(question, areas);
  }
}
