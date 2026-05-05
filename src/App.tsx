import { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Layout,
  Briefcase,
  Mail,
  Phone,
  MapPin,
  Download,
  Plus,
  X,
  ChevronRight,
  Zap,
  Globe,
  Lock,
} from 'lucide-react';
import { FEATURE_KEYS, featureIsEnabled, type FeatureKey } from '@/config/features';
import { generatePortfolioCopy, generateSiteProject } from '@/lib/api';
import { siteProjectToBusinessData } from '@/types/siteProject';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import PortfolioPreview from '@/components/PortfolioPreview';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { portfolioTemplates } from '@/templates/registry';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

type PreviewDevice = 'desktop' | 'tablet' | 'mobile';

const DEFAULT_SITE_PROMPT = 'Build a portfolio website for a makeup artist in Lagos with a premium, clean, trustworthy style.';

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

function App() {
  const {
    data,
    activeTemplate,
    entitlements,
    isEntitlementsLoading,
    entitlementError,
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
  const canUseFeature = (feature: FeatureKey) => featureIsEnabled(entitlements, feature);
  const canUseDevicePreview = canUseFeature(FEATURE_KEYS.previewDeviceControls);
  const templatesWithAccess = useMemo(() => (
    portfolioTemplates.map((template) => ({
      ...template,
      enabled: featureIsEnabled(entitlements, template.gate),
    }))
  ), [entitlements]);
  const activeTemplateLabel = portfolioTemplates.find((template) => template.id === activeTemplate)?.name || activeTemplate;
  const previewWidthClass = canUseDevicePreview && previewDevice !== 'desktop'
    ? previewDevice === 'tablet'
      ? 'max-w-[820px]'
      : 'max-w-[390px]'
    : 'max-w-none';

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
    const iframe = document.querySelector('iframe');
    if (!iframe?.srcdoc) return;

    const exportName = createExportName(data.businessName);

    if (canUseFeature(FEATURE_KEYS.exportZip)) {
      const zip = new JSZip();
      const { html, css } = splitHtmlForZip(iframe.srcdoc);

      zip.file('index.html', html);
      if (css) zip.file('styles.css', css);
      zip.file('README.txt', 'Open index.html in a browser to view this exported portfolio.');

      const content = await zip.generateAsync({ type: 'blob' });
      saveAs(content, `${exportName}.zip`);
    } else if (canUseFeature(FEATURE_KEYS.exportHtml)) {
      const element = document.createElement('a');
      const file = new Blob([iframe.srcdoc], { type: 'text/html' });
      element.href = URL.createObjectURL(file);
      element.download = `${exportName}.html`;
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
      URL.revokeObjectURL(element.href);
    }
  };

  const handleGenerateCopy = async () => {
    if (!data.businessName) {
      alert('Please enter a Business Name first.');
      return;
    }

    if (!canUseFeature(FEATURE_KEYS.aiCopyGeneration)) {
      alert('AI generation is a Pro upgrade.');
      return;
    }

    setIsGeneratingCopy(true);
    try {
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

    if (!canUseFeature(FEATURE_KEYS.aiCopyGeneration)) {
      setSiteGenerationError('Prompt-to-website generation is a Pro upgrade.');
      return;
    }

    setIsGeneratingSite(true);
    setSiteGenerationError(null);

    try {
      const siteProject = await generateSiteProject(prompt);
      updateData(siteProjectToBusinessData(siteProject));

      const generatedTemplate = portfolioTemplates.find((template) => template.id === siteProject.templateId);
      if (generatedTemplate && canUseFeature(generatedTemplate.gate)) {
        setActiveTemplate(siteProject.templateId);
      }
    } catch (error) {
      setSiteGenerationError(error instanceof Error ? error.message : 'Unable to generate the website draft.');
    } finally {
      setIsGeneratingSite(false);
    }
  };

  return (
    <div className="flex h-screen bg-[#020617] text-slate-50 overflow-hidden font-sans">
      <aside className="w-[420px] border-r border-slate-800 bg-slate-950 flex flex-col shadow-2xl z-20">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Sparkles className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight">Portfoli<span className="text-indigo-400">Gen</span></h1>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Master Builder</p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <Tabs defaultValue="content" className="w-full">
            <TabsList className="w-full bg-slate-900 border-b border-slate-800 rounded-none h-12">
              <TabsTrigger value="content" className="flex-1 data-[state=active]:bg-slate-800 rounded-none">Content</TabsTrigger>
              <TabsTrigger value="design" className="flex-1 data-[state=active]:bg-slate-800 rounded-none">Design</TabsTrigger>
            </TabsList>

            <TabsContent value="content" className="p-6 space-y-8 animate-in fade-in slide-in-from-left-4 duration-300">
              <Accordion type="single" collapsible defaultValue="basic" className="space-y-4">
                <AccordionItem value="basic" className="border-slate-800 bg-slate-900/50 rounded-xl px-4 overflow-hidden">
                  <AccordionTrigger className="hover:no-underline font-medium py-4">
                    <div className="flex items-center gap-3">
                      <Layout className="w-4 h-4 text-indigo-400" />
                      Basic Information
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pb-6 space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="businessName" className="text-xs text-slate-400 uppercase tracking-wider">Business Name</Label>
                      <Input
                        id="businessName"
                        name="businessName"
                        value={data.businessName}
                        onChange={handleInputChange}
                        placeholder="e.g. Beniah Solutions"
                        className="bg-slate-950 border-slate-800 focus:ring-indigo-500"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="tagline" className="text-xs text-slate-400 uppercase tracking-wider">Tagline</Label>
                      <Input
                        id="tagline"
                        name="tagline"
                        value={data.tagline}
                        onChange={handleInputChange}
                        placeholder="Your professional mission"
                        className="bg-slate-950 border-slate-800"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="description" className="text-xs text-slate-400 uppercase tracking-wider">Description</Label>
                      <textarea
                        id="description"
                        name="description"
                        value={data.description}
                        onChange={handleInputChange}
                        placeholder="Describe the business, services, and value."
                        className="min-h-24 w-full rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-50 outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="services" className="border-slate-800 bg-slate-900/50 rounded-xl px-4 overflow-hidden">
                  <AccordionTrigger className="hover:no-underline font-medium py-4">
                    <div className="flex items-center gap-3">
                      <Briefcase className="w-4 h-4 text-indigo-400" />
                      Services & Expertise
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pb-6 space-y-4">
                    <div className="flex gap-2">
                      <Input
                        placeholder="Add service..."
                        value={newService}
                        onChange={(e) => setNewService(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddService()}
                        className="bg-slate-950 border-slate-800"
                      />
                      <Button size="icon" onClick={handleAddService} className="bg-indigo-600 hover:bg-indigo-500 shrink-0">
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-2">
                      {data.services.map((service, index) => (
                        <Badge key={`${service}-${index}`} variant="secondary" className="bg-slate-800 text-slate-300 py-1 pl-3 pr-1 gap-1 border-slate-700">
                          {service}
                          <Button variant="ghost" size="icon" onClick={() => removeService(index)} className="h-4 w-4 hover:bg-transparent">
                            <X className="w-3 h-3" />
                          </Button>
                        </Badge>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="contact" className="border-slate-800 bg-slate-900/50 rounded-xl px-4 overflow-hidden">
                  <AccordionTrigger className="hover:no-underline font-medium py-4">
                    <div className="flex items-center gap-3">
                      <Mail className="w-4 h-4 text-indigo-400" />
                      Contact Details
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pb-6 space-y-4">
                    <div className="grid grid-cols-1 gap-4">
                      <div className="space-y-2">
                        <Label className="text-[10px] text-slate-500 uppercase tracking-widest flex items-center gap-2">
                          <Mail className="w-3 h-3" /> Email
                        </Label>
                        <Input name="email" value={data.email} onChange={handleInputChange} className="bg-slate-950 border-slate-800" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-[10px] text-slate-500 uppercase tracking-widest flex items-center gap-2">
                          <Phone className="w-3 h-3" /> Phone
                        </Label>
                        <Input name="phone" value={data.phone} onChange={handleInputChange} className="bg-slate-950 border-slate-800" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-[10px] text-slate-500 uppercase tracking-widest flex items-center gap-2">
                          <MapPin className="w-3 h-3" /> Location
                        </Label>
                        <Input name="location" value={data.location} onChange={handleInputChange} className="bg-slate-950 border-slate-800" />
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </TabsContent>

            <TabsContent value="design" className="p-6 space-y-8 animate-in fade-in slide-in-from-left-4 duration-300">
              <div className="space-y-4">
                <Label className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                  <Layout className="w-4 h-4" /> Choose Template
                </Label>
                <div className="grid grid-cols-1 gap-3">
                  {templatesWithAccess.map((template) => (
                    <button
                      key={template.id}
                      onClick={() => template.enabled && setActiveTemplate(template.id)}
                      disabled={!template.enabled}
                      className={`relative w-full p-4 rounded-xl text-left border transition-all duration-300 group ${
                        activeTemplate === template.id
                          ? 'bg-indigo-600/10 border-indigo-500 ring-1 ring-indigo-500'
                          : template.enabled
                            ? 'bg-slate-900 border-slate-800 hover:border-slate-600'
                            : 'bg-slate-950/70 border-slate-900 opacity-75 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-1">
                        <span className={`font-semibold ${activeTemplate === template.id ? 'text-indigo-400' : 'text-slate-200'}`}>
                          {template.name}
                        </span>
                        {!template.enabled && (
                          <Badge variant="outline" className="border-amber-500/40 text-amber-300 text-[10px] gap-1">
                            <Lock className="w-3 h-3" /> {template.tier}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">{template.description}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <Label className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" /> AI Website Builder
                </Label>
                <Card className={`p-5 relative overflow-hidden group ${
                  canUseFeature(FEATURE_KEYS.aiCopyGeneration)
                    ? 'bg-gradient-to-br from-indigo-900/40 to-purple-900/40 border-indigo-500/30'
                    : 'bg-slate-900/60 border-slate-800'
                }`}
                >
                  <div className="relative z-10 space-y-4">
                    <div>
                      <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
                        {!canUseFeature(FEATURE_KEYS.aiCopyGeneration) && <Lock className="w-4 h-4 text-amber-300" />}
                        Prompt-to-Website Draft
                      </h3>
                      <p className="text-[11px] text-indigo-200/70 leading-relaxed">
                        Generate structured site data from a prompt, then render it through trusted templates so export stays safe and editable.
                      </p>
                    </div>
                    <textarea
                      value={sitePrompt}
                      onChange={(event) => setSitePrompt(event.target.value)}
                      disabled={!canUseFeature(FEATURE_KEYS.aiCopyGeneration) || isGeneratingSite}
                      className="min-h-28 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-3 text-xs text-slate-100 outline-none focus:ring-2 focus:ring-indigo-400 disabled:opacity-60"
                    />
                    {siteGenerationError && <p className="text-xs text-rose-300">{siteGenerationError}</p>}
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        size="sm"
                        className="bg-white text-indigo-900 hover:bg-slate-100 font-bold gap-2 text-xs h-9"
                        onClick={handleGenerateSite}
                        disabled={isGeneratingSite || !canUseFeature(FEATURE_KEYS.aiCopyGeneration)}
                      >
                        <Zap className={`w-3 h-3 fill-current ${isGeneratingSite ? 'animate-pulse' : ''}`} />
                        {isGeneratingSite ? 'Building...' : 'Build Site'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white text-xs h-9"
                        onClick={handleGenerateCopy}
                        disabled={isGeneratingCopy || !data.businessName || !canUseFeature(FEATURE_KEYS.aiCopyGeneration)}
                      >
                        {isGeneratingCopy ? 'Writing...' : 'Copy Only'}
                      </Button>
                    </div>
                  </div>
                  <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-indigo-500/20 blur-3xl group-hover:bg-indigo-500/40 transition-colors" />
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <div className="p-6 border-t border-slate-800 bg-slate-900/50 flex flex-col gap-3">
          <Button
            className="w-full h-12 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/20 transition-all active:scale-95 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={downloadPortfolio}
            disabled={!canUseFeature(FEATURE_KEYS.exportHtml)}
          >
            <Download className="w-5 h-5" />
            {canUseFeature(FEATURE_KEYS.exportZip) ? 'Export Portfolio ZIP' : canUseFeature(FEATURE_KEYS.exportHtml) ? 'Export Portfolio HTML' : 'Export Locked'}
            <ChevronRight className="w-4 h-4 opacity-50" />
          </Button>
          {!canUseFeature(FEATURE_KEYS.exportZip) && (
            <p className="text-center text-[10px] text-slate-500">ZIP export is available as a Pro upgrade.</p>
          )}
          <div className="flex items-center justify-center gap-4 text-[10px] text-slate-600 uppercase tracking-widest font-bold">
            <span className="flex items-center gap-1.5"><Globe className="w-3 h-3" /> Local Preview</span>
            <span className="w-1 h-1 bg-slate-800 rounded-full" />
            <span className="flex items-center gap-1.5"><Zap className="w-3 h-3" /> Real-time</span>
          </div>
        </div>
      </aside>

      <main className="flex-1 relative flex flex-col bg-[#020617] p-8">
        <header className="mb-6 flex justify-between items-end">
          <div>
            <h2 className="text-2xl font-bold text-white tracking-tight">Live Preview</h2>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
              Viewing: <span className="text-indigo-400 font-bold uppercase tracking-wider">{activeTemplateLabel}</span>
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
            </p>
            <p className="text-[10px] text-slate-600 mt-2 uppercase tracking-widest">
              {isEntitlementsLoading ? 'Checking access...' : `${entitlements.tier} tier · ${entitlements.licenseStatus}`}
              {entitlementError ? ` · ${entitlementError}` : ''}
            </p>
          </div>
          <div className="flex gap-2">
            {(['desktop', 'tablet', 'mobile'] as PreviewDevice[]).map((device) => (
              <button
                key={device}
                type="button"
                onClick={() => canUseDevicePreview && setPreviewDevice(device)}
                disabled={!canUseDevicePreview}
                className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors ${
                  canUseDevicePreview && previewDevice === device
                    ? 'bg-indigo-600 border-indigo-400 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300 disabled:cursor-not-allowed disabled:opacity-45'
                }`}
                aria-label={`${device} preview`}
                title={canUseDevicePreview ? `${device} preview` : 'Device preview is a Pro upgrade'}
              >
                <div className={`border-2 border-current rounded-[2px] ${device === 'mobile' ? 'w-2 h-4' : device === 'tablet' ? 'w-3 h-4' : 'w-5 h-3'}`} />
              </button>
            ))}
          </div>
        </header>

        <div className={`flex-1 w-full mx-auto transition-all duration-300 ${previewWidthClass}`}>
          <PortfolioPreview />
        </div>

        <div className="absolute bottom-12 left-1/2 -translate-x-1/2 px-6 py-3 bg-white/5 backdrop-blur-xl border border-white/10 rounded-full flex items-center gap-6 shadow-2xl z-30">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <div className="w-2 h-2 rounded-full bg-indigo-500" />
            Vite HMR Active
          </div>
          <div className="w-px h-4 bg-slate-800" />
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <Globe className="w-3.5 h-3.5" />
            React v19
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
