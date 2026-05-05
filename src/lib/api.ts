import { DEFAULT_ENTITLEMENTS, normalizeEntitlements } from '@/config/features';
import type { ClientEntitlements } from '@/config/features';
import type { SiteProject } from '@/types/siteProject';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
const CLIENT_LICENSE_KEY = import.meta.env.VITE_CLIENT_LICENSE_KEY || '';

export type GeneratedPortfolioCopy = {
  tagline?: string;
  description?: string;
  services?: string[];
};

export const fetchEntitlements = async (): Promise<ClientEntitlements> => {
  if (!CLIENT_LICENSE_KEY) {
    return DEFAULT_ENTITLEMENTS;
  }

  try {
    const response = await fetch(`${API_URL}/api/entitlements`, {
      headers: {
        'x-client-license': CLIENT_LICENSE_KEY,
      },
    });

    if (!response.ok) {
      return DEFAULT_ENTITLEMENTS;
    }

    return normalizeEntitlements(await response.json());
  } catch {
    return DEFAULT_ENTITLEMENTS;
  }
};

export const generatePortfolioCopy = async (businessName: string): Promise<GeneratedPortfolioCopy> => {
  const response = await fetch(`${API_URL}/api/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-client-license': CLIENT_LICENSE_KEY,
    },
    body: JSON.stringify({ businessName }),
  });

  if (!response.ok) {
    throw new Error('Failed to generate content');
  }

  return response.json();
};

export const generateSiteProject = async (prompt: string): Promise<SiteProject> => {
  const response = await fetch(`${API_URL}/api/generate-site`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-client-license': CLIENT_LICENSE_KEY,
    },
    body: JSON.stringify({ prompt }),
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(payload?.error || 'Failed to generate website');
  }

  return response.json();
};
