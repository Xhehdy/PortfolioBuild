import { useState } from 'react';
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
  Globe
} from 'lucide-react';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import PortfolioPreview from '@/components/PortfolioPreview';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';

function App() {
  const { 
    data, 
    activeTemplate, 
    featureFlags,
    updateData, 
    addService, 
    removeService, 
    setActiveTemplate
  } = usePortfolioStore();

  const [newService, setNewService] = useState('');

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

  const downloadPortfolio = () => {
    const element = document.createElement("a");
    const iframe = document.querySelector('iframe');
    if (iframe && iframe.srcdoc) {
      const file = new Blob([iframe.srcdoc], {type: 'text/html'});
      element.href = URL.createObjectURL(file);
      element.download = `${data.businessName || 'portfolio'}.html`;
      document.body.appendChild(element);
      element.click();
    }
  };

  return (
    <div className="flex h-screen bg-[#020617] text-slate-50 overflow-hidden font-sans">
      {/* Sidebar Editor */}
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
                        onKeyPress={(e) => e.key === 'Enter' && handleAddService()}
                        className="bg-slate-950 border-slate-800"
                      />
                      <Button size="icon" onClick={handleAddService} className="bg-indigo-600 hover:bg-indigo-500 shrink-0">
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-2">
                      {data.services.map((s, i) => (
                        <Badge key={i} variant="secondary" className="bg-slate-800 text-slate-300 py-1 pl-3 pr-1 gap-1 border-slate-700">
                          {s}
                          <Button variant="ghost" size="icon" onClick={() => removeService(i)} className="h-4 w-4 hover:bg-transparent">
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
                  {[
                    { id: 'classic', name: 'Classic Professional', desc: 'Serif fonts, traditional feel', enabled: true },
                    { id: 'modern', name: 'Modern Tech', desc: 'Dynamic, bold, and scalable', enabled: featureFlags.enableProTemplates },
                    { id: 'minimal', name: 'Ultra Minimal', desc: 'High whitespace, focus on text', enabled: featureFlags.enableProTemplates }
                  ].filter(t => t.enabled).map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setActiveTemplate(t.id)}
                      className={`relative w-full p-4 rounded-xl text-left border transition-all duration-300 group ${
                        activeTemplate === t.id 
                          ? 'bg-indigo-600/10 border-indigo-500 ring-1 ring-indigo-500' 
                          : 'bg-slate-900 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-1">
                        <span className={`font-semibold ${activeTemplate === t.id ? 'text-indigo-400' : 'text-slate-200'}`}>
                          {t.name}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">{t.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {featureFlags.enableAIFeatures && (
                <div className="space-y-4">
                  <Label className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                    <Sparkles className="w-4 h-4" /> AI Generation
                  </Label>
                  <Card className="bg-gradient-to-br from-indigo-900/40 to-purple-900/40 border-indigo-500/30 p-5 relative overflow-hidden group">
                    <div className="relative z-10">
                      <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
                        Auto-Generate Copy
                      </h3>
                      <p className="text-[11px] text-indigo-200/70 mb-4 leading-relaxed">
                        Use AI to write professional descriptions and taglines based on your business name.
                      </p>
                      <Button 
                        size="sm" 
                        className="w-full bg-white text-indigo-900 hover:bg-slate-100 font-bold gap-2 text-xs h-8"
                      >
                        <Zap className="w-3 h-3 fill-current" />
                        Generate with AI
                      </Button>
                    </div>
                    <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-indigo-500/20 blur-3xl group-hover:bg-indigo-500/40 transition-colors" />
                  </Card>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        <div className="p-6 border-t border-slate-800 bg-slate-900/50 flex flex-col gap-3">
          <Button 
            className="w-full h-12 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/20 transition-all active:scale-95 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={downloadPortfolio}
            disabled={!featureFlags.enableExport}
          >
            <Download className="w-5 h-5" />
            {featureFlags.enableExport ? 'Export Portfolio' : 'Export Locked'}
            <ChevronRight className="w-4 h-4 opacity-50" />
          </Button>
          <div className="flex items-center justify-center gap-4 text-[10px] text-slate-600 uppercase tracking-widest font-bold">
            <span className="flex items-center gap-1.5"><Globe className="w-3 h-3" /> Local Preview</span>
            <span className="w-1 h-1 bg-slate-800 rounded-full" />
            <span className="flex items-center gap-1.5"><Zap className="w-3 h-3" /> Real-time</span>
          </div>
        </div>
      </aside>

      {/* Main Preview */}
      <main className="flex-1 relative flex flex-col bg-[#020617] p-8">
        <header className="mb-6 flex justify-between items-end">
          <div>
            <h2 className="text-2xl font-bold text-white tracking-tight">Live Preview</h2>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
              Viewing: <span className="text-indigo-400 font-bold uppercase tracking-wider">{activeTemplate}</span>
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
            </p>
          </div>
          <div className="flex gap-2">
            {['desktop', 'tablet', 'mobile'].map((device) => (
              <div key={device} className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-500 hover:text-slate-300 cursor-pointer">
                <div className={`w-4 h-4 border-2 border-current rounded-[2px] ${device === 'mobile' ? 'w-2 h-4' : device === 'tablet' ? 'w-3 h-4' : 'w-5 h-3'}`} />
              </div>
            ))}
          </div>
        </header>

        <PortfolioPreview />
        
        {/* Floating Tooltip */}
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
