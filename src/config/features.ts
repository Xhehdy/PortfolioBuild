export type ClientTier = 'basic' | 'pro' | 'premium';

export const FEATURE_KEYS = {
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

export type FeatureKey = typeof FEATURE_KEYS[keyof typeof FEATURE_KEYS];

export type EntitlementSource = 'frontend-default' | 'server';

export type LicenseStatus = 'basic' | 'verified' | 'missing' | 'invalid' | 'expired' | 'offline';

export type ClientEntitlements = {
  tier: ClientTier;
  source: EntitlementSource;
  licenseStatus: LicenseStatus;
  issuedTo?: string;
  upgradeUrl?: string;
  features: Record<FeatureKey, boolean>;
};

export const TIER_FEATURES: Record<ClientTier, Record<FeatureKey, boolean>> = {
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

export const DEFAULT_ENTITLEMENTS: ClientEntitlements = {
  tier: 'basic',
  source: 'frontend-default',
  licenseStatus: 'offline',
  features: TIER_FEATURES.basic,
};

const CLIENT_TIERS: ClientTier[] = ['basic', 'pro', 'premium'];

export const isClientTier = (value: unknown): value is ClientTier => {
  return typeof value === 'string' && CLIENT_TIERS.includes(value as ClientTier);
};

export const createEntitlements = (
  tier: ClientTier,
  source: EntitlementSource,
  licenseStatus: LicenseStatus,
  overrides: Partial<Record<FeatureKey, boolean>> = {},
  issuedTo?: string,
  upgradeUrl?: string,
): ClientEntitlements => ({
  tier,
  source,
  licenseStatus,
  issuedTo,
  upgradeUrl,
  features: {
    ...TIER_FEATURES[tier],
    ...overrides,
  },
});

export const normalizeEntitlements = (value: unknown): ClientEntitlements => {
  if (!value || typeof value !== 'object') {
    return DEFAULT_ENTITLEMENTS;
  }

  const payload = value as Partial<ClientEntitlements>;
  const tier = isClientTier(payload.tier) ? payload.tier : 'basic';
  const status = payload.licenseStatus || (tier === 'basic' ? 'basic' : 'invalid');
  const serverFeatures = payload.features && typeof payload.features === 'object' ? payload.features : {};

  return createEntitlements(
    tier,
    'server',
    status,
    serverFeatures,
    payload.issuedTo,
    payload.upgradeUrl,
  );
};

export const featureIsEnabled = (entitlements: ClientEntitlements, feature: FeatureKey) => {
  return Boolean(entitlements.features[feature]);
};
