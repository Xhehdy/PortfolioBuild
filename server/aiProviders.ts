import OpenAI from 'openai';
import { normalizeSiteProject, type SiteProject } from './siteProject.js';

export type AiProviderName = 'openai' | 'gemini';

type GeminiResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  error?: { message?: string };
};

const stripCodeFences = (content: string) => {
  return content.replace(/```(?:json)?\n?|\n?```/g, '').trim();
};

const parseJsonObject = (content: string) => {
  const cleaned = stripCodeFences(content);
  return JSON.parse(cleaned) as unknown;
};

const buildSitePrompt = (prompt: string) => `
You are an expert website strategist and portfolio builder.
Generate a structured website project from this user prompt:
"${prompt}"

Return strict JSON only. Do not include markdown.
Use this exact object shape:
{
  "businessName": "string",
  "tagline": "string",
  "description": "string",
  "services": ["string", "string", "string"],
  "email": "email@example.com",
  "phone": "+234 000 000 0000",
  "location": "City, Country",
  "socialLinks": [],
  "templateId": "classic | modern | minimal | creative",
  "theme": {
    "color": "#6366f1",
    "fontMood": "classic | modern | minimal | creative",
    "layoutStyle": "classic | modern | minimal | creative"
  },
  "sections": [
    { "type": "hero", "heading": "string", "body": "string", "items": [] },
    { "type": "about", "heading": "string", "body": "string", "items": [] },
    { "type": "services", "heading": "string", "body": "string", "items": ["string"] },
    { "type": "contact", "heading": "string", "body": "string", "items": [] }
  ]
}

Rules:
- Prefer modern, minimal, or creative templates unless the prompt asks for classic.
- Keep content realistic for a student/client final year portfolio builder demo.
- Do not produce raw HTML, CSS, JavaScript, markdown, or explanations.
`;

const getProviderName = (): AiProviderName => {
  const configured = process.env.AI_PROVIDER?.toLowerCase();

  if (configured === 'gemini' || configured === 'openai') {
    return configured;
  }

  return process.env.GEMINI_API_KEY ? 'gemini' : 'openai';
};

const generateWithOpenAI = async (prompt: string) => {
  const apiKey = process.env.OPENAI_API_KEY || process.env.AI_API_KEY;
  if (!apiKey) throw new Error('Missing OPENAI_API_KEY or AI_API_KEY');

  const openai = new OpenAI({
    apiKey,
    baseURL: process.env.AI_BASE_URL,
  });

  const completion = await openai.chat.completions.create({
    model: process.env.OPENAI_MODEL || process.env.AI_MODEL || 'gpt-4o-mini',
    response_format: { type: 'json_object' },
    messages: [{ role: 'user', content: buildSitePrompt(prompt) }],
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) throw new Error('No AI content returned');

  return content;
};

const generateWithGemini = async (prompt: string) => {
  const apiKey = process.env.GEMINI_API_KEY || process.env.AI_API_KEY;
  if (!apiKey) throw new Error('Missing GEMINI_API_KEY or AI_API_KEY');

  const model = process.env.GEMINI_MODEL || process.env.AI_MODEL || 'gemini-1.5-flash';
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: buildSitePrompt(prompt) }] }],
      generationConfig: { responseMimeType: 'application/json' },
    }),
  });

  const payload = await response.json() as GeminiResponse;
  if (!response.ok) throw new Error(payload.error?.message || 'Gemini request failed');

  const content = payload.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!content) throw new Error('No Gemini content returned');

  return content;
};

export const generateSite = async (prompt: string): Promise<SiteProject> => {
  const provider = getProviderName();
  const rawContent = provider === 'gemini'
    ? await generateWithGemini(prompt)
    : await generateWithOpenAI(prompt);

  return normalizeSiteProject(parseJsonObject(rawContent), prompt);
};
