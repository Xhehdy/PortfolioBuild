import { create } from 'zustand';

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
  activeTemplate: string;
  featureFlags: {
    enableProTemplates: boolean;
    enableAIFeatures: boolean;
    enableExport: boolean;
  };
  updateData: (newData: Partial<BusinessData>) => void;
  addService: (service: string) => void;
  removeService: (index: number) => void;
  setActiveTemplate: (templateId: string) => void;
};

export const usePortfolioStore = create<PortfolioStore>((set) => ({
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
  featureFlags: {
    enableProTemplates: import.meta.env.VITE_ENABLE_PRO_TEMPLATES === 'true',
    enableAIFeatures: import.meta.env.VITE_ENABLE_AI_FEATURES === 'true',
    enableExport: import.meta.env.VITE_ENABLE_EXPORT === 'true',
  },
  updateData: (newData) => set((state) => ({ data: { ...state.data, ...newData } })),
  addService: (service) => set((state) => ({ 
    data: { ...state.data, services: [...state.data.services, service] } 
  })),
  removeService: (index) => set((state) => ({ 
    data: { ...state.data, services: state.data.services.filter((_, i) => i !== index) } 
  })),
  setActiveTemplate: (templateId) => set({ activeTemplate: templateId }),
}));
