import { create } from 'zustand';
import { DEFAULT_ENTITLEMENTS, featureIsEnabled, type ClientEntitlements, type FeatureKey } from '@/config/features';
import { fetchEntitlements } from '@/lib/api';
import type { TemplateId } from '@/templates/registry';

export type BusinessData = {
  businessName: string;
  tagline: string;
  description: string;
  services: string[];
  email: string;
  phone: string;
  location: string;
  socialLinks: string[];
  themeColor: string;
};

type PortfolioStore = {
  data: BusinessData;
  activeTemplate: TemplateId;
  entitlements: ClientEntitlements;
  isEntitlementsLoading: boolean;
  entitlementError: string | null;
  updateData: (newData: Partial<BusinessData>) => void;
  replaceServices: (services: string[]) => void;
  addService: (service: string) => void;
  removeService: (index: number) => void;
  setActiveTemplate: (templateId: TemplateId) => void;
  loadEntitlements: () => Promise<void>;
  canUseFeature: (feature: FeatureKey) => boolean;
};

export const usePortfolioStore = create<PortfolioStore>((set, get) => ({
  data: {
    businessName: '',
    tagline: '',
    description: '',
    services: [],
    email: '',
    phone: '',
    location: '',
    socialLinks: [],
    themeColor: '#6366f1',
  },
  activeTemplate: 'classic',
  entitlements: DEFAULT_ENTITLEMENTS,
  isEntitlementsLoading: false,
  entitlementError: null,
  updateData: (newData) => set((state) => ({ data: { ...state.data, ...newData } })),
  replaceServices: (services) => set((state) => ({
    data: { ...state.data, services },
  })),
  addService: (service) => set((state) => ({ 
    data: { ...state.data, services: [...state.data.services, service] } 
  })),
  removeService: (index) => set((state) => ({ 
    data: { ...state.data, services: state.data.services.filter((_, i) => i !== index) } 
  })),
  setActiveTemplate: (templateId) => set({ activeTemplate: templateId }),
  loadEntitlements: async () => {
    set({ isEntitlementsLoading: true, entitlementError: null });

    try {
      const entitlements = await fetchEntitlements();
      set({ entitlements, isEntitlementsLoading: false });
    } catch (error) {
      set({
        entitlements: DEFAULT_ENTITLEMENTS,
        isEntitlementsLoading: false,
        entitlementError: error instanceof Error ? error.message : 'Unable to load feature access',
      });
    }
  },
  canUseFeature: (feature) => featureIsEnabled(get().entitlements, feature),
}));
