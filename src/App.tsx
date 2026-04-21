/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Copy, 
  RotateCcw, 
  History, 
  Settings2, 
  Send, 
  Check, 
  Terminal,
  UserCircle,
  MessageSquare,
  Layout,
  Target,
  ShieldAlert,
  Wand2,
  Trash2
} from 'lucide-react';
import { cn, stripEmojisAndMarkdown } from '@/lib/utils';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuGroup,
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { Progress } from '@/components/ui/progress';
import { 
  Settings, 
  User, 
  LogOut, 
  CreditCard,
  Bell,
  ExternalLink
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { generateSophisticatedPrompt, refinePrompt } from './lib/gemini';
import { PromptConfig, GeneratedPrompt, PromptRole, PromptTone, PromptFormat } from './types';

const INITIAL_CONFIG: PromptConfig = {
  role: 'expert',
  tone: 'professional',
  format: 'markdown',
  audience: 'Tout public',
  constraints: 'Pas de jargon technique inutile',
};

export default function App() {
  const [baseIdea, setBaseIdea] = useState('');
  const [config, setConfig] = useState<PromptConfig>(INITIAL_CONFIG);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState('');
  const [showRaw, setShowRaw] = useState(false);
  const [history, setHistory] = useState<GeneratedPrompt[]>([]);
  const [refineFeedback, setRefineFeedback] = useState('');
  const [activeDialog, setActiveDialog] = useState<string | null>(null);
  const [showLanding, setShowLanding] = useState(true);

  // Load history from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('prompt_history');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load history", e);
      }
    }
  }, []);

  // Save history to localStorage
  useEffect(() => {
    localStorage.setItem('prompt_history', JSON.stringify(history));
  }, [history]);

  const handleGenerate = async () => {
    if (!baseIdea.trim()) {
      toast.error("Veuillez entrer une idée de base.");
      return;
    }

    setIsGenerating(true);
    setProgress(0);
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 95) return prev;
        return prev + Math.random() * 10;
      });
    }, 500);

    try {
      const generated = await generateSophisticatedPrompt(baseIdea, config);
      setResult(generated);
      setProgress(100);
      
      const newEntry: GeneratedPrompt = {
        id: crypto.randomUUID(),
        originalIdea: baseIdea,
        config: { ...config },
        result: generated,
        timestamp: Date.now(),
      };
      
      setHistory(prev => [newEntry, ...prev].slice(0, 20));
      toast.success("Prompt généré avec succès !");
    } catch (error) {
      toast.error("Erreur lors de la génération.");
    } finally {
      setIsGenerating(false);
      clearInterval(interval);
      setTimeout(() => setProgress(0), 1000);
    }
  };

  const handleRefine = async () => {
    if (!result || !refineFeedback.trim()) {
      toast.error("Générez d'abord un prompt et entrez un retour.");
      return;
    }

    setIsGenerating(true);
    setProgress(0);
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 95) return prev;
        return prev + Math.random() * 15;
      });
    }, 300);

    try {
      const refined = await refinePrompt(result, refineFeedback);
      setResult(refined);
      setProgress(100);
      setRefineFeedback('');
      toast.success("Prompt affiné !");
    } catch (error) {
      toast.error("Erreur lors de l'affinage.");
    } finally {
      setIsGenerating(false);
      clearInterval(interval);
      setTimeout(() => setProgress(0), 1000);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copié dans le presse-papier !");
  };

  const copyCleanToClipboard = (text: string) => {
    const cleaned = stripEmojisAndMarkdown(text);
    navigator.clipboard.writeText(cleaned);
    toast.success("Copié au format paragraphe épuré !");
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('prompt_history');
    toast.info("Historique effacé.");
  };

  const loadFromHistory = (entry: GeneratedPrompt) => {
    setBaseIdea(entry.originalIdea);
    setConfig(entry.config);
    setResult(entry.result);
    toast.info("Ancien prompt chargé.");
  };

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-slate-200">
        <Toaster position="top-center" />
        
        <AnimatePresence mode="wait">
          {showLanding ? (
            <motion.div 
              key="landing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
              className="flex flex-col items-center min-h-screen p-6 text-center bg-white relative overflow-hidden"
            >
              {/* Top Section */}
              <div className="flex-1 flex flex-col items-center justify-end pb-12 w-full max-w-4xl">
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.2, duration: 0.5 }}
                >
                  <div className="p-4 bg-slate-900 rounded-2xl mb-4 inline-block shadow-xl shadow-slate-200">
                    <Sparkles className="w-12 h-12 text-white" />
                  </div>
                  <h1 className="text-5xl md:text-7xl font-bold tracking-tighter mb-4">
                    NazahPrompt <span className="text-slate-400">Pro™</span>
                  </h1>
                  <p className="text-slate-500 text-lg md:text-xl max-w-2xl mx-auto font-medium">
                    L'excellence dans l'ingénierie du prompt. Optimisez vos interactions avec l'intelligence artificielle.
                  </p>
                </motion.div>
              </div>

              {/* Center Section (Button) */}
              <div className="z-10 flex flex-col items-center">
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.4, duration: 0.5 }}
                >
                  <Button 
                    size="lg" 
                    onClick={() => setShowLanding(false)}
                    className="bg-slate-900 hover:bg-slate-800 text-white px-10 py-4 h-auto text-2xl md:text-4xl font-black uppercase tracking-tighter rounded-full shadow-2xl shadow-slate-200 hover:shadow-slate-300 transition-all duration-300 transform hover:scale-105 active:scale-95 flex items-center gap-4 group"
                  >
                    ENTRER
                    <Send className="w-6 h-6 md:w-10 md:h-10 transition-transform group-hover:translate-x-2" />
                  </Button>
                </motion.div>

                {/* Sub-section separation */}
                <div className="mt-8 w-full max-w-xs h-px bg-slate-100" />

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.6, duration: 0.5 }}
                  className="mt-8 max-w-md mx-auto"
                >
                  <h2 className="text-[10px] uppercase tracking-[0.4em] font-black text-slate-400 mb-3">À propos de l'application</h2>
                  <p className="text-slate-500 leading-relaxed text-xs md:text-sm">
                    NazahPrompt Pro™ transforme vos idées simples en instructions professionnelles et structurées 
                    via des modèles de langage de pointe pour des résultats d'une précision absolue.
                  </p>
                </motion.div>
              </div>

              {/* Spacer Section to keep button in middle */}
              <div className="flex-1 min-h-[4rem]" />

              <div className="pb-8 pt-12 text-slate-300 flex flex-col items-center gap-2 mt-auto">
                <div className="flex items-center gap-2">
                  <Terminal className="w-4 h-4" />
                  <span className="text-xs font-mono tracking-widest uppercase">Version 1.0.0 Stable</span>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="main-app"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            >
              {/* Header */}
              <header className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur-md">
          <div className="container mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-slate-900 rounded-lg">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold tracking-tight">NazahPrompt <span className="text-slate-500 font-medium">Pro™</span></h1>
            </div>
            <div className="flex items-center gap-4">
              <Badge variant="secondary" className="hidden sm:flex gap-1 items-center px-2 py-1">
                <Terminal className="w-3 h-3" />
                v1.0.0
              </Badge>
              
              <DropdownMenu>
                <DropdownMenuTrigger className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "rounded-full h-9 w-9 border-slate-200 shadow-none transition-all duration-200 data-[open]:bg-slate-100 data-[open]:ring-4 data-[open]:ring-slate-900/5")}>
                  <Avatar className="h-8 w-8 transition-transform data-[open]:scale-90">
                    <AvatarImage src="" />
                    <AvatarFallback className="bg-slate-900 text-white text-[10px]">NP</AvatarFallback>
                  </Avatar>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="font-normal font-sans">
                      <div className="flex flex-col space-y-1">
                        <p className="text-sm font-medium leading-none">Nazah User</p>
                        <p className="text-xs leading-none text-muted-foreground">user@nazahprompt.pro</p>
                      </div>
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem className="cursor-pointer" onClick={() => setActiveDialog('profile')}>
                      <User className="mr-2 h-4 w-4" />
                      <span>Profil</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem className="cursor-pointer" onClick={() => setActiveDialog('billing')}>
                      <CreditCard className="mr-2 h-4 w-4" />
                      <span>Facturation</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem className="cursor-pointer" onClick={() => setActiveDialog('settings')}>
                      <Settings className="mr-2 h-4 w-4" />
                      <span>Paramètres</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem className="cursor-pointer" onClick={() => setActiveDialog('notifications')}>
                      <Bell className="mr-2 h-4 w-4" />
                      <span>Notifications</span>
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem className="cursor-pointer" onClick={() => window.open('https://github.com', '_blank')}>
                      <ExternalLink className="mr-2 h-4 w-4" />
                      <span>Documentation</span>
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem className="text-red-600 focus:text-red-500 cursor-pointer" variant="destructive">
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Déconnexion</span>
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8 max-w-7xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Left Column: Configuration & Input */}
            <div className="lg:col-span-5 space-y-6">
              <Card className="border-slate-200 shadow-sm overflow-hidden">
                <CardHeader className="bg-slate-50/50 border-b pb-4">
                  <div className="flex items-center gap-2">
                    <Settings2 className="w-4 h-4 text-slate-500" />
                    <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500">Configuration</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="pt-6 space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-xs font-medium flex items-center gap-1.5">
                        <UserCircle className="w-3.5 h-3.5" /> Rôle
                      </Label>
                      <Select value={config.role} onValueChange={(v) => setConfig({...config, role: v as PromptRole})}>
                        <SelectTrigger className="bg-white">
                          <SelectValue placeholder="Choisir un rôle" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="expert">Expert</SelectItem>
                          <SelectItem value="creative">Créatif</SelectItem>
                          <SelectItem value="critic">Critique</SelectItem>
                          <SelectItem value="assistant">Assistant</SelectItem>
                          <SelectItem value="teacher">Enseignant</SelectItem>
                          <SelectItem value="developer">Développeur</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-medium flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5" /> Ton
                      </Label>
                      <Select value={config.tone} onValueChange={(v) => setConfig({...config, tone: v as PromptTone})}>
                        <SelectTrigger className="bg-white">
                          <SelectValue placeholder="Choisir un ton" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="professional">Professionnel</SelectItem>
                          <SelectItem value="casual">Décontracté</SelectItem>
                          <SelectItem value="academic">Académique</SelectItem>
                          <SelectItem value="persuasive">Persuasif</SelectItem>
                          <SelectItem value="concise">Concis</SelectItem>
                          <SelectItem value="enthusiastic">Enthousiaste</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs font-medium flex items-center gap-1.5">
                      <Layout className="w-3.5 h-3.5" /> Format de sortie
                    </Label>
                    <Select value={config.format} onValueChange={(v) => setConfig({...config, format: v as PromptFormat})}>
                      <SelectTrigger className="bg-white">
                        <SelectValue placeholder="Choisir un format" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="markdown">Markdown</SelectItem>
                        <SelectItem value="list">Liste à puces</SelectItem>
                        <SelectItem value="paragraph">Paragraphe</SelectItem>
                        <SelectItem value="step-by-step">Étape par étape</SelectItem>
                        <SelectItem value="json">JSON</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs font-medium flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5" /> Audience cible
                    </Label>
                    <Input 
                      placeholder="Ex: Développeurs Senior, Clients..." 
                      value={config.audience}
                      onChange={(e) => setConfig({...config, audience: e.target.value})}
                      className="bg-white"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs font-medium flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5" /> Contraintes
                    </Label>
                    <Input 
                      placeholder="Ex: Pas de jargon, max 200 mots..." 
                      value={config.constraints}
                      onChange={(e) => setConfig({...config, constraints: e.target.value})}
                      className="bg-white"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-200 shadow-sm overflow-hidden">
                <CardHeader className="bg-slate-50/50 border-b pb-4">
                  <div className="flex items-center gap-2">
                    <Wand2 className="w-4 h-4 text-slate-500" />
                    <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500">Idée de base</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="pt-6">
                  <Textarea 
                    placeholder="Décrivez ce que vous voulez que l'IA fasse..." 
                    className="min-h-[150px] bg-white resize-none focus-visible:ring-slate-400"
                    value={baseIdea}
                    onChange={(e) => setBaseIdea(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey && !isGenerating) {
                        e.preventDefault();
                        handleGenerate();
                      }
                    }}
                  />
                </CardContent>
                <CardFooter className="bg-slate-50/30 border-t pt-4 flex-col gap-4">
                  {isGenerating && (
                    <div className="w-full space-y-2">
                      <div className="flex justify-between text-[10px] text-slate-400 font-medium uppercase tracking-wider">
                        <span>Analyse et structuration...</span>
                        <span>{Math.round(progress)}%</span>
                      </div>
                      <Progress value={progress} className="h-1" />
                    </div>
                  )}
                  <Button 
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white transition-all duration-200 flex items-center gap-2"
                    onClick={handleGenerate}
                    disabled={isGenerating}
                  >
                    {isGenerating ? (
                      <RotateCcw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    {isGenerating ? "Génération..." : "Générer le Prompt"}
                  </Button>
                </CardFooter>
              </Card>

              {/* History Section (Mobile/Tablet) */}
              <div className="lg:hidden">
                <HistorySection history={history} onLoad={loadFromHistory} onClear={clearHistory} onCopy={copyToClipboard} onCopyClean={copyCleanToClipboard} />
              </div>
            </div>

            {/* Right Column: Result & Refinement */}
            <div className="lg:col-span-7 space-y-6">
              <Tabs defaultValue="result" className="w-full">
                <TabsList className="grid w-full grid-cols-2 bg-slate-100 p-1 rounded-xl">
                  <TabsTrigger value="result" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">
                    Résultat
                  </TabsTrigger>
                  <TabsTrigger value="refine" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">
                    Affiner
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="result" className="mt-6 space-y-4">
                  <Card className="border-slate-200 shadow-md min-h-[500px] flex flex-col">
                    <CardHeader className="flex flex-row items-center justify-between border-b pb-4">
                      <div className="space-y-1">
                        <CardTitle className="text-lg">Prompt Sophistiqué</CardTitle>
                        <CardDescription>Prêt à être utilisé avec votre IA préférée.</CardDescription>
                      </div>
                      <div className="flex gap-2 items-center">
                        {result && (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => setShowRaw(!showRaw)}
                            className="text-xs text-slate-500"
                          >
                            {showRaw ? "Vue Document" : "Vue Brut"}
                          </Button>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger 
                            className={cn(buttonVariants({ variant: "outline", size: "icon" }))}
                            disabled={!result}
                          >
                            <Copy className="w-4 h-4" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem className="cursor-pointer" onClick={() => copyToClipboard(result)}>
                              Standard
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer" onClick={() => copyCleanToClipboard(result)}>
                              Paragraphe (épuré)
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </CardHeader>
                    <CardContent className="flex-grow pt-6 bg-white overflow-hidden">
                      <AnimatePresence mode="wait">
                        {result ? (
                          <motion.div
                            key={showRaw ? "raw" : "rendered"}
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.98 }}
                            className="h-full"
                          >
                            {showRaw ? (
                              <pre className="p-6 bg-slate-50 rounded-xl border border-slate-100 whitespace-pre-wrap font-mono text-xs text-slate-600 leading-relaxed h-[600px] overflow-auto">
                                {result}
                              </pre>
                            ) : (
                              <div className="p-8 md:p-12 bg-white rounded-xl border border-slate-100 h-full overflow-auto max-h-[600px] shadow-inner">
                                <div className="max-w-[800px] mx-auto">
                                  <div className="mb-12 pb-8 border-b border-slate-100 space-y-4">
                                    <div className="flex items-center justify-between">
                                      <Badge variant="outline" className="text-[10px] uppercase tracking-widest text-slate-400">Livrable Stratégique</Badge>
                                      <span className="text-[10px] text-slate-300 font-mono uppercase tracking-tighter">REF: {new Date().getTime().toString(16).toUpperCase()}</span>
                                    </div>
                                    <h2 className="text-xl font-bold tracking-tight text-slate-900">Spécifications du Prompt</h2>
                                  </div>
                                  <div className="prose prose-slate prose-sm max-w-none prose-headings:text-slate-900 prose-headings:font-bold prose-h2:text-lg prose-h3:text-base prose-p:text-slate-700 prose-li:text-slate-700 prose-code:text-primary prose-code:bg-slate-50 prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-pre:bg-slate-900 prose-pre:text-slate-50">
                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                      {result}
                                    </ReactMarkdown>
                                  </div>
                                  <div className="mt-20 pt-8 border-t border-slate-50 flex justify-between items-center opacity-30">
                                    <span className="text-[10px] font-medium uppercase tracking-widest text-slate-400">Généré par NazahPrompt Pro™</span>
                                    <Sparkles className="w-3 h-3 text-slate-400" />
                                  </div>
                                </div>
                              </div>
                            )}
                          </motion.div>
                        ) : (
                          <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4 py-20">
                            <div className="p-4 bg-slate-50 rounded-full">
                              <Sparkles className="w-12 h-12 opacity-20" />
                            </div>
                            <p className="text-sm font-medium">Aucun prompt généré pour le moment.</p>
                          </div>
                        )}
                      </AnimatePresence>
                    </CardContent>
                    {result && (
                      <CardFooter className="border-t bg-slate-50/30 py-4 gap-2">
                        <DropdownMenu>
                          <DropdownMenuTrigger 
                            className={cn(
                              buttonVariants({ variant: "default" }),
                              "w-full bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center gap-2 group transition-all h-10 px-4 py-2 rounded-md"
                            )}
                          >
                            <Copy className="w-4 h-4 transition-transform group-active:scale-95" />
                            Copier le Prompt™
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-[240px]">
                            <DropdownMenuGroup>
                              <DropdownMenuLabel>Options de copie</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="cursor-pointer" onClick={() => copyToClipboard(result)}>
                                <div className="flex flex-col gap-0.5">
                                  <span className="font-medium">Original</span>
                                  <span className="text-[10px] text-muted-foreground whitespace-normal">Avec Markdown et icônes</span>
                                </div>
                              </DropdownMenuItem>
                              <DropdownMenuItem className="cursor-pointer" onClick={() => copyCleanToClipboard(result)}>
                                <div className="flex flex-col gap-0.5">
                                  <span className="font-medium">Paragraphe épuré</span>
                                  <span className="text-[10px] text-muted-foreground whitespace-normal">Sans icônes ni formatage Markdown</span>
                                </div>
                              </DropdownMenuItem>
                            </DropdownMenuGroup>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </CardFooter>
                    )}
                  </Card>
                </TabsContent>

                <TabsContent value="refine" className="mt-6">
                  <Card className="border-slate-200 shadow-sm">
                    <CardHeader>
                      <CardTitle className="text-lg">Optimisation Continue</CardTitle>
                      <CardDescription>Donnez des instructions supplémentaires pour ajuster le prompt.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Textarea 
                        placeholder="Ex: Rends-le plus court, ajoute un exemple de code..." 
                        className="min-h-[120px] bg-white"
                        value={refineFeedback}
                        onChange={(e) => setRefineFeedback(e.target.value)}
                        disabled={!result}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey && !isGenerating && result) {
                            e.preventDefault();
                            handleRefine();
                          }
                        }}
                      />
                      {isGenerating && progress > 0 && (
                        <div className="w-full space-y-2">
                          <div className="flex justify-between text-[10px] text-slate-400 font-medium uppercase tracking-wider">
                            <span>Affinage en cours...</span>
                            <span>{Math.round(progress)}%</span>
                          </div>
                          <Progress value={progress} className="h-1" />
                        </div>
                      )}
                      <Button 
                        className="w-full bg-slate-900 text-white"
                        onClick={handleRefine}
                        disabled={isGenerating || !result}
                      >
                        {isGenerating ? "Affinage..." : "Appliquer les modifications"}
                      </Button>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>

              {/* History Section (Desktop) */}
              <div className="hidden lg:block">
                <HistorySection history={history} onLoad={loadFromHistory} onClear={clearHistory} onCopy={copyToClipboard} onCopyClean={copyCleanToClipboard} />
              </div>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t bg-white py-8 mt-12">
          <div className="container mx-auto px-4 text-center space-y-4">
            <div className="flex items-center justify-center gap-2 text-slate-400">
              <Sparkles className="w-4 h-4" />
              <span className="text-sm font-medium">Propulsé par Gemini 3 Flash</span>
            </div>
            <p className="text-xs text-slate-400">© 2026 NazahPrompt Pro™. Tous droits réservés.</p>
          </div>
        </footer>

        {/* Dynamic Modals */}
        <Dialog open={activeDialog !== null} onOpenChange={(open) => !open && setActiveDialog(null)}>
          <DialogContent className="sm:max-w-[500px] font-sans">
            <DialogHeader>
              <DialogTitle className="capitalize">
                {activeDialog === 'profile' && "Gérer votre Profil"}
                {activeDialog === 'billing' && "Facturation & Abonnement"}
                {activeDialog === 'settings' && "Paramètres du Compte"}
                {activeDialog === 'notifications' && "Centre de Notifications"}
              </DialogTitle>
              <DialogDescription>
                {activeDialog === 'profile' && "Mettez à jour vos informations personnelles et votre avatar."}
                {activeDialog === 'billing' && "Gérez vos méthodes de paiement et consultez vos factures."}
                {activeDialog === 'settings' && "Configurez vos préférences d'utilisation et de sécurité."}
                {activeDialog === 'notifications' && "Choisissez comment vous souhaitez être informé des activités."}
              </DialogDescription>
            </DialogHeader>
            
            <div className="py-6 min-h-[200px] flex flex-col items-center justify-center text-center space-y-4">
              <div className="p-4 bg-slate-50 rounded-full text-slate-400">
                {activeDialog === 'profile' && <User className="w-8 h-8" />}
                {activeDialog === 'billing' && <CreditCard className="w-8 h-8" />}
                {activeDialog === 'settings' && <Settings className="w-8 h-8" />}
                {activeDialog === 'notifications' && <Bell className="w-8 h-8" />}
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-slate-900">Module en cours de développement</p>
                <p className="text-xs text-slate-500">Cette fonctionnalité sera disponible dans la version 1.1.0</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setActiveDialog(null)}>
                Fermer
              </Button>
            </div>
          </DialogContent>
        </Dialog>
          </motion.div>
        )}
        </AnimatePresence>
      </div>
    </TooltipProvider>
  );
}

function HistorySection({ 
  history, 
  onLoad, 
  onClear,
  onCopy,
  onCopyClean
}: { 
  history: GeneratedPrompt[], 
  onLoad: (e: GeneratedPrompt) => void,
  onClear: () => void,
  onCopy: (text: string) => void,
  onCopyClean: (text: string) => void
}) {
  return (
    <Card className="border-slate-200 shadow-sm overflow-hidden">
      <CardHeader className="bg-slate-50/50 border-b flex flex-row items-center justify-between py-3">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-slate-500" />
          <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">Historique</CardTitle>
        </div>
        {history.length > 0 && (
          <Button variant="ghost" size="sm" className="h-7 text-[10px] text-slate-400 hover:text-red-500" onClick={onClear}>
            <Trash2 className="w-3 h-3 mr-1" /> Effacer
          </Button>
        )}
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[300px]">
          {history.length > 0 ? (
            <div className="divide-y">
              {history.map((entry) => (
                <div
                  key={entry.id}
                  className="w-full p-4 hover:bg-slate-50 transition-colors group border-b last:border-0"
                >
                  <div className="flex justify-between items-center gap-2">
                    <button
                      onClick={() => onLoad(entry)}
                      className="flex-grow text-left group-hover:text-slate-600 transition-colors"
                    >
                      <div className="flex justify-between items-start mb-1">
                        <span className="text-xs font-semibold text-slate-900 truncate pr-4">
                          {entry.originalIdea}
                        </span>
                        <span className="text-[10px] text-slate-400 whitespace-nowrap">
                          {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div className="flex gap-1.5 flex-wrap">
                        <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 capitalize">{entry.config.role}</Badge>
                        <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 capitalize">{entry.config.tone}</Badge>
                      </div>
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        className={cn(
                          buttonVariants({ variant: "ghost", size: "icon" }),
                          "h-8 w-8 text-slate-400 hover:text-slate-900 opacity-0 group-hover:opacity-100 transition-opacity"
                        )}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem className="cursor-pointer" onClick={() => onCopy(entry.result)}>
                          Standard
                        </DropdownMenuItem>
                        <DropdownMenuItem className="cursor-pointer" onClick={() => onCopyClean(entry.result)}>
                          Paragraphe (épuré)
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-400 py-12">
              <p className="text-xs italic">Aucun historique disponible.</p>
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
