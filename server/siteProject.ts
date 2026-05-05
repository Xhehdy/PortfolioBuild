export type ClientTier = 'basic' | 'pro' | 'premium';
export type TemplateId = 'classic' | 'modern' | 'minimal' | 'creative';
export type SiteSectionType = 'hero' | 'about' | 'services' | 'portfolio' | 'testimonials' | 'contact';

export type SiteSection = {
  type: SiteSectionType;
  heading: string;
  body: string;
  items: string[];
};

export type SiteTheme = {
  color: string;
  fontMood: TemplateId;
  layoutStyle: TemplateId;
};

export type SiteProject = {
  businessName: string;
  tagline: string;
  description: string;
  services: string[];
  email: string;
  phone: string;
  location: string;
  socialLinks: string[];
  templateId: TemplateId;
  theme: SiteTheme;
  sections: SiteSection[];
};

const TEMPLATE_IDS: TemplateId[] = ['classic', 'modern', 'minimal', 'creative'];
const SECTION_TYPES: SiteSectionType[] = ['hero', 'about', 'services', 'portfolio', 'testimonials', 'contact'];
const HEX_COLOR_PATTERN = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
};

const cleanString = (value: unknown, fallback: string, maxLength = 240) => {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim().replace(/\s+/g, ' ');
  return trimmed ? trimmed.slice(0, maxLength) : fallback;
};

const cleanStringArray = (value: unknown, fallback: string[], maxItems = 8) => {
  if (!Array.isArray(value)) return fallback;

  const cleaned = value
    .map((item) => cleanString(item, '', 120))
    .filter(Boolean)
    .slice(0, maxItems);

  return cleaned.length ? cleaned : fallback;
};

const cleanTemplateId = (value: unknown, fallback: TemplateId): TemplateId => {
  return typeof value === 'string' && TEMPLATE_IDS.includes(value as TemplateId)
    ? value as TemplateId
    : fallback;
};

const cleanSectionType = (value: unknown, fallback: SiteSectionType): SiteSectionType => {
  return typeof value === 'string' && SECTION_TYPES.includes(value as SiteSectionType)
    ? value as SiteSectionType
    : fallback;
};

const createFallbackBusinessName = (prompt: string) => {
  const words = prompt
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 4)
    .join(' ');

  return words || 'New Portfolio';
};

export const createFallbackSiteProject = (prompt: string): SiteProject => {
  const businessName = createFallbackBusinessName(prompt);

  return {
    businessName,
    tagline: 'A polished digital presence built to stand out.',
    description: 'A professional portfolio website generated from your prompt. Update the details, services, and contact information before publishing.',
    services: ['Brand Story', 'Professional Services', 'Client Experience'],
    email: 'email@example.com',
    phone: '+234 000 000 0000',
    location: 'Lagos, Nigeria',
    socialLinks: [],
    templateId: 'modern',
    theme: {
      color: '#6366f1',
      fontMood: 'modern',
      layoutStyle: 'modern',
    },
    sections: [
      {
        type: 'hero',
        heading: businessName,
        body: 'A confident first impression for your audience.',
        items: [],
      },
      {
        type: 'services',
        heading: 'Services',
        body: 'Clear offers visitors can understand quickly.',
        items: ['Brand Story', 'Professional Services', 'Client Experience'],
      },
      {
        type: 'contact',
        heading: 'Contact',
        body: 'Make it easy for interested clients to reach you.',
        items: [],
      },
    ],
  };
};

export const normalizeSiteProject = (value: unknown, prompt: string): SiteProject => {
  const fallback = createFallbackSiteProject(prompt);

  if (!isRecord(value)) {
    return fallback;
  }

  const theme = isRecord(value.theme) ? value.theme : {};
  const templateId = cleanTemplateId(value.templateId, fallback.templateId);
  const color = cleanString(theme.color, fallback.theme.color, 24);
  const sections = Array.isArray(value.sections)
    ? value.sections
      .filter(isRecord)
      .slice(0, 8)
      .map((section, index) => ({
        type: cleanSectionType(section.type, index === 0 ? 'hero' : 'about'),
        heading: cleanString(section.heading, fallback.sections[Math.min(index, fallback.sections.length - 1)]?.heading || 'Section', 120),
        body: cleanString(section.body, fallback.sections[Math.min(index, fallback.sections.length - 1)]?.body || '', 500),
        items: cleanStringArray(section.items, [], 8),
      }))
    : fallback.sections;

  return {
    businessName: cleanString(value.businessName, fallback.businessName, 120),
    tagline: cleanString(value.tagline, fallback.tagline, 160),
    description: cleanString(value.description, fallback.description, 600),
    services: cleanStringArray(value.services, fallback.services, 8),
    email: cleanString(value.email, fallback.email, 120),
    phone: cleanString(value.phone, fallback.phone, 80),
    location: cleanString(value.location, fallback.location, 120),
    socialLinks: cleanStringArray(value.socialLinks, fallback.socialLinks, 6),
    templateId,
    theme: {
      color: HEX_COLOR_PATTERN.test(color) ? color : fallback.theme.color,
      fontMood: cleanTemplateId(theme.fontMood, templateId),
      layoutStyle: cleanTemplateId(theme.layoutStyle, templateId),
    },
    sections: sections.length ? sections : fallback.sections,
  };
};
