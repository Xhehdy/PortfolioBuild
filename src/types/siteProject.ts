import type { BusinessData } from '@/store/usePortfolioStore';
import type { TemplateId } from '@/templates/registry';

export type SiteSectionType = 'hero' | 'about' | 'services' | 'portfolio' | 'testimonials' | 'contact';

export type SiteSection = {
  type: SiteSectionType;
  heading: string;
  body: string;
  items: string[];
};

export type SiteTheme = {
  color: string;
  fontMood: 'classic' | 'modern' | 'minimal' | 'creative';
  layoutStyle: 'classic' | 'modern' | 'minimal' | 'creative';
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

export const siteProjectToBusinessData = (siteProject: SiteProject): BusinessData => ({
  businessName: siteProject.businessName,
  tagline: siteProject.tagline,
  description: siteProject.description,
  services: siteProject.services,
  email: siteProject.email,
  phone: siteProject.phone,
  location: siteProject.location,
  socialLinks: siteProject.socialLinks,
  themeColor: siteProject.theme.color,
});
