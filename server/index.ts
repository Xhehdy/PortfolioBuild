import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import OpenAI from 'openai';
import { generateSite } from './aiProviders.js';

dotenv.config();

const app = express();
const configuredCorsOrigin = process.env.CORS_ORIGIN;

app.use(cors({ origin: configuredCorsOrigin ? configuredCorsOrigin.split(',') : true }));
app.use(express.json({ limit: '1mb' }));

type ClientTier = 'basic' | 'pro' | 'premium';
type FeatureKey =
  | 'template.classic'
  | 'template.modern'
  | 'template.minimal'
  | 'template.creative'
  | 'export.html'
  | 'export.zip'
  | 'ai.copyGeneration'
  | 'auth.supabase'
  | 'projects.save'
  | 'preview.deviceControls'
  | 'design.themeColor';

const FEATURE_KEYS = {
  templateClassic: 'template.classic',
  templateModern: 'template.modern',
  templateMinimal: 'template.minimal',
  templateCreative: 'template.creative',
  exportHtml: 'export.html',
  exportZip: 'export.zip',
  aiCopyGeneration: 'ai.copyGeneration',
  authSupabase: 'auth.supabase',
  projectsSave: 'projects.save',
  previewDeviceControls: 'preview.deviceControls',
  designThemeColor: 'design.themeColor',
} as const;

const TIER_FEATURES: Record<ClientTier, Record<FeatureKey, boolean>> = {
  basic: {
    [FEATURE_KEYS.templateClassic]: true,
    [FEATURE_KEYS.templateModern]: true,
    [FEATURE_KEYS.templateMinimal]: true,
    [FEATURE_KEYS.templateCreative]: false,
    [FEATURE_KEYS.exportHtml]: true,
    [FEATURE_KEYS.exportZip]: false,
    [FEATURE_KEYS.aiCopyGeneration]: false,
    [FEATURE_KEYS.authSupabase]: false,
    [FEATURE_KEYS.projectsSave]: false,
    [FEATURE_KEYS.previewDeviceControls]: false,
    [FEATURE_KEYS.designThemeColor]: false,
  },
  pro: {
    [FEATURE_KEYS.templateClassic]: true,
    [FEATURE_KEYS.templateModern]: true,
    [FEATURE_KEYS.templateMinimal]: true,
    [FEATURE_KEYS.templateCreative]: true,
    [FEATURE_KEYS.exportHtml]: true,
    [FEATURE_KEYS.exportZip]: true,
    [FEATURE_KEYS.aiCopyGeneration]: true,
    [FEATURE_KEYS.authSupabase]: false,
    [FEATURE_KEYS.projectsSave]: false,
    [FEATURE_KEYS.previewDeviceControls]: true,
    [FEATURE_KEYS.designThemeColor]: true,
  },
  premium: {
    [FEATURE_KEYS.templateClassic]: true,
    [FEATURE_KEYS.templateModern]: true,
    [FEATURE_KEYS.templateMinimal]: true,
    [FEATURE_KEYS.templateCreative]: true,
    [FEATURE_KEYS.exportHtml]: true,
    [FEATURE_KEYS.exportZip]: true,
    [FEATURE_KEYS.aiCopyGeneration]: true,
    [FEATURE_KEYS.authSupabase]: true,
    [FEATURE_KEYS.projectsSave]: true,
    [FEATURE_KEYS.previewDeviceControls]: true,
    [FEATURE_KEYS.designThemeColor]: true,
  },
};

type EntitlementResponse = {
  tier: ClientTier;
  source: 'server';
  licenseStatus: 'basic' | 'verified' | 'invalid';
  issuedTo?: string;
  upgradeUrl?: string;
  features: Record<FeatureKey, boolean>;
};

const licensedClients: Record<string, { tier: ClientTier; issuedTo: string }> = {
  ...(process.env.PRO_LICENSE_KEY ? {
    [process.env.PRO_LICENSE_KEY]: {
      tier: 'pro',
      issuedTo: process.env.PRO_LICENSE_OWNER || 'Pro Client',
    },
  } : {}),
  ...(process.env.PREMIUM_LICENSE_KEY ? {
    [process.env.PREMIUM_LICENSE_KEY]: {
      tier: 'premium',
      issuedTo: process.env.PREMIUM_LICENSE_OWNER || 'Premium Client',
    },
  } : {}),
};

const getLicenseKey = (req: express.Request) => {
  const header = req.header('x-client-license');
  return Array.isArray(header) ? header[0] : header;
};

const getEntitlements = (req: express.Request): EntitlementResponse => {
  const licenseKey = getLicenseKey(req);
  const client = licenseKey ? licensedClients[licenseKey] : undefined;

  if (!client) {
    return {
      tier: 'basic',
      source: 'server',
      licenseStatus: licenseKey ? 'invalid' : 'basic',
      upgradeUrl: process.env.UPGRADE_URL,
      features: TIER_FEATURES.basic,
    };
  }

  return {
    tier: client.tier,
    source: 'server',
    licenseStatus: 'verified',
    issuedTo: client.issuedTo,
    upgradeUrl: process.env.UPGRADE_URL,
    features: TIER_FEATURES[client.tier],
  };
};

const getErrorMessage = (error: unknown, fallback: string) => {
  return error instanceof Error ? error.message : fallback;
};

const createOpenAIClient = () => {
  const apiKey = process.env.OPENAI_API_KEY || process.env.AI_API_KEY;
  if (!apiKey) throw new Error('Missing OPENAI_API_KEY or AI_API_KEY');

  return new OpenAI({
    apiKey,
    baseURL: process.env.AI_BASE_URL,
  });
};

app.get('/api/entitlements', (req, res) => {
  res.json(getEntitlements(req));
});

app.post('/api/generate', async (req, res) => {
  try {
    const entitlements = getEntitlements(req);

    if (!entitlements.features[FEATURE_KEYS.aiCopyGeneration]) {
      return res.status(403).json({ error: 'AI copy generation requires a Pro or Premium license' });
    }

    const body = req.body as { businessName?: unknown };
    const businessName = typeof body.businessName === 'string' ? body.businessName.trim() : '';

    if (!businessName) {
      return res.status(400).json({ error: 'Business name is required' });
    }

    const prompt = `
      You are an expert copywriter and business consultant.
      The user is building a portfolio website for a business named "${businessName}".

      Please generate the following information in strict JSON format:
      {
        "tagline": "A short, catchy, professional 3-7 word slogan.",
        "description": "A 2-3 sentence professional About Us description.",
        "services": ["Service 1", "Service 2", "Service 3"]
      }

      Respond ONLY with the raw JSON. Do not include markdown formatting or extra text.
    `;

    const openai = createOpenAIClient();
    const completion = await openai.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: process.env.OPENAI_MODEL || process.env.AI_MODEL || 'gpt-4o-mini',
      response_format: { type: 'json_object' },
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) throw new Error('No content returned');

    res.json(JSON.parse(content) as unknown);
  } catch (error) {
    console.error('AI Generation Error:', error);
    res.status(500).json({ error: getErrorMessage(error, 'Failed to generate content') });
  }
});

app.post('/api/generate-site', async (req, res) => {
  try {
    const entitlements = getEntitlements(req);

    if (!entitlements.features[FEATURE_KEYS.aiCopyGeneration]) {
      return res.status(403).json({ error: 'Prompt-to-website generation requires a Pro or Premium license' });
    }

    const body = req.body as { prompt?: unknown };
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';

    if (prompt.length < 12) {
      return res.status(400).json({ error: 'Prompt must describe the website in at least 12 characters' });
    }

    const siteProject = await generateSite(prompt);
    res.json(siteProject);
  } catch (error) {
    console.error('AI Site Generation Error:', error);
    res.status(500).json({ error: getErrorMessage(error, 'Failed to generate website') });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Using AI Provider: ${process.env.AI_PROVIDER || (process.env.GEMINI_API_KEY ? 'gemini' : 'openai')}`);
});
