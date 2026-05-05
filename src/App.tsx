import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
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
  Monitor,
  PanelRight,
  RefreshCw,
  Send,
  Settings,
  Share2,
  ShieldCheck,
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
import { usePortfolioStore } from '@/store/usePortfolioStore';
import PortfolioPreview from '@/components/PortfolioPreview';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { getTemplateById, portfolioTemplates } from '@/templates/registry';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

type PreviewDevice = 'desktop' | 'tablet' | 'mobile';
type WorkspaceTab = 'preview' | 'code';

const DEFAULT_SITE_PROMPT = 'Build a portfolio website for a makeup artist in Lagos with a polished, clean, trustworthy style.';

const deviceControls: Array<{ id: PreviewDevice; label: string; width: string; icon: typeof Monitor }> = [
  { id: 'desktop', label: 'Desktop', width: '100%', icon: Monitor },
  { id: 'tablet', label: 'Tablet', width: '820px', icon: Tablet },
  { id: 'mobile', label: 'Mobile', width: '390px', icon: Smartphone },
];

const promptChips = [
  'Create a stronger hero',
  'Add testimonials section',
  'Refine colors',
  'Improve services copy',
];

const createExportName = (businessName: string) => {
  const slug = businessName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  return slug || 'portfolio';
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
    description: `${businessName} helps clients create a confident first impression with clear services, thoughtful presentation, and a professional online presence.`,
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

  const canUseFeature = (feature: FeatureKey) => featureIsEnabled(entitlements, feature);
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

  useEffect(() => {
    loadEntitlements();
  }, [loadEntitlements]);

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
    await navigator.clipboard.writeText(window.location.href);
    setSharedLink(true);
    window.setTimeout(() => setSharedLink(false), 1400);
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
      alert('AI Generation failed. Check your API keys and backend.');
    } finally {
      setIsGeneratingCopy(false);
    }
  };

  const handleGenerateSite = async () => {
    const prompt = sitePrompt.trim();

    if (!prompt) {
      setSiteGenerationError('Describe the website you want AI to build first.');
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

  return (
    <div className="min-h-screen bg-[#f6f6f3] text-[#242529] antialiased">
      <div className="flex h-screen flex-col overflow-hidden rounded-none border border-[#dfdfdc] bg-[#fbfbfa] shadow-[0_24px_100px_rgba(15,23,42,0.10)]">
        <div className="flex h-12 items-center justify-center border-b border-[#e5e5e2] bg-white/85 px-5 text-sm text-[#60646c]">
          Create, preview, inspect, and export a complete portfolio website from one polished workspace.
        </div>

        <header className="grid h-[72px] grid-cols-[1fr_auto_1fr] items-center border-b border-[#dededb] bg-[#fbfbfa] px-4">
          <div className="flex items-center gap-3">
            <Button variant="outline" className="h-10 rounded-2xl border-[#d9d9d6] bg-white px-4 text-[#3c4043] shadow-sm hover:bg-[#f7f7f4]">
              <ArrowLeft className="h-4 w-4" />
              Back to start
            </Button>
            <Badge variant="outline" className="hidden rounded-full border-[#d9d9d6] bg-white px-3 py-1 text-[#6f747d] md:inline-flex">
              <ShieldCheck className="mr-1 h-3.5 w-3.5 text-emerald-600" />
              Ready to export
            </Badge>
          </div>

          <div className="text-center">
            <h1 className="text-[15px] font-semibold text-[#2f3137]">PortfolioBuild Studio</h1>
            <p className="mt-0.5 text-[11px] text-[#8a8f98]">{activeTemplateLabel} · {exportName}.html</p>
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" className="hidden h-10 rounded-2xl px-3 text-[#42464d] hover:bg-[#efefec] lg:inline-flex">
              <RefreshCw className="h-4 w-4" />
              Remix
            </Button>
            <Button variant="outline" onClick={copyShareLink} className="h-10 rounded-2xl border-[#d9d9d6] bg-white px-4 text-[#3c4043] shadow-sm hover:bg-[#f7f7f4]">
              {sharedLink ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
              Share
            </Button>
            <Button onClick={downloadPortfolio} className="h-10 rounded-2xl bg-[#202124] px-4 text-white shadow-sm hover:bg-black disabled:opacity-50" disabled={!canUseFeature(FEATURE_KEYS.exportHtml)}>
              <UploadCloud className="h-4 w-4" />
              Publish
            </Button>
            <Button variant="ghost" size="icon" className="h-10 w-10 rounded-2xl text-[#535861] hover:bg-[#efefec]">
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-[minmax(360px,42%)_1fr] bg-[#fbfbfa]">
          <aside className="flex min-h-0 flex-col border-r border-[#dededb] bg-[#fbfbfa]">
            <div className="flex h-16 items-center justify-between border-b border-[#ececea] px-5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#eef3ff] text-[#3b6ff6]">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#303238]">Builder Assistant</p>
                  <p className="text-xs text-[#8a8f98]">Prompt, edit fields, then export</p>
                </div>
              </div>
              <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl hover:bg-[#efefec]">
                <CirclePlus className="h-4 w-4" />
              </Button>
            </div>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
              <div className="rounded-[26px] border border-[#e4e4e1] bg-white p-5 shadow-[0_18px_55px_rgba(15,23,42,0.05)]">
                <div className="mb-4 flex items-center gap-2 text-xs text-[#7d838d]">
                  <BadgeCheck className="h-4 w-4 text-[#3b6ff6]" />
                  Studio draft · Live workspace
                </div>
                <div className="space-y-4 text-[15px] leading-7 text-[#373a40]">
                  <p>
                    We can build from a prompt, keep the result editable, and preview the generated website like a real app workspace.
                  </p>
                  <ol className="list-decimal space-y-3 pl-5">
                    <li><strong>Preview:</strong> see the generated portfolio in an isolated iframe.</li>
                    <li><strong>Code:</strong> inspect or copy the exact exported HTML.</li>
                    <li><strong>Resize:</strong> switch desktop, tablet, and mobile canvas widths.</li>
                  </ol>
                  <p>The workspace stays editable, so every generated draft can still be refined by hand before export.</p>
                </div>
              </div>

              <div className="rounded-[26px] border border-[#e4e4e1] bg-white p-4 shadow-[0_18px_55px_rgba(15,23,42,0.04)]">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[#303238]">Prompt-to-website</p>
                    <p className="text-xs text-[#8a8f98]">Describe the website and generate a clean first draft</p>
                  </div>
                  <Badge variant="outline" className="rounded-full border-emerald-200 bg-emerald-50 text-emerald-700">
                    <Sparkles className="mr-1 h-3 w-3" /> Studio
                  </Badge>
                </div>
                <textarea
                  value={sitePrompt}
                  onChange={(event) => setSitePrompt(event.target.value)}
                  disabled={isGeneratingSite}
                  className="min-h-28 w-full resize-none rounded-[20px] border border-[#dededb] bg-[#fbfbfa] px-4 py-3 text-sm text-[#303238] outline-none transition focus:border-[#9eb7ff] focus:ring-4 focus:ring-[#dfe8ff] disabled:opacity-65"
                />
                {siteGenerationError && <p className="mt-3 text-xs text-rose-500">{siteGenerationError}</p>}
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <Button onClick={handleGenerateSite} disabled={isGeneratingSite} className="h-10 rounded-2xl bg-[#202124] text-white hover:bg-black disabled:opacity-50">
                    <Wand2 className={`h-4 w-4 ${isGeneratingSite ? 'animate-pulse' : ''}`} />
                    {isGeneratingSite ? 'Building...' : 'Build site'}
                  </Button>
                  <Button variant="outline" onClick={handleGenerateCopy} disabled={isGeneratingCopy || !data.businessName} className="h-10 rounded-2xl border-[#d9d9d6] bg-white hover:bg-[#f7f7f4] disabled:opacity-50">
                    {isGeneratingCopy ? 'Writing...' : 'Copy only'}
                  </Button>
                </div>
              </div>

              <Accordion type="multiple" defaultValue={['business', 'templates']} className="space-y-3">
                <AccordionItem value="business" className="rounded-[24px] border border-[#e4e4e1] bg-white px-4 shadow-[0_18px_55px_rgba(15,23,42,0.04)]">
                  <AccordionTrigger className="hover:no-underline">
                    <span className="flex items-center gap-2 text-sm font-semibold text-[#303238]"><Briefcase className="h-4 w-4" /> Project fields</span>
                  </AccordionTrigger>
                  <AccordionContent className="space-y-4 pb-5">
                    <div className="grid gap-3">
                      <Label className="text-xs text-[#7d838d]">Business Name</Label>
                      <Input name="businessName" value={data.businessName} onChange={handleInputChange} placeholder="e.g. Beniah Solutions" className="rounded-2xl border-[#dededb] bg-[#fbfbfa]" />
                    </div>
                    <div className="grid gap-3">
                      <Label className="text-xs text-[#7d838d]">Tagline</Label>
                      <Input name="tagline" value={data.tagline} onChange={handleInputChange} placeholder="Your professional mission" className="rounded-2xl border-[#dededb] bg-[#fbfbfa]" />
                    </div>
                    <div className="grid gap-3">
                      <Label className="text-xs text-[#7d838d]">Description</Label>
                      <textarea name="description" value={data.description} onChange={handleInputChange} placeholder="Describe the business, services, and value." className="min-h-24 rounded-2xl border border-[#dededb] bg-[#fbfbfa] px-3 py-2 text-sm outline-none focus:border-[#9eb7ff] focus:ring-4 focus:ring-[#dfe8ff]" />
                    </div>
                    <div className="grid gap-3">
                      <Label className="text-xs text-[#7d838d]">Contact</Label>
                      <div className="grid gap-2">
                        <Input name="email" value={data.email} onChange={handleInputChange} placeholder="Email" className="rounded-2xl border-[#dededb] bg-[#fbfbfa]" />
                        <Input name="phone" value={data.phone} onChange={handleInputChange} placeholder="Phone" className="rounded-2xl border-[#dededb] bg-[#fbfbfa]" />
                        <Input name="location" value={data.location} onChange={handleInputChange} placeholder="Location" className="rounded-2xl border-[#dededb] bg-[#fbfbfa]" />
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="services" className="rounded-[24px] border border-[#e4e4e1] bg-white px-4 shadow-[0_18px_55px_rgba(15,23,42,0.04)]">
                  <AccordionTrigger className="hover:no-underline">
                    <span className="flex items-center gap-2 text-sm font-semibold text-[#303238]"><PanelRight className="h-4 w-4" /> Services</span>
                  </AccordionTrigger>
                  <AccordionContent className="space-y-4 pb-5">
                    <div className="flex gap-2">
                      <Input value={newService} onChange={(e) => setNewService(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddService()} placeholder="Add service..." className="rounded-2xl border-[#dededb] bg-[#fbfbfa]" />
                      <Button size="icon" onClick={handleAddService} className="rounded-2xl bg-[#202124] text-white hover:bg-black">
                        <CirclePlus className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {data.services.map((service, index) => (
                        <Badge key={`${service}-${index}`} variant="secondary" className="rounded-full bg-[#f0f2f4] px-3 py-1 text-[#3c4043]">
                          {service}
                          <button type="button" onClick={() => removeService(index)} className="ml-1 rounded-full p-0.5 hover:bg-white">
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="templates" className="rounded-[24px] border border-[#e4e4e1] bg-white px-4 shadow-[0_18px_55px_rgba(15,23,42,0.04)]">
                  <AccordionTrigger className="hover:no-underline">
                    <span className="flex items-center gap-2 text-sm font-semibold text-[#303238]"><Layout className="h-4 w-4" /> Templates</span>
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
                            : 'border-[#dededb] bg-[#fbfbfa] text-[#303238] hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm font-semibold">{template.name}</span>
                          {activeTemplate === template.id && <Check className="h-3.5 w-3.5" />}
                        </div>
                        <p className={`mt-1 text-xs ${activeTemplate === template.id ? 'text-white/70' : 'text-[#8a8f98]'}`}>{template.description}</p>
                      </button>
                    ))}
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <div className="border-t border-[#dededb] bg-white/75 p-4">
              <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
                {promptChips.map((chip) => (
                  <button key={chip} type="button" onClick={() => setSitePrompt((current) => `${current}\n${chip}`)} className="shrink-0 rounded-full border border-[#d9d9d6] bg-white px-3 py-2 text-xs text-[#4b5058] shadow-sm hover:bg-[#f7f7f4]">
                    {chip}
                  </button>
                ))}
              </div>
              <div className="rounded-[24px] border border-[#dededb] bg-white p-3 shadow-sm">
                <textarea value={sitePrompt} onChange={(event) => setSitePrompt(event.target.value)} placeholder="Make changes, add new features, ask for anything" className="min-h-16 w-full resize-none border-none bg-transparent text-sm text-[#303238] outline-none placeholder:text-[#a0a4ac]" />
                <div className="flex items-center justify-end gap-2">
                  <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-[#69707a] hover:bg-[#f0f2f4]"><Mic className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-[#69707a] hover:bg-[#f0f2f4]"><CirclePlus className="h-4 w-4" /></Button>
                  <Button onClick={handleGenerateSite} disabled={isGeneratingSite} size="icon" className="h-9 w-9 rounded-full bg-[#202124] text-white hover:bg-black disabled:bg-[#d8dadd]"><Send className="h-4 w-4" /></Button>
                </div>
              </div>
            </div>
          </aside>

          <main className="flex min-w-0 flex-col bg-white">
            <div className="flex h-16 items-center justify-between border-b border-[#e5e5e2] px-4">
              <Tabs value={workspaceTab} onValueChange={(value) => setWorkspaceTab(value as WorkspaceTab)} className="w-auto">
                <TabsList className="h-11 rounded-2xl border border-[#dededb] bg-[#f7f7f4] p-1">
                  <TabsTrigger value="preview" className="h-9 rounded-xl px-4 text-sm data-[state=active]:bg-white data-[state=active]:shadow-sm">
                    <Eye className="mr-2 h-4 w-4" /> Preview
                  </TabsTrigger>
                  <TabsTrigger value="code" className="h-9 rounded-xl px-4 text-sm data-[state=active]:bg-white data-[state=active]:shadow-sm">
                    <Code2 className="mr-2 h-4 w-4" /> Code
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              <div className="hidden items-center rounded-2xl border border-[#dededb] bg-[#fbfbfa] p-1 shadow-sm md:flex">
                {deviceControls.map((device) => {
                  const Icon = device.icon;
                  return (
                    <button
                      key={device.id}
                      type="button"
                      onClick={() => setPreviewDevice(device.id)}
                      className={`flex h-9 items-center gap-2 rounded-xl px-3 text-xs font-medium transition ${previewDevice === device.id ? 'bg-white text-[#202124] shadow-sm' : 'text-[#8a8f98] hover:text-[#303238]'}`}
                      title={device.label}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="hidden lg:inline">{device.width}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="h-10 w-10 rounded-2xl text-[#8a8f98] hover:bg-[#f3f3f1]"><RefreshCw className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" className="h-10 w-10 rounded-2xl text-[#8a8f98] hover:bg-[#f3f3f1]"><Maximize2 className="h-4 w-4" /></Button>
                <Button onClick={downloadPortfolio} variant="outline" className="h-10 rounded-2xl border-[#d9d9d6] bg-white px-4 text-[#3c4043] hover:bg-[#f7f7f4]">
                  <Download className="h-4 w-4" />
                  Export
                </Button>
              </div>
            </div>

            <section className="min-h-0 flex-1 overflow-hidden bg-[#ffffff]">
              {workspaceTab === 'preview' ? (
                <div className="flex h-full items-center justify-center overflow-auto bg-[radial-gradient(circle_at_center,#f8fafc_0,#fff_58%,#f6f6f3_100%)] p-8">
                  <div className="h-full min-h-[620px] w-full transition-all duration-300" style={{ maxWidth: activeDevice.width }}>
                    <PortfolioPreview htmlContent={generatedHtml} />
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

            <div className="flex h-12 items-center justify-between border-t border-[#e5e5e2] bg-[#fbfbfa] px-5 text-xs text-[#8a8f98]">
              <span>Preview mode: {activeDevice.label}</span>
              <span>{isEntitlementsLoading ? 'Preparing workspace...' : 'Changes update instantly'}</span>
              <span className="flex items-center gap-1"><Globe className="h-3.5 w-3.5" /> Live preview</span>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

export default App;
