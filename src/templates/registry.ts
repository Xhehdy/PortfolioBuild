import { FEATURE_KEYS, type FeatureKey } from '@/config/features';
import type { BusinessData } from '@/store/usePortfolioStore';
import { ClassicTemplate } from './ClassicTemplate';
import { ModernTemplate } from './ModernTemplate';
import { MinimalTemplate } from './MinimalTemplate';
import { CreativeTemplate } from './CreativeTemplate';

export type TemplateId = 'classic' | 'modern' | 'minimal' | 'creative';

export type PortfolioTemplate = {
  id: TemplateId;
  name: string;
  description: string;
  gate: FeatureKey;
  tier: 'Basic' | 'Pro';
  render: (data: BusinessData) => string;
};

export const portfolioTemplates: PortfolioTemplate[] = [
  {
    id: 'classic',
    name: 'Classic Professional',
    description: 'Serif fonts, traditional feel',
    gate: FEATURE_KEYS.templateClassic,
    tier: 'Basic',
    render: ClassicTemplate,
  },
  {
    id: 'modern',
    name: 'Modern Tech',
    description: 'Dynamic, bold, and scalable',
    gate: FEATURE_KEYS.templateModern,
    tier: 'Basic',
    render: ModernTemplate,
  },
  {
    id: 'minimal',
    name: 'Ultra Minimal',
    description: 'High whitespace, focus on text',
    gate: FEATURE_KEYS.templateMinimal,
    tier: 'Basic',
    render: MinimalTemplate,
  },
  {
    id: 'creative',
    name: 'Creative Premium',
    description: 'Expressive layout for standout brands',
    gate: FEATURE_KEYS.templateCreative,
    tier: 'Pro',
    render: CreativeTemplate,
  },
];

export const getTemplateById = (templateId: string) => {
  return portfolioTemplates.find((template) => template.id === templateId) || portfolioTemplates[0];
};
