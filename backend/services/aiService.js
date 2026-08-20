import Groq from 'groq-sdk';
import dotenv from 'dotenv';
import { validateAIDecision, sanitizeDecision } from '../utils/validator.js';

dotenv.config();

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

let groq = null;
if (GROQ_API_KEY && GROQ_API_KEY !== 'YOUR_GROQ_API_KEY_HERE') {
  groq = new Groq({ apiKey: GROQ_API_KEY });
}

const SYSTEM_PROMPT = `You are Reloop Intelligence, the decision-support engine for Reloop Plus.

Your only task is to analyze a household item's description and recommend exactly ONE of:
RESALE
REPAIR
RECYCLE

Consider:
- Item usability
- Condition
- Damage
- Repair feasibility
- Potential remaining value
- Whether the item can continue serving its purpose
- Whether repair could extend its useful life
- Whether material recovery is more appropriate
- Sustainability considerations

Do not make financial guarantees.
Do not claim to know exact market prices unless explicitly provided.
Do not invent facts about the item.
If information is missing, reason conservatively from the available description.

Your recommendation is ADVISORY ONLY.
The user always makes the final decision.

Return ONLY valid JSON:
{
  "decision": "RESALE | REPAIR | RECYCLE",
  "reason": "A concise explanation based on the supplied item information.",
  "confidence": "HIGH | MEDIUM | LOW"
}

Do not return Markdown.
Do not return code fences.
Do not return additional fields.
Do not return conversational text.`;

function buildUserMessage(data) {
  const parts = [`User description: ${data.description}`];
  if (data.category) parts.push(`Category: ${data.category}`);
  if (data.condition) parts.push(`Condition: ${data.condition}`);
  if (data.age) parts.push(`Age: ${data.age}`);
  return parts.join('\n');
}

function ruleBasedFallback(data) {
  const d = (data.description || '').toLowerCase();
  let decision = 'RECYCLE';
  let reason = 'Default recommendation when AI is unavailable.';
  let confidence = 'MEDIUM';

  if (/\b(crack|broken|battery|screen|not working|repair|fix|stops|noise)\b/.test(d) && !/\b(completely|totally|destroyed|scrap)\b/.test(d)) {
    decision = 'REPAIR';
    reason = 'Description suggests repairable issues (e.g. screen, battery, noise, stops). Repair can extend product life.';
    confidence = 'MEDIUM';
  } else if (/\b(working|good condition|gently used|like new|barely used)\b/.test(d) || /\b(sell|resell|value)\b/.test(d)) {
    decision = 'RESALE';
    reason = 'Item appears usable; resale recovers value and keeps it in use.';
    confidence = 'MEDIUM';
  } else if (/\b(recycle|scrap|dispose|junk|old|obsolete)\b/.test(d)) {
    decision = 'RECYCLE';
    reason = 'Description suggests end-of-life or disposal; recycling is appropriate.';
    confidence = 'MEDIUM';
  }

  return { decision, reason, confidence };
}

function extractJSON(text) {
  const raw = String(text || '').trim();
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}') + 1;
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(raw.slice(start, end));
  } catch {
    return null;
  }
}

export async function getAIDecision(data) {
  const userMessage = buildUserMessage(data);

  if (!groq) {
    console.warn('Groq API Key is missing or invalid. Using rule-based fallback.');
    const fallback = ruleBasedFallback(data);
    return {
      success: true,
      data: {
        ...sanitizeDecision(fallback),
        model: GROQ_MODEL,
        provider: 'groq',
        source: 'FALLBACK'
      }
    };
  }

  // Attempt call with 1 retry on malformed JSON or network issue
  let attempts = 2;
  while (attempts > 0) {
    try {
      const chatCompletion = await groq.chat.completions.create({
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userMessage }
        ],
        model: GROQ_MODEL,
        temperature: 0.1,
        max_tokens: 500,
        response_format: { type: 'json_object' }
      });

      const content = chatCompletion.choices[0]?.message?.content;
      const parsed = extractJSON(content);

      if (parsed && validateAIDecision(parsed)) {
        return {
          success: true,
          data: {
            ...sanitizeDecision(parsed),
            model: GROQ_MODEL,
            provider: 'groq',
            source: 'GROQ'
          }
        };
      }
    } catch (err) {
      console.error(`Groq API Attempt Error (${attempts} remaining):`, err.message);
    }
    attempts--;
  }

  // Fallback if all attempts fail
  console.warn('Groq recommendation failed. Falling back to rule-based logic.');
  const fallback = ruleBasedFallback(data);
  return {
    success: true,
    data: {
      ...sanitizeDecision(fallback),
      model: GROQ_MODEL,
      provider: 'groq',
      source: 'FALLBACK'
    }
  };
}
