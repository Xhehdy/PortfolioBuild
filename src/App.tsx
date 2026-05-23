import { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Briefcase,
  Check,
  CirclePlus,
  Code2,
  Copy,
  Download,
  Eye,
  FileCode2,
  Globe,
  Layout,
  Maximize2,
  Mic,
  Minimize2,
  Monitor,
  PanelRight,
  RefreshCw,
  Send,
  Settings,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Tablet,
  UploadCloud,
  Wand2,
  X,
} from 'lucide-react';
import { FEATURE_KEYS, featureIsEnabled, type FeatureKey } from '@/config/features';
import { generatePortfolioCopy, generateSiteProject } from '@/lib/api';
import { siteProjectToBusinessData } from '@/types/siteProject';
import { usePortfolioStore, type BusinessData } from '@/store/usePortfolioStore';
import PortfolioPreview from '@/components/PortfolioPreview';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { getTemplateById, portfolioTemplates, type TemplateId } from '@/templates/registry';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

type PreviewDevice = 'desktop' | 'tablet' | 'mobile';
type WorkspaceTab = 'preview' | 'code';
type DrawerMode = 'share' | 'settings' | null;
type SharePayload = {
  data?: Partial<BusinessData>;
  activeTemplate?: TemplateId;
};

const DEFAULT_SITE_PROMPT = 'Build a portfolio website for a makeup artist in Lagos with a polished, clean, trustworthy style.';
const PUBLIC_SHARE_ORIGIN = import.meta.env.VITE_PUBLIC_SHARE_ORIGIN || '';
const WEBSITE_SHARE_PATH = '/website';

const deviceControls: Array<{ id: PreviewDevice; label: string; width: string; icon: typeof Monitor }> = [
  { id: 'desktop', label: 'Laptop', width: '1180px', icon: Monitor },
  { id: 'tablet', label: 'Tablet', width: '760px', icon: Tablet },
  { id: 'mobile', label: 'Phone', width: '390px', icon: Smartphone },
];

const createExportName = (businessName: string) => {
  const slug = businessName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  return slug || 'portfolio';
};

const encodeSharePayload = (payload: unknown) => {
  return btoa(encodeURIComponent(JSON.stringify(payload)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
};

const decodeSharePayload = (value: string) => {
  const normalized = value.replaceAll('-', '+').replaceAll('_', '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  return JSON.parse(decodeURIComponent(atob(padded))) as SharePayload;
};

const extractSharePayload = () => {
  if (typeof window === 'undefined') return null;

  const match = window.location.hash.match(/(?:^#|[&])(site|project)=([^&]+)/);
  if (!match) return null;

  return {
    mode: match[1] as 'site' | 'project',
    payload: decodeSharePayload(match[2]),
  };
};

const splitHtmlForZip = (html: string) => {
  const stylePattern = /<style>([\s\S]*?)<\/style>/i;
  const match = html.match(stylePattern);

  if (!match?.[1]) {
    return { html, css: '' };
  }

  return {
    html: html.replace(stylePattern, '<link rel="stylesheet" href="./styles.css">'),
    css: match[1].trim(),
  };
};

const titleCase = (value: string) => {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1).toLowerCase()}`)
    .join(' ');
};

const inferBusinessName = (prompt: string) => {
  const match = prompt.match(/(?:for|about)\s+(?:a|an|the)?\s*([^,.]+)/i);
  const rawName = match?.[1] || prompt;
  const cleaned = rawName
    .replace(/\b(in|with|that|who|for|website|portfolio|business)\b.*$/i, '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim();

  return titleCase(cleaned || 'New Portfolio');
};

const createLocalSiteDraft = (prompt: string) => {
  const businessName = inferBusinessName(prompt);
  const lowerPrompt = prompt.toLowerCase();
  const isBeauty = /makeup|beauty|salon|hair|lash|skin/.test(lowerPrompt);
  const isTech = /developer|software|tech|web|app|designer|studio/.test(lowerPrompt);
  const isFood = /food|restaurant|chef|catering|bakery/.test(lowerPrompt);

  const services = isBeauty
    ? ['Bridal Makeup', 'Photoshoot Glam', 'Beauty Consultation']
    : isTech
      ? ['Website Design', 'Product Strategy', 'Brand Systems']
      : isFood
        ? ['Private Catering', 'Event Menus', 'Custom Orders']
        : ['Creative Direction', 'Client Services', 'Project Delivery'];

  const themeColor = isBeauty ? '#d9468f' : isFood ? '#d97706' : isTech ? '#2563eb' : '#6366f1';

  return {
    businessName,
    tagline: 'A polished digital presence built to stand out.',
    description: `${businessName} helps customers create a confident first impression with clear services, thoughtful presentation, and a professional online presence.`,
    services,
    email: 'hello@example.com',
    phone: '+234 000 000 0000',
    location: lowerPrompt.includes('lagos') ? 'Lagos, Nigeria' : 'Nigeria',
    themeColor,
  };
};

function App() {
  const {
    data,
    activeTemplate,
    entitlements,
    isEntitlementsLoading,
    updateData,
    replaceServices,
    addService,
    removeService,
    setActiveTemplate,
    loadEntitlements,
  } = usePortfolioStore();

  const [newService, setNewService] = useState('');
  const [isGeneratingCopy, setIsGeneratingCopy] = useState(false);
  const [isGeneratingSite, setIsGeneratingSite] = useState(false);
  const [sitePrompt, setSitePrompt] = useState(DEFAULT_SITE_PROMPT);
  const [siteGenerationError, setSiteGenerationError] = useState<string | null>(null);
  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>('desktop');
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('preview');
  const [copiedCode, setCopiedCode] = useState(false);
  const [sharedLink, setSharedLink] = useState(false);
  const [drawerMode, setDrawerMode] = useState<DrawerMode>(null);
  const [isWorkspaceFullscreen, setIsWorkspaceFullscreen] = useState(false);

  const canUseFeature = (feature: FeatureKey) => featureIsEnabled(entitlements, feature);
  const aiEnabled = canUseFeature(FEATURE_KEYS.aiCopyGeneration);
  const [sharedProjectFromUrl, setSharedProjectFromUrl] = useState(() => extractSharePayload());
  const templatesWithAccess = useMemo(() => (
    portfolioTemplates.map((template) => ({
      ...template,
      enabled: featureIsEnabled(entitlements, template.gate),
    }))
  ), [entitlements]);
  const visibleTemplates = templatesWithAccess.filter((template) => template.enabled);
  const activeTemplateLabel = portfolioTemplates.find((template) => template.id === activeTemplate)?.name || activeTemplate;
  const generatedHtml = useMemo(() => getTemplateById(activeTemplate).render(data), [activeTemplate, data]);
  const exportName = createExportName(data.businessName);
  const activeDevice = deviceControls.find((device) => device.id === previewDevice) || deviceControls[0];
  const shareUrl = useMemo(() => {
    const origin = (PUBLIC_SHARE_ORIGIN || window.location.origin).replace(/\/$/, '');
    const payload = encodeSharePayload({ data, activeTemplate });

    return `${origin}${WEBSITE_SHARE_PATH}#site=${payload}`;
  }, [activeTemplate, data]);
  const isLocalShareLink = /\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:|\/)/.test(shareUrl);
  const isShareView = sharedProjectFromUrl?.mode === 'site';

  useEffect(() => {
    loadEntitlements();
  }, [loadEntitlements]);

  useEffect(() => {
    const syncSharePayload = () => setSharedProjectFromUrl(extractSharePayload());

    window.addEventListener('hashchange', syncSharePayload);
    return () => window.removeEventListener('hashchange', syncSharePayload);
  }, []);

  useEffect(() => {
    const shareProject = sharedProjectFromUrl;
    if (!shareProject) return;

    const decodedTemplate = shareProject.payload.activeTemplate;

    if (shareProject.payload.data) {
      updateData(shareProject.payload.data);
    }

    if (decodedTemplate && portfolioTemplates.some((template) => template.id === decodedTemplate)) {
      setActiveTemplate(decodedTemplate);
    }
  }, [setActiveTemplate, sharedProjectFromUrl, updateData]);

  useEffect(() => {
    const selectedTemplate = portfolioTemplates.find((template) => template.id === activeTemplate);

    if (selectedTemplate && !featureIsEnabled(entitlements, selectedTemplate.gate)) {
      setActiveTemplate('classic');
    }
  }, [activeTemplate, entitlements, setActiveTemplate]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    updateData({ [name]: value });
  };

  const handleAddService = () => {
    if (newService.trim()) {
      addService(newService.trim());
      setNewService('');
    }
  };

  const downloadPortfolio = async () => {
    if (canUseFeature(FEATURE_KEYS.exportZip)) {
      const zip = new JSZip();
      const { html, css } = splitHtmlForZip(generatedHtml);

      zip.file('index.html', html);
      if (css) zip.file('styles.css', css);
      zip.file('README.txt', 'Open index.html in a browser to view this exported portfolio.');

      const content = await zip.generateAsync({ type: 'blob' });
      saveAs(content, `${exportName}.zip`);
    } else if (canUseFeature(FEATURE_KEYS.exportHtml)) {
      const element = document.createElement('a');
      const file = new Blob([generatedHtml], { type: 'text/html' });
      element.href = URL.createObjectURL(file);
      element.download = `${exportName}.html`;
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
      URL.revokeObjectURL(element.href);
    }
  };

  const copyGeneratedCode = async () => {
    await navigator.clipboard.writeText(generatedHtml);
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1400);
  };

  const copyShareLink = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setSharedLink(true);
    window.setTimeout(() => setSharedLink(false), 1400);
  };

  const openShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${data.businessName || 'Portfolio'} website`,
          text: 'View this portfolio website.',
          url: shareUrl,
        });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }

    setDrawerMode('share');
  };

  const handleGenerateCopy = async () => {
    if (!data.businessName) {
      alert('Please enter a Business Name first.');
      return;
    }

    setIsGeneratingCopy(true);
    try {
      if (!canUseFeature(FEATURE_KEYS.aiCopyGeneration)) {
        const localDraft = createLocalSiteDraft(data.businessName);
        updateData({
          tagline: localDraft.tagline,
          description: localDraft.description,
        });
        replaceServices(localDraft.services);
        return;
      }

      const result = await generatePortfolioCopy(data.businessName);

      updateData({
        tagline: result.tagline || data.tagline,
        description: result.description || data.description,
      });

      if (result.services && Array.isArray(result.services)) {
        replaceServices(result.services);
      }
    } catch (error) {
      console.error(error);
      alert('Generation failed. Check your API keys and backend.');
    } finally {
      setIsGeneratingCopy(false);
    }
  };

  const handleGenerateSite = async () => {
    const prompt = sitePrompt.trim();

    if (!prompt) {
      setSiteGenerationError('Describe the website you want to build first.');
      return;
    }

    setIsGeneratingSite(true);
    setSiteGenerationError(null);

    try {
      if (!canUseFeature(FEATURE_KEYS.aiCopyGeneration)) {
        updateData(createLocalSiteDraft(prompt));
        setActiveTemplate('modern');
        setWorkspaceTab('preview');
        return;
      }

      const siteProject = await generateSiteProject(prompt);
      updateData(siteProjectToBusinessData(siteProject));

      const generatedTemplate = portfolioTemplates.find((template) => template.id === siteProject.templateId);
      if (generatedTemplate && canUseFeature(generatedTemplate.gate)) {
        setActiveTemplate(siteProject.templateId);
      }
      setWorkspaceTab('preview');
    } catch (error) {
      setSiteGenerationError(error instanceof Error ? error.message : 'Unable to generate the website draft.');
    } finally {
      setIsGeneratingSite(false);
    }
  };

  if (isShareView) {
    return (
      <div className="h-screen w-screen bg-white">
        <iframe
          title={`${data.businessName || 'Portfolio'} website`}
          srcDoc={generatedHtml}
          sandbox=""
          referrerPolicy="no-referrer"
          className="h-full w-full border-none bg-white"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f6f3] text-[#202124] antialiased">
      <div className="flex h-screen flex-col overflow-hidden border border-[#d6d7d2] bg-[#fbfbfa] shadow-[0_24px_100px_rgba(15,23,42,0.10)]">
        <div className="flex h-12 items-center justify-center border-b border-[#dedfda] bg-white/95 px-5 text-sm font-medium text-[#555a62]">
          Create, preview, inspect, and export a complete portfolio website from one polished workspace.
        </div>

        <header className="grid h-[72px] grid-cols-[1fr_auto_1fr] items-center border-b border-[#d9dad5] bg-[#fbfbfa] px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 items-center gap-3 rounded-2xl border border-[#d9dad5] bg-white px-4 text-sm font-semibold text-[#303238] shadow-sm">
              <Sparkles className="h-4 w-4 text-[#4169ff]" />
              PortfolioBuild
            </div>
            <Badge variant="outline" className="hidden rounded-full border-[#cfd8d3] bg-white px-3 py-1 text-[#3f5950] md:inline-flex">
              <ShieldCheck className="mr-1 h-3.5 w-3.5 text-emerald-600" />
              Ready to export
            </Badge>
          </div>

          <div className="text-center">
            <h1 className="text-[15px] font-bold text-[#24262c]">PortfolioBuild Studio</h1>
            <p className="mt-0.5 text-[11px] font-medium text-[#747982]">{activeTemplateLabel} · {exportName}.html</p>
          </div>

          <div className="flex items-center justify-end gap-2">
            {aiEnabled && (
              <Button variant="ghost" onClick={handleGenerateSite} className="hidden h-10 rounded-2xl px-3 text-[#343840] hover:bg-[#efefec] lg:inline-flex">
                <RefreshCw className="h-4 w-4" />
                Remix
              </Button>
            )}
            <Button variant="outline" onClick={openShare} className="h-10 rounded-2xl border-[#cfd0cb] bg-white px-4 text-[#303238] shadow-sm hover:bg-[#f7f7f4]">
              <Share2 className="h-4 w-4" />
              Share
            </Button>
            <Button onClick={downloadPortfolio} className="h-10 rounded-2xl bg-[#202124] px-4 text-white shadow-sm hover:bg-black">
              <UploadCloud className="h-4 w-4" />
              Publish
            </Button>
            <Button variant="ghost" onClick={() => setDrawerMode('settings')} size="icon" className="h-10 w-10 rounded-2xl text-[#343840] hover:bg-[#efefec]">
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-[minmax(360px,42%)_1fr] bg-[#fbfbfa]">
          <aside className="flex min-h-0 flex-col border-r border-[#d9dad5] bg-[#fbfbfa]">
            <div className="flex h-16 items-center justify-between border-b border-[#e4e4df] px-5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#eef3ff] text-[#3b6ff6]">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#303238]">{aiEnabled ? 'Builder Assistant' : 'Project Editor'}</p>
                  <p className="text-xs font-medium text-[#7d838d]">{aiEnabled ? 'Chat, edit fields, then export' : 'Edit fields, preview, then export'}</p>
                </div>
              </div>
              {aiEnabled && (
                <Button variant="ghost" onClick={handleGenerateSite} size="icon" className="h-9 w-9 rounded-xl hover:bg-[#efefec]">
                  <CirclePlus className="h-4 w-4" />
                </Button>
              )}
            </div>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
              {aiEnabled ? (
                <>
                  <div className="space-y-3">
                    <div className="max-w-[88%] rounded-[26px] border border-[#e1e2dd] bg-white p-5 shadow-[0_18px_55px_rgba(15,23,42,0.05)]">
                      <div className="mb-4 flex items-center gap-2 text-xs font-semibold text-[#68707a]">
                        <BadgeCheck className="h-4 w-4 text-[#3b6ff6]" />
                        Studio draft · Live workspace
                      </div>
                      <div className="space-y-4 text-[15px] leading-7 text-[#30343a]">
                        <p>I can draft a portfolio website from your prompt, then you can edit the content and inspect the final HTML.</p>
                        <ol className="list-decimal space-y-3 pl-5">
                          <li><strong>Preview:</strong> see the site in an isolated canvas.</li>
                          <li><strong>Code:</strong> inspect or copy the exported HTML.</li>
                          <li><strong>Resize:</strong> switch laptop, tablet, and phone widths.</li>
                        </ol>
                      </div>
                    </div>

                    <div className="ml-auto max-w-[86%] rounded-[24px] bg-[#202124] p-4 text-sm leading-6 text-white shadow-[0_16px_45px_rgba(15,23,42,0.18)]">
                      {sitePrompt}
                    </div>
                  </div>

                  <div className="rounded-[26px] border border-[#e1e2dd] bg-white p-4 shadow-[0_18px_55px_rgba(15,23,42,0.04)]">
                    <div className="mb-3 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-[#303238]">Prompt-to-website</p>
                        <p className="text-xs font-medium text-[#7d838d]">Describe the website and generate a clean first draft</p>
                      </div>
                      <Badge variant="outline" className="rounded-full border-emerald-200 bg-emerald-50 text-emerald-700">
                        <Sparkles className="mr-1 h-3 w-3" /> Studio
                      </Badge>
                    </div>
                    <textarea
                      value={sitePrompt}
                      onChange={(event) => setSitePrompt(event.target.value)}
                      disabled={isGeneratingSite}
                      className="min-h-28 w-full resize-none rounded-[20px] border border-[#d6d7d2] bg-[#fbfbfa] px-4 py-3 text-sm text-[#303238] outline-none transition placeholder:text-[#8d929a] focus:border-[#8ba7ff] focus:ring-4 focus:ring-[#dfe8ff] disabled:opacity-65"
                    />
                    {siteGenerationError && <p className="mt-3 text-xs font-medium text-rose-600">{siteGenerationError}</p>}
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <Button onClick={handleGenerateSite} disabled={isGeneratingSite} className="h-10 rounded-2xl bg-[#202124] text-white hover:bg-black disabled:opacity-50">
                        <Wand2 className={`h-4 w-4 ${isGeneratingSite ? 'animate-pulse' : ''}`} />
                        {isGeneratingSite ? 'Building...' : 'Build site'}
                      </Button>
                      <Button variant="outline" onClick={handleGenerateCopy} disabled={isGeneratingCopy || !data.businessName} className="h-10 rounded-2xl border-[#cfd0cb] bg-white hover:bg-[#f7f7f4] disabled:opacity-50">
                        {isGeneratingCopy ? 'Writing...' : 'Copy only'}
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="rounded-[26px] border border-[#e1e2dd] bg-white p-4 shadow-[0_18px_55px_rgba(15,23,42,0.04)]">
                  <p className="text-sm font-bold text-[#303238]">Manual workspace</p>
                  <p className="mt-2 text-sm leading-6 text-[#5e6470]">
                    AI drafting is not available on this plan. Fill in the project fields below, adjust the template, preview the result, and export when you are ready.
                  </p>
                </div>
              )}

              <Accordion type="multiple" defaultValue={['business', 'templates']} className="space-y-3">
                <AccordionItem value="business" className="rounded-[24px] border border-[#e1e2dd] bg-white px-4 shadow-[0_18px_55px_rgba(15,23,42,0.04)]">
                  <AccordionTrigger className="hover:no-underline">
                    <span className="flex items-center gap-2 text-sm font-bold text-[#303238]"><Briefcase className="h-4 w-4" /> Project fields</span>
                  </AccordionTrigger>
                  <AccordionContent className="space-y-4 pb-5">
                    <div className="grid gap-3">
                      <Label className="text-xs font-semibold text-[#68707a]">Business Name</Label>
                      <Input name="businessName" value={data.businessName} onChange={handleInputChange} placeholder="e.g. Beniah Solutions" className="rounded-2xl border-[#d6d7d2] bg-[#fbfbfa]" />
                    </div>
                    <div className="grid gap-3">
                      <Label className="text-xs font-semibold text-[#68707a]">Tagline</Label>
                      <Input name="tagline" value={data.tagline} onChange={handleInputChange} placeholder="Your professional mission" className="rounded-2xl border-[#d6d7d2] bg-[#fbfbfa]" />
                    </div>
                    <div className="grid gap-3">
                      <Label className="text-xs font-semibold text-[#68707a]">Description</Label>
                      <textarea name="description" value={data.description} onChange={handleInputChange} placeholder="Describe the business, services, and value." className="min-h-24 rounded-2xl border border-[#d6d7d2] bg-[#fbfbfa] px-3 py-2 text-sm outline-none focus:border-[#8ba7ff] focus:ring-4 focus:ring-[#dfe8ff]" />
                    </div>
                    <div className="grid gap-3">
                      <Label className="text-xs font-semibold text-[#68707a]">Contact</Label>
                      <div className="grid gap-2">
                        <Input name="email" value={data.email} onChange={handleInputChange} placeholder="Email" className="rounded-2xl border-[#d6d7d2] bg-[#fbfbfa]" />
                        <Input name="phone" value={data.phone} onChange={handleInputChange} placeholder="Phone" className="rounded-2xl border-[#d6d7d2] bg-[#fbfbfa]" />
                        <Input name="location" value={data.location} onChange={handleInputChange} placeholder="Location" className="rounded-2xl border-[#d6d7d2] bg-[#fbfbfa]" />
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="services" className="rounded-[24px] border border-[#e1e2dd] bg-white px-4 shadow-[0_18px_55px_rgba(15,23,42,0.04)]">
                  <AccordionTrigger className="hover:no-underline">
                    <span className="flex items-center gap-2 text-sm font-bold text-[#303238]"><PanelRight className="h-4 w-4" /> Services</span>
                  </AccordionTrigger>
                  <AccordionContent className="space-y-4 pb-5">
                    <div className="flex gap-2">
                      <Input value={newService} onChange={(e) => setNewService(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddService()} placeholder="Add service..." className="rounded-2xl border-[#d6d7d2] bg-[#fbfbfa]" />
                      <Button size="icon" onClick={handleAddService} className="rounded-2xl bg-[#202124] text-white hover:bg-black">
                        <CirclePlus className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {data.services.map((service, index) => (
                        <Badge key={`${service}-${index}`} variant="secondary" className="rounded-full bg-[#eef0f2] px-3 py-1 text-[#303238]">
                          {service}
                          <button type="button" onClick={() => removeService(index)} className="ml-1 rounded-full p-0.5 hover:bg-white">
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="templates" className="rounded-[24px] border border-[#e1e2dd] bg-white px-4 shadow-[0_18px_55px_rgba(15,23,42,0.04)]">
                  <AccordionTrigger className="hover:no-underline">
                    <span className="flex items-center gap-2 text-sm font-bold text-[#303238]"><Layout className="h-4 w-4" /> Templates</span>
                  </AccordionTrigger>
                  <AccordionContent className="space-y-2 pb-5">
                    {visibleTemplates.map((template) => (
                      <button
                        key={template.id}
                        type="button"
                        onClick={() => setActiveTemplate(template.id)}
                        className={`w-full rounded-[18px] border px-4 py-3 text-left transition ${
                          activeTemplate === template.id
                            ? 'border-[#202124] bg-[#202124] text-white'
                            : 'border-[#d6d7d2] bg-[#fbfbfa] text-[#303238] hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm font-semibold">{template.name}</span>
                          {activeTemplate === template.id && <Check className="h-3.5 w-3.5" />}
                        </div>
                        <p className={`mt-1 text-xs ${activeTemplate === template.id ? 'text-white/70' : 'text-[#747982]'}`}>{template.description}</p>
                      </button>
                    ))}
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            {aiEnabled && (
              <div className="border-t border-[#d9dad5] bg-white/85 p-4">
                <div className="rounded-[24px] border border-[#d6d7d2] bg-white p-3 shadow-sm">
                  <textarea value={sitePrompt} onChange={(event) => setSitePrompt(event.target.value)} placeholder="Make changes, add new features, ask for anything" className="min-h-16 w-full resize-none border-none bg-transparent text-sm text-[#303238] outline-none placeholder:text-[#8d929a]" />
                  <div className="flex items-center justify-end gap-2">
                    <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-[#5f6670] hover:bg-[#f0f2f4]"><Mic className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-[#5f6670] hover:bg-[#f0f2f4]"><CirclePlus className="h-4 w-4" /></Button>
                    <Button onClick={handleGenerateSite} disabled={isGeneratingSite} size="icon" className="h-9 w-9 rounded-full bg-[#202124] text-white hover:bg-black disabled:bg-[#d8dadd]"><Send className="h-4 w-4" /></Button>
                  </div>
                </div>
              </div>
            )}
          </aside>

          <main className={`flex min-w-0 flex-col bg-white ${isWorkspaceFullscreen ? 'fixed inset-4 z-50 rounded-[32px] border border-[#d6d7d2] shadow-[0_30px_100px_rgba(0,0,0,0.22)]' : ''}`}>
            <div className="flex h-16 items-center justify-between border-b border-[#dedfda] px-4">
              <Tabs value={workspaceTab} onValueChange={(value) => setWorkspaceTab(value as WorkspaceTab)} className="w-auto">
                <TabsList className="h-11 rounded-2xl border border-[#cfd0cb] bg-[#f1f2ee] p-1 shadow-sm">
                  <TabsTrigger value="preview" className="h-9 rounded-xl px-4 text-sm font-semibold text-[#555a62] data-[state=active]:bg-[#202124] data-[state=active]:text-white data-[state=active]:shadow-sm">
                    <Eye className="mr-2 h-4 w-4" /> Preview
                  </TabsTrigger>
                  <TabsTrigger value="code" className="h-9 rounded-xl px-4 text-sm font-semibold text-[#555a62] data-[state=active]:bg-[#202124] data-[state=active]:text-white data-[state=active]:shadow-sm">
                    <Code2 className="mr-2 h-4 w-4" /> Code
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              <div className="hidden items-center rounded-2xl border border-[#cfd0cb] bg-[#f1f2ee] p-1 shadow-sm md:flex">
                {deviceControls.map((device) => {
                  const Icon = device.icon;
                  return (
                    <button
                      key={device.id}
                      type="button"
                      onClick={() => setPreviewDevice(device.id)}
                      className={`flex h-9 items-center gap-2 rounded-xl px-3 text-xs font-semibold transition ${previewDevice === device.id ? 'bg-[#202124] text-white shadow-sm' : 'text-[#666c76] hover:bg-white hover:text-[#303238]'}`}
                      title={device.label}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="hidden lg:inline">{device.label}</span>
                      <span className="hidden xl:inline opacity-75">{device.width}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <Button variant="ghost" onClick={handleGenerateSite} size="icon" className="h-10 w-10 rounded-2xl text-[#555a62] hover:bg-[#f3f3f1]"><RefreshCw className="h-4 w-4" /></Button>
                <Button variant="ghost" onClick={() => setIsWorkspaceFullscreen((value) => !value)} size="icon" className="h-10 w-10 rounded-2xl text-[#555a62] hover:bg-[#f3f3f1]">
                  {isWorkspaceFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </Button>
                <Button onClick={downloadPortfolio} variant="outline" className="h-10 rounded-2xl border-[#cfd0cb] bg-white px-4 text-[#303238] hover:bg-[#f7f7f4]">
                  <Download className="h-4 w-4" />
                  Export
                </Button>
              </div>
            </div>

            <section className="min-h-0 flex-1 overflow-hidden bg-[#ffffff]">
              {workspaceTab === 'preview' ? (
                <div className="flex h-full items-center justify-center overflow-auto bg-[radial-gradient(circle_at_center,#f7f8fa_0,#fff_58%,#f2f2ef_100%)] p-8">
                  <div className="flex h-full min-h-[620px] w-full items-start justify-center transition-all duration-300" style={{ maxWidth: activeDevice.width }}>
                    <div className="h-full w-full">
                      <PortfolioPreview htmlContent={generatedHtml} />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex h-full flex-col bg-[#0a0a0b] text-[#f7f7f7]">
                  <div className="flex h-14 items-center justify-between border-b border-white/10 px-5">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <FileCode2 className="h-4 w-4 text-[#9fb7ff]" />
                      index.html
                    </div>
                    <Button onClick={copyGeneratedCode} variant="outline" className="h-9 rounded-xl border-white/10 bg-white/5 px-3 text-xs text-white hover:bg-white/10 hover:text-white">
                      {copiedCode ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
                      {copiedCode ? 'Copied' : 'Copy code'}
                    </Button>
                  </div>
                  <pre className="min-h-0 flex-1 overflow-auto p-6 text-[12px] leading-6 text-[#d6d9e0]">
                    <code>{generatedHtml}</code>
                  </pre>
                </div>
              )}
            </section>

            <div className="flex h-12 items-center justify-between border-t border-[#dedfda] bg-[#fbfbfa] px-5 text-xs font-medium text-[#747982]">
              <span>Preview mode: {activeDevice.label}</span>
              <span>{isEntitlementsLoading ? 'Preparing workspace...' : 'Changes update instantly'}</span>
              <span className="flex items-center gap-1"><Globe className="h-3.5 w-3.5" /> Live preview</span>
            </div>
          </main>
        </div>

        {drawerMode && (
          <div className="fixed inset-0 z-[60] flex justify-end bg-black/10 backdrop-blur-[2px]" onClick={() => setDrawerMode(null)}>
            <aside className="h-full w-[390px] border-l border-[#d6d7d2] bg-[#fbfbfa] p-5 shadow-[0_20px_70px_rgba(15,23,42,0.18)]" onClick={(event) => event.stopPropagation()}>
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-[#24262c]">{drawerMode === 'share' ? 'Share website' : 'Workspace settings'}</p>
                  <p className="mt-1 text-xs font-medium text-[#747982]">{drawerMode === 'share' ? 'Copy the visitor-facing website link or export the site.' : 'Adjust the current project style.'}</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setDrawerMode(null)} className="rounded-2xl"><X className="h-4 w-4" /></Button>
              </div>

              {drawerMode === 'share' ? (
                <div className="space-y-4">
                  <div className="rounded-[24px] border border-[#d6d7d2] bg-white p-4">
                    <Label className="text-xs font-semibold text-[#68707a]">Visitor website link</Label>
                    <div className="mt-3 flex gap-2">
                      <Input readOnly value={shareUrl} className="rounded-2xl border-[#d6d7d2] bg-[#fbfbfa] text-xs" />
                      <Button onClick={copyShareLink} className="rounded-2xl bg-[#202124] text-white hover:bg-black">
                        {sharedLink ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      </Button>
                    </div>
                    {isLocalShareLink && (
                      <p className="mt-3 text-xs leading-5 text-[#747982]">
                        Deploy the app and set a public share origin to make this link use your hosted domain.
                      </p>
                    )}
                  </div>
                  <Button onClick={downloadPortfolio} className="h-11 w-full rounded-2xl bg-[#202124] text-white hover:bg-black">
                    <Download className="h-4 w-4" />
                    Export website file
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-[24px] border border-[#d6d7d2] bg-white p-4">
                    <div className="mb-4 flex items-center gap-2 text-sm font-bold text-[#303238]"><SlidersHorizontal className="h-4 w-4" /> Theme</div>
                    <Label className="text-xs font-semibold text-[#68707a]">Accent color</Label>
                    <div className="mt-3 flex items-center gap-3">
                      <input type="color" value={data.themeColor} onChange={(event) => updateData({ themeColor: event.target.value })} className="h-11 w-14 rounded-2xl border border-[#d6d7d2] bg-white p-1" />
                      <Input value={data.themeColor} onChange={(event) => updateData({ themeColor: event.target.value })} className="rounded-2xl border-[#d6d7d2] bg-[#fbfbfa]" />
                    </div>
                  </div>
                  <div className="rounded-[24px] border border-[#d6d7d2] bg-white p-4 text-sm leading-6 text-[#555a62]">
                    Keep the current soft studio surface, rounded controls, and live preview layout. Content edits remain on the left; canvas and code stay on the right.
                  </div>
                </div>
              )}
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
