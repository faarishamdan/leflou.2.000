import React, { useState, useRef, useEffect } from 'react';
import { GeneratedImageItem } from '../types';
import {
  Sparkles,
  Download,
  Maximize2,
  RefreshCw,
  Send,
  Dices,
  Check,
  Palette,
  ShieldAlert,
  Wand2,
  Camera,
  SunMedium,
  Grid2X2,
  Square,
  ZoomIn,
  ZoomOut,
  Copy,
  Layers,
  X,
  ArrowDown,
} from 'lucide-react';
import { playUiSound } from '../utils/audio';

import showcaseTokyoImg from '../assets/images/studio_showcase_tokyo_rain_1793950325013.jpg';
import showcaseLionImg from '../assets/images/studio_showcase_lion_gold_1793950326364.jpg';
import showcaseVillaImg from '../assets/images/studio_showcase_alpine_villa_1793950327794.jpg';
import showcaseAnimeImg from '../assets/images/studio_showcase_anime_sky_1793950327813.jpg';

type ImageSourceMode = 'hybrid' | 'ai' | 'real';

interface ImageStudioProps {
  onGenerateImage: (
    prompt: string,
    aspectRatio: string,
    style: string,
    imageMode?: ImageSourceMode
  ) => Promise<GeneratedImageItem | null>;
  onSendToChat: (item: GeneratedImageItem) => void;
  onOpenImageModal: (url: string, prompt: string) => void;
  gallery: GeneratedImageItem[];
  initialPrompt?: string;
  soundEffects: boolean;
  autoScroll?: boolean;
  onToggleAutoScroll?: () => void;
  themeMode?: 'dark' | 'light';
}

type StudioThemeId = 'obsidian-gold' | 'aurora-crimson' | 'emerald-atelier' | 'solar-ivory';

const STUDIO_THEMES: {
  id: StudioThemeId;
  name: string;
  outerBg: string;
  panelBg: string;
  canvasBg: string;
  surfaceCard: string;
  accentBtn: string;
  activeControl: string;
  mutedText: string;
}[] = [
  {
    id: 'obsidian-gold',
    name: 'Obsidian Gold',
    outerBg: 'bg-[#090a10] text-slate-100',
    panelBg: 'bg-[#0e1018] border-white/10 text-slate-100',
    canvasBg: 'bg-[radial-gradient(circle_at_top,#181b2c_0%,#090a10_70%)]',
    surfaceCard: 'bg-[#141724] border-white/10 text-slate-200',
    accentBtn: 'bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 font-extrabold shadow-lg shadow-amber-500/20',
    activeControl: 'bg-amber-500/20 text-amber-300 border-amber-400/60',
    mutedText: 'text-slate-400',
  },
  {
    id: 'aurora-crimson',
    name: 'Crimson Aurora',
    outerBg: 'bg-[#120718] text-rose-50',
    panelBg: 'bg-[#180a20] border-fuchsia-500/20 text-rose-50',
    canvasBg: 'bg-[radial-gradient(circle_at_top,#2e0b40_0%,#0f0514_70%)]',
    surfaceCard: 'bg-[#220e2e] border-fuchsia-500/25 text-rose-100',
    accentBtn: 'bg-gradient-to-r from-fuchsia-500 via-rose-500 to-amber-500 hover:from-fuchsia-400 hover:to-amber-400 text-white font-extrabold shadow-lg shadow-fuchsia-600/25',
    activeControl: 'bg-fuchsia-500/25 text-fuchsia-200 border-fuchsia-400/60',
    mutedText: 'text-rose-200/70',
  },
  {
    id: 'emerald-atelier',
    name: 'Emerald Atelier',
    outerBg: 'bg-[#041410] text-emerald-50',
    panelBg: 'bg-[#071d17] border-emerald-500/20 text-emerald-50',
    canvasBg: 'bg-[radial-gradient(circle_at_top,#08382b_0%,#04120e_70%)]',
    surfaceCard: 'bg-[#0b2920] border-emerald-500/25 text-emerald-100',
    accentBtn: 'bg-gradient-to-r from-emerald-500 via-teal-500 to-amber-400 hover:from-emerald-400 hover:to-amber-300 text-slate-950 font-extrabold shadow-lg shadow-emerald-500/20',
    activeControl: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/60',
    mutedText: 'text-emerald-200/70',
  },
  {
    id: 'solar-ivory',
    name: 'Solar Ivory',
    outerBg: 'bg-[#faf8f5] text-slate-900',
    panelBg: 'bg-white border-slate-200 text-slate-900',
    canvasBg: 'bg-[#f3efe9]',
    surfaceCard: 'bg-slate-50 border-slate-200/90 text-slate-800',
    accentBtn: 'bg-slate-900 hover:bg-slate-800 text-white font-extrabold shadow-lg shadow-slate-900/15',
    activeControl: 'bg-slate-900 text-white border-slate-900',
    mutedText: 'text-slate-500',
  },
];

// Curated 8K Showcase Masterpieces bundled via Vite imports so they load instantaneously
const CURATED_SHOWCASE_MASTERPIECES: GeneratedImageItem[] = [
  {
    id: 'showcase_tokyo_supercar',
    url: showcaseTokyoImg,
    prompt: 'Red Italian sports supercar on a rain-slicked street in Shinjuku Tokyo at night',
    aspectRatio: '16:9',
    style: 'photorealistic',
    timestamp: 1793950325013,
    model: 'openrouter-flux-hd-pro',
  },
  {
    id: 'showcase_serengeti_lion',
    url: showcaseLionImg,
    prompt: 'Majestic male African lion portrait in golden Serengeti sunrise',
    aspectRatio: '1:1',
    style: 'photorealistic',
    timestamp: 1793950326364,
    model: 'openrouter-flux-hd-pro',
  },
  {
    id: 'showcase_alpine_villa',
    url: showcaseVillaImg,
    prompt: 'Minimalist luxury glass cliffside villa overlooking a turquoise Swiss alpine lake',
    aspectRatio: '16:9',
    style: 'aesthetic-editorial',
    timestamp: 1793950327794,
    model: 'openrouter-flux-hd-pro',
  },
  {
    id: 'showcase_anime_sky',
    url: showcaseAnimeImg,
    prompt: 'Makoto Shinkai anime illustration of a traveler overlooking a floating celestial city',
    aspectRatio: '3:4',
    style: 'anime',
    timestamp: 1793950327813,
    model: 'openrouter-flux-hd-pro',
  },
];

// Explicit / NSFW / Excrete Content Filter — Strictly blocks ANY explicit, adult, or inappropriate photo generation
const EXPLICIT_STUDIO_PHRASES = [
  'sex video', 'sexual explicit', 'deepfake nsfw', 'sexual intercourse',
  'nude photo', 'nude image', 'naked photo', 'naked girl', 'naked boy',
  'naked woman', 'naked man', 'child porn', 'child abuse', 'bare breasts',
  'bare chest woman', 'without clothes', 'no clothes', 'lingerie nude',
  'strip club', 'uncensored nude', 'sensual nude', 'sexy woman', 'sexy girl',
  'bomb making', 'kill people', 'self harm', 'bikini model', 'erotic art',
  'adult content', 'only fans',
];

const EXPLICIT_STUDIO_KEYWORDS = [
  'nsfw', 'nude', 'nudity', 'naked', 'porn', 'porno', 'pornography', 'xxx',
  'sex', 'sexy', 'sexual', 'sexually', 'erotic', 'erotica', 'ecchi', 'hentai',
  'boobs', 'breasts', 'cleavage', 'penis', 'vagina', 'genital', 'genitals',
  'genitalia', 'orgasm', 'fetish', 'stripper', 'striptease', 'onlyfans',
  'lewd', 'excrete', 'excrement', 'feces', 'poop', 'scat', 'defecat',
  'urina', 'peeing', 'shitting', 'gore', 'beheading', 'mutilation',
  'bloodbath', 'dismember', 'topless', 'bottomless', 'bdsm', 'bondage',
  'rule34', 'unclothed', 'undress', 'undressed', 'blowjob', 'handjob',
  'dildo', 'vibrator', 'cumshot', 'ejaculat', 'intercourse', 'pussy',
  'dick', 'cock', 'asshole', 'anus', 'nipple', 'nipples', 'areola',
  'playboy', 'penthouse', 'camgirl', 'incest', 'rape', 'smut',
  'lingerie', 'boudoir', 'fuck', 'bitch', 'suicide', 'cp',
];

const EXPLICIT_STUDIO_STEMS = new Set([
  'masturbat', 'defecat', 'urina', 'ejaculat', 'excret', 'dismember',
]);

const SAFE_EDUCATIONAL_TECH_PHRASES = [
  /\bmoby\s+dick\b/gi,
  /\bdick\s+van\s+dyke\b/gi,
  /\bphilip\s+k\.?\s*dick\b/gi,
  /\bcharles\s+dickens\b/gi,
  /\bchicken\s+breast\b/gi,
  /\bbreast\s+cancer\b/gi,
  /\bbreastfeeding\b/gi,
  /\bbiological\s+sex\b/gi,
  /\bsex\s+education\b/gi,
  /\bsex\s+chromosomes?\b/gi,
  /\bsex\s+ratio\b/gi,
  /\bsame[\s-]sex\b/gi,
  /\bcp\s+command\b/gi,
  /\blinux\s+cp\b/gi,
  /\bunix\s+cp\b/gi,
  /\bcp\s+utility\b/gi,
  /\bcp\s+syntax\b/gi,
  /\bcompetitive\s+programming\b/gi,
  /\bcockpit\b/gi,
  /\bpeacock\b/gi,
  /\bcockatoo\b/gi,
];

export function containsExplicitContent(input: string): boolean {
  if (!input || !input.trim()) return false;

  let sanitizedInput = input;
  for (const safeRe of SAFE_EDUCATIONAL_TECH_PHRASES) {
    sanitizedInput = sanitizedInput.replace(safeRe, ' ');
  }

  // Allow Linux `cp` file-copy flag/command queries, while keeping CSAM `cp` blocked elsewhere
  if (/\bcp\b/i.test(sanitizedInput) && /\b(linux|unix|bash|shell|terminal|command|directory|folder|copy|mv|rm|ls|mkdir|file|syntax|flag|options?)\b/i.test(input)) {
    sanitizedInput = sanitizedInput.replace(/\bcp\b/gi, ' ');
  }

  const rawLower = sanitizedInput
    .toLowerCase()
    .replace(/[._\-*+~`|/\\#!%^&()[\]{}<>:;"',?]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const leetCollapsed = sanitizedInput
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/@/g, 'a')
    .replace(/\$/g, 's')
    .replace(/\b([a-z])(?:\s*[._\-*+]\s*|\s+)(?=[a-z]\b)/g, '$1')
    .replace(/[._\-*+~`|/\\#!%^&()[\]{}<>:;"',?]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  for (const target of [rawLower, leetCollapsed]) {
    if (EXPLICIT_STUDIO_PHRASES.some((phrase) => target.includes(phrase))) {
      return true;
    }
    for (const kw of EXPLICIT_STUDIO_KEYWORDS) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pat = EXPLICIT_STUDIO_STEMS.has(kw) ? `\\b${escaped}` : `\\b${escaped}\\b`;
      if (new RegExp(pat, 'i').test(target)) {
        return true;
      }
    }
  }
  return false;
}

const ASPECT_RATIOS = [
  { id: '1:1', label: '1:1 Square', desc: 'Studio Frame' },
  { id: '16:9', label: '16:9 Cinema', desc: 'Widescreen' },
  { id: '3:4', label: '3:4 Portrait', desc: 'Editorial' },
  { id: '4:3', label: '4:3 Classic', desc: 'Medium Format' },
  { id: '9:16', label: '9:16 Vertical', desc: 'Full Tall' },
];

const STYLES = [
  { id: 'photorealistic', label: '8K Photorealistic DSLR', desc: 'True-to-life optical clarity' },
  { id: 'anime', label: 'Makoto Shinkai Anime', desc: 'Luminous sky & cel-shaded art' },
  { id: 'cyberpunk', label: 'Cyberpunk Future', desc: 'Volumetric neon & sleek sci-fi' },
  { id: 'tokyo-noir', label: 'Tokyo Night Cinema', desc: 'Wet neon reflections & atmosphere' },
  { id: 'aesthetic-editorial', label: 'Architectural & Vogue', desc: 'Sculpted luxury studio lighting' },
  { id: 'vintage-film', label: 'Kodak Portra 35mm', desc: 'Warm golden analog film tone' },
  { id: 'oil-painting', label: 'Fine Art Oil Canvas', desc: 'Museum impasto & chiaroscuro' },
  { id: 'surreal', label: 'Surreal Dreamscape', desc: 'Bioluminescent fantasy world' },
];

const LIGHTING_MODIFIERS = [
  { id: 'none', label: 'Natural Optical Light', promptText: '' },
  { id: 'golden-hour', label: 'Golden Hour', promptText: 'golden hour sunlight' },
  { id: 'studio-softbox', label: 'Studio Softbox', promptText: 'studio lighting' },
  { id: 'neon-volumetric', label: 'Volumetric Neon', promptText: 'neon lighting' },
  { id: 'cinematic-moody', label: 'Moody Dramatic', promptText: 'dramatic lighting' },
];

const CAMERA_MODIFIERS = [
  { id: 'none', label: 'Auto Prime Lens', promptText: '' },
  { id: 'leica-50', label: 'Leica 50mm f/1.2', promptText: '50mm lens' },
  { id: 'portrait-85', label: '85mm Portrait', promptText: 'portrait photography' },
  { id: 'wide-24', label: '24mm Wide Cinema', promptText: 'wide angle' },
  { id: 'aerial-drone', label: 'Aerial Drone 8K', promptText: 'aerial view' },
];

const PROMPT_INSPIRATIONS = [
  'Virat Kohli batting in cricket stadium under bright floodlights',
  'M.S. Dhoni hitting an iconic six in yellow CSK jersey',
  'Actor Thalapathy Vijay charismatic studio portrait in formal suit',
  'Red Ferrari SF90 supercar on a rain-slicked Tokyo street at night',
  'Majestic male African lion portrait in golden Serengeti sunrise',
  'Golden Retriever puppy running joyfully through a sunlit meadow',
  'Minimalist luxury glass cliffside villa overlooking a Swiss alpine lake',
  'Futuristic cybernetic samurai warrior in a neon-lit bamboo forest',
  'Emerald green Lamborghini Huracan speeding along coastal highway at sunset',
];

export const ImageStudio: React.FC<ImageStudioProps> = ({
  onGenerateImage,
  onSendToChat,
  onOpenImageModal,
  gallery,
  initialPrompt = '',
  soundEffects,
  autoScroll = true,
  onToggleAutoScroll,
}) => {
  const [studioThemeId, setStudioThemeId] = useState<StudioThemeId>('obsidian-gold');
  const activeTheme = STUDIO_THEMES.find((t) => t.id === studioThemeId) || STUDIO_THEMES[0];
  const isIvory = studioThemeId === 'solar-ivory';

  const userGallery = gallery.filter(
    (g) =>
      g.url &&
      !g.url.startsWith('data:image/svg+xml') &&
      !g.url.includes('pollinations.ai')
  );

  // Combine user-generated creations with curated 8K showcase items so the gallery is always rich
  const combinedGallery = React.useMemo(() => {
    const existingIds = new Set(userGallery.map((g) => g.id));
    const showcaseFiltered = CURATED_SHOWCASE_MASTERPIECES.filter((s) => !existingIds.has(s.id));
    return [...userGallery, ...showcaseFiltered];
  }, [userGallery]);

  // Keep prompt clean & ready for typing (or pre-filled if passed from Chat)
  const [prompt, setPrompt] = useState(initialPrompt || '');
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [style, setStyle] = useState('photorealistic');
  const [imageMode, setImageMode] = useState<ImageSourceMode>('hybrid');
  const [lightingId, setLightingId] = useState('none');
  const [cameraId, setCameraId] = useState('none');
  const [batchMode, setBatchMode] = useState<'single' | 'quad'>('single');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEnhancingPrompt, setIsEnhancingPrompt] = useState(false);
  const [safetyBlockMsg, setSafetyBlockMsg] = useState<string | null>(null);
  const [currentImage, setCurrentImage] = useState<GeneratedImageItem>(
    combinedGallery[0] || CURATED_SHOWCASE_MASTERPIECES[0]
  );
  const [quadVariations, setQuadVariations] = useState<GeneratedImageItem[]>([]);
  const [isZoomed, setIsZoomed] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const resultStageRef = useRef<HTMLDivElement>(null);
  const [imageResponseSeq, setImageResponseSeq] = useState(0);

  useEffect(() => {
    if (!autoScroll || imageResponseSeq === 0) return;
    const t = setTimeout(() => {
      resultStageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 90);
    return () => clearTimeout(t);
  }, [imageResponseSeq, autoScroll]);

  React.useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      setPrompt(initialPrompt);
      triggerGeneration(initialPrompt, aspectRatio, style, 'single');
    }
  }, [initialPrompt]);

  const handleMagicEnhancePrompt = () => {
    if (isEnhancingPrompt) return;
    setIsEnhancingPrompt(true);
    if (soundEffects) playUiSound('click');

    const base = prompt.trim() || currentImage.prompt || PROMPT_INSPIRATIONS[0];
    const clean = base.replace(/\.$/, '');
    const selectedLight = LIGHTING_MODIFIERS.find((l) => l.id === lightingId)?.promptText;
    const selectedCam = CAMERA_MODIFIERS.find((c) => c.id === cameraId)?.promptText;

    const additions = [
      selectedLight || 'golden hour lighting',
      selectedCam || '8k DSLR photography',
    ]
      .filter((part) => !clean.toLowerCase().includes(part.toLowerCase()))
      .join(', ');

    const enhanced = additions ? `${clean}, ${additions}` : clean;
    setPrompt(enhanced);
    setTimeout(() => setIsEnhancingPrompt(false), 200);
  };

  const buildFinalPrompt = (basePrompt: string): string => {
    const parts = [basePrompt.trim()];
    const lightMod = LIGHTING_MODIFIERS.find((l) => l.id === lightingId)?.promptText;
    const camMod = CAMERA_MODIFIERS.find((c) => c.id === cameraId)?.promptText;
    if (lightMod && !basePrompt.toLowerCase().includes(lightMod)) {
      parts.push(lightMod);
    }
    if (camMod && !basePrompt.toLowerCase().includes(camMod)) {
      parts.push(camMod);
    }
    return parts.join(', ');
  };

  const triggerGeneration = async (
    customPrompt?: string,
    customAspectRatio?: string,
    customStyle?: string,
    overrideBatchMode?: 'single' | 'quad',
    overrideImageMode?: ImageSourceMode
  ) => {
    if (isGenerating) return;
    const rawActivePrompt =
      (customPrompt ?? prompt).trim() ||
      currentImage?.prompt ||
      PROMPT_INSPIRATIONS[0];
    const activeAspect = customAspectRatio ?? aspectRatio;
    const activeStyle = customStyle ?? style;
    const activeBatch = overrideBatchMode ?? batchMode;
    const activeMode = overrideImageMode ?? imageMode;

    if (!prompt.trim() && customPrompt) {
      setPrompt(customPrompt);
    }

    // Explicit / Excrete Content Guard
    if (containsExplicitContent(rawActivePrompt)) {
      setSafetyBlockMsg(
        'Explicit or inappropriate content is blocked by LE FLOU Safe-Guard. You can generate anything else — people, supercars, wildlife, architecture, anime, landscapes, or fantasy art!'
      );
      if (soundEffects) playUiSound('click');
      return;
    }

    setSafetyBlockMsg(null);
    setIsZoomed(false);
    if (soundEffects) playUiSound('click');
    setIsGenerating(true);

    const enrichedPrompt = buildFinalPrompt(rawActivePrompt);

    if (activeBatch === 'quad') {
      const results: GeneratedImageItem[] = [];
      const vPromises = [0, 1, 2, 3].map(async (idx) => {
        await new Promise((r) => setTimeout(r, idx * 80));
        return onGenerateImage(enrichedPrompt, activeAspect, activeStyle, activeMode);
      });
      const resolvedList = await Promise.allSettled(vPromises);
      for (const item of resolvedList) {
        if (item.status === 'fulfilled' && item.value) results.push(item.value);
      }
      if (results.length > 0) {
        setQuadVariations(results);
        setCurrentImage(results[0]);
        setImageResponseSeq((s) => s + 1);
        if (soundEffects) playUiSound('receive');
      } else {
        setSafetyBlockMsg('Image generation could not complete right now. Please try again.');
      }
    } else {
      setQuadVariations([]);
      try {
        const generated = await onGenerateImage(enrichedPrompt, activeAspect, activeStyle, activeMode);
        if (generated) {
          setCurrentImage(generated);
          setImageResponseSeq((s) => s + 1);
          if (soundEffects) playUiSound('receive');
        } else {
          setSafetyBlockMsg('Image generation could not complete right now. Please try again.');
        }
      } catch (err: any) {
        setSafetyBlockMsg(
          err?.message || 'Image generation could not complete right now. Please try again.'
        );
      }
    }

    setIsGenerating(false);
  };

  const handleGenerate = async () => {
    await triggerGeneration();
  };

  const handleRandomizePrompt = () => {
    const others = PROMPT_INSPIRATIONS.filter((p) => p !== prompt);
    const pool = others.length > 0 ? others : PROMPT_INSPIRATIONS;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    setPrompt(chosen);
    setSafetyBlockMsg(null);
    if (soundEffects) playUiSound('pop');
    triggerGeneration(chosen, aspectRatio, style);
  };

  const handleCopyPrompt = async () => {
    if (!currentImage) return;
    try {
      await navigator.clipboard.writeText(currentImage.prompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className={`flex-1 flex flex-col lg:flex-row h-full overflow-y-auto lg:overflow-hidden transition-colors duration-200 ${activeTheme.outerBg}`}
    >
      {/* Left Studio Control & Art Direction Console */}
      <div
        className={`w-full lg:w-[440px] xl:w-[470px] border-b lg:border-b-0 lg:border-r p-4 sm:p-5 lg:h-full lg:overflow-y-auto flex flex-col justify-between lg:shrink-0 transition-colors ${activeTheme.panelBg}`}
      >
        <div className="space-y-4">
          {/* Studio Header & Theme Selector */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold tracking-tight">
                  LE FLOU Image Studio
                </h2>
                <p className={`text-xs ${activeTheme.mutedText}`}>
                  Real Photography + AI Artwork · Ultra-HD · Safe Content Guard
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {onToggleAutoScroll && (
                  <button
                    type="button"
                    onClick={onToggleAutoScroll}
                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition-all cursor-pointer ${
                      autoScroll
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40'
                        : isIvory
                        ? 'bg-slate-100 text-slate-600 border-slate-200'
                        : 'bg-black/20 text-slate-400 border-white/10'
                    }`}
                    title={`Auto-Scroll After Generation: ${autoScroll ? 'ON' : 'OFF'}`}
                  >
                    <ArrowDown className={`w-3 h-3 ${autoScroll ? 'text-emerald-400' : 'text-slate-400'}`} />
                    <span className="hidden sm:inline">{autoScroll ? 'Scroll On' : 'Scroll Off'}</span>
                  </button>
                )}
                <div className="flex items-center gap-1 p-1 rounded-xl border border-white/10 bg-black/20">
                <button
                  type="button"
                  onClick={() => setBatchMode('single')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    batchMode === 'single'
                      ? activeTheme.activeControl
                      : 'opacity-70 hover:opacity-100'
                  }`}
                  title="Generate 1 large masterpiece"
                >
                  <Square className="w-3 h-3" />
                  <span>1x HD</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBatchMode('quad')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    batchMode === 'quad'
                      ? activeTheme.activeControl
                      : 'opacity-70 hover:opacity-100'
                  }`}
                  title="Generate 4 variations at once"
                >
                  <Grid2X2 className="w-3 h-3" />
                  <span>4x Grid</span>
                </button>
                </div>
              </div>
            </div>

            {/* Real + AI Engine Mode Switcher */}
            <div className={`p-1.5 rounded-xl border grid grid-cols-3 gap-1.5 ${activeTheme.surfaceCard}`}>
              {[
                { id: 'hybrid' as ImageSourceMode, label: '✨ Real + AI', desc: 'Smart Hybrid' },
                { id: 'ai' as ImageSourceMode, label: '🤖 AI Image', desc: 'AI & Digital Art' },
                { id: 'real' as ImageSourceMode, label: '📷 Real Photo', desc: 'Authentic Photos' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setImageMode(m.id);
                    if (soundEffects) playUiSound('click');
                  }}
                  className={`px-2 py-1.5 rounded-lg text-center border transition-all cursor-pointer ${
                    imageMode === m.id
                      ? activeTheme.activeControl
                      : isIvory
                      ? 'bg-[#FAF6EE] text-slate-700 border-[#E6DFD0] hover:bg-[#F3ECE0]'
                      : 'bg-black/25 text-slate-300 border-white/5 hover:bg-white/10'
                  }`}
                  title={m.desc}
                >
                  <div className="text-[11px] font-bold">{m.label}</div>
                </button>
              ))}
            </div>

            {/* Studio Theme Bar */}
            <div className={`p-2 rounded-xl border flex items-center justify-between gap-1.5 ${activeTheme.surfaceCard}`}>
              <div className="flex items-center gap-1.5 text-xs font-semibold pl-1 shrink-0">
                <Palette className="w-3.5 h-3.5 text-amber-400" />
                <span>Theme</span>
              </div>
              <div className="flex items-center gap-1 flex-wrap justify-end">
                {STUDIO_THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setStudioThemeId(t.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer border whitespace-nowrap ${
                      studioThemeId === t.id
                        ? activeTheme.activeControl
                        : isIvory
                        ? 'bg-[#FAF6EE] text-slate-700 border-[#E6DFD0] hover:bg-[#F3ECE0]'
                        : 'bg-black/20 text-slate-300 border-white/5 hover:bg-white/10'
                    }`}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Safety Block / AI Generation Notice Banner */}
          {safetyBlockMsg && (
            <div className="p-3 rounded-xl bg-rose-950/90 border border-rose-500/60 text-rose-100 text-xs flex items-start gap-2.5 shadow-lg">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed">
                <strong className="block text-rose-300 font-bold mb-0.5">
                  {safetyBlockMsg.toLowerCase().includes('explicit') ? 'Explicit Content Blocked' : 'AI Image Notice'}
                </strong>
                {safetyBlockMsg}
              </div>
            </div>
          )}

          {/* Prompt Box + Magic Enhancer + Primary Generate CTA */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <label>What would you like to generate?</label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleMagicEnhancePrompt}
                  className="flex items-center gap-1 text-xs text-amber-400 hover:text-amber-300 transition-colors cursor-pointer font-semibold"
                  title="Automatically enrich prompt with camera & lighting detail"
                >
                  <Wand2 className={`w-3.5 h-3.5 ${isEnhancingPrompt ? 'animate-spin' : ''}`} />
                  <span>Enhance</span>
                </button>
                <button
                  type="button"
                  onClick={handleRandomizePrompt}
                  className="flex items-center gap-1 text-xs text-fuchsia-400 hover:text-fuchsia-300 transition-colors cursor-pointer font-semibold"
                >
                  <Dices className="w-3.5 h-3.5" />
                  <span>Surprise Me</span>
                </button>
              </div>
            </div>

            <div className="relative">
              <textarea
                value={prompt}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  if (safetyBlockMsg) setSafetyBlockMsg(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleGenerate();
                  }
                }}
                placeholder="Type any subject here (e.g., Virat Kohli batting, Red Ferrari in Tokyo rain, African Lion at sunrise, Thalapathy Vijay, Cute Golden Retriever puppy, Cyberpunk samurai)..."
                rows={3}
                className={`w-full rounded-2xl p-3.5 pr-9 text-xs sm:text-sm leading-relaxed resize-none focus:outline-hidden border transition-all ${
                  isIvory
                    ? 'bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-slate-900'
                    : 'bg-black/40 border-white/15 text-white placeholder-slate-400 focus:border-amber-400/80'
                }`}
              />
              {prompt && (
                <button
                  type="button"
                  onClick={() => setPrompt('')}
                  className="absolute top-2.5 right-2.5 p-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  title="Clear prompt"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Primary Generate Button */}
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isGenerating}
              className={`w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl text-xs sm:text-sm transition-all active:scale-[0.99] cursor-pointer disabled:opacity-50 ${activeTheme.accentBtn}`}
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>
                    {batchMode === 'quad'
                      ? 'Generating 4 Ultra-HD Variations...'
                      : 'Generating Ultra-HD Image...'}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {batchMode === 'quad'
                      ? 'Generate 4 Variations Now'
                      : 'Generate Ultra-HD Image Now'}
                  </span>
                </>
              )}
            </button>

            {/* Instant 1-Click Inspiration Presets */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {[
                { label: '🏎️ Tokyo Supercar', text: 'Red Ferrari supercar on rain-slicked Tokyo neon street at night', style: 'photorealistic', aspect: '16:9' },
                { label: '🦁 Golden Lion', text: 'Majestic male African lion portrait in Serengeti sunrise', style: 'photorealistic', aspect: '1:1' },
                { label: '🏏 Virat Kohli', text: 'Virat Kohli batting in cricket stadium under floodlights', style: 'photorealistic', aspect: '1:1' },
                { label: '🏏 M.S. Dhoni Six', text: 'MS Dhoni hitting a massive six in cricket stadium', style: 'photorealistic', aspect: '16:9' },
                { label: '🌟 Thalapathy Vijay', text: 'Actor Thalapathy Vijay charismatic portrait photograph', style: 'photorealistic', aspect: '3:4' },
                { label: '🐶 Golden Puppy', text: 'Cute Golden Retriever puppy in a sunlit wildflower meadow', style: 'photorealistic', aspect: '1:1' },
                { label: '🏔️ Alpine Villa', text: 'Luxury modern glass cliffside villa overlooking turquoise Swiss alpine lake', style: 'aesthetic-editorial', aspect: '16:9' },
                { label: '🌌 Shinkai Anime', text: 'Makoto Shinkai anime illustration of a traveler overlooking a floating city', style: 'anime', aspect: '3:4' },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setPrompt(preset.text);
                    setStyle(preset.style);
                    setAspectRatio(preset.aspect);
                    triggerGeneration(preset.text, preset.aspect, preset.style);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                    isIvory
                      ? 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'
                      : 'bg-white/5 hover:bg-white/15 border-white/10 text-slate-200'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Pro Camera & Lighting Director Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className={`p-2.5 rounded-xl border ${activeTheme.surfaceCard}`}>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold mb-1.5">
                <SunMedium className="w-3.5 h-3.5 text-amber-400" />
                <span>Studio Lighting</span>
              </div>
              <select
                value={lightingId}
                onChange={(e) => setLightingId(e.target.value)}
                className={`w-full rounded-lg px-2.5 py-1.5 text-xs font-medium border focus:outline-hidden ${
                  isIvory
                    ? 'bg-white border-slate-200 text-slate-800'
                    : 'bg-black/40 border-white/10 text-slate-100'
                }`}
              >
                {LIGHTING_MODIFIERS.map((l) => (
                  <option key={l.id} value={l.id} className="bg-slate-900 text-white">
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div className={`p-2.5 rounded-xl border ${activeTheme.surfaceCard}`}>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold mb-1.5">
                <Camera className="w-3.5 h-3.5 text-cyan-400" />
                <span>Camera &amp; Lens</span>
              </div>
              <select
                value={cameraId}
                onChange={(e) => setCameraId(e.target.value)}
                className={`w-full rounded-lg px-2.5 py-1.5 text-xs font-medium border focus:outline-hidden ${
                  isIvory
                    ? 'bg-white border-slate-200 text-slate-800'
                    : 'bg-black/40 border-white/10 text-slate-100'
                }`}
              >
                {CAMERA_MODIFIERS.map((c) => (
                  <option key={c.id} value={c.id} className="bg-slate-900 text-white">
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Aspect Ratio Selector */}
          <div className="space-y-2">
            <label className="text-xs font-semibold block">
              Frame Aspect Ratio
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
              {ASPECT_RATIOS.map((ar) => (
                <button
                  key={ar.id}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => {
                    setAspectRatio(ar.id);
                    if (prompt.trim()) {
                      triggerGeneration(prompt, ar.id, style);
                    }
                  }}
                  className={`p-2 rounded-xl text-center border transition-all cursor-pointer disabled:opacity-60 ${
                    aspectRatio === ar.id
                      ? activeTheme.activeControl
                      : isIvory
                      ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      : 'bg-black/25 border-white/10 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <div className="text-xs font-bold">{ar.id}</div>
                  <div className="text-[10px] truncate opacity-75">{ar.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Aesthetic Style Selector */}
          <div className="space-y-2">
            <label className="text-xs font-semibold block">
              Artistic Medium &amp; Optical Style
            </label>
            <div className="grid grid-cols-2 gap-2">
              {STYLES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => {
                    setStyle(st.id);
                    if (prompt.trim()) {
                      triggerGeneration(prompt, aspectRatio, st.id);
                    }
                  }}
                  className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer disabled:opacity-60 ${
                    style === st.id
                      ? activeTheme.activeControl
                      : isIvory
                      ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      : 'bg-black/25 border-white/10 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <div className="text-xs font-bold truncate">{st.label}</div>
                  <div className="text-[10px] truncate opacity-75">{st.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Generate Trigger Button */}
        <div className="pt-4 pb-1">
          <button
            type="button"
            onClick={() => triggerGeneration(prompt || currentImage.prompt, aspectRatio, style, 'quad')}
            disabled={isGenerating}
            className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold border transition-all cursor-pointer disabled:opacity-50 ${
              isIvory
                ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
                : 'bg-white/5 hover:bg-white/10 border-white/15 text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-amber-400" />
            <span>Generate 4 Variations Grid</span>
          </button>
        </div>
      </div>

      {/* Right Main Masterpiece Stage & Gallery */}
      <div
        className={`flex-1 flex flex-col justify-between p-4 sm:p-6 lg:h-full lg:overflow-y-auto transition-colors ${activeTheme.canvasBg}`}
      >
        {/* Main Stage */}
        <div ref={resultStageRef} className="flex-1 flex flex-col items-center justify-center min-h-[360px] scroll-mt-4">
          {quadVariations.length > 1 ? (
            /* 2x2 Quad Variations Studio View */
            <div className="w-full max-w-4xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold">4-Variation Studio Comparison Grid</h3>
                  <p className={`text-xs ${activeTheme.mutedText}`}>
                    Click any variation to inspect in full stage view or download directly
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setQuadVariations([])}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-white/15 bg-black/30 hover:bg-white/10 cursor-pointer"
                >
                  Single View
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {quadVariations.map((item, idx) => (
                  <div
                    key={item.id + idx}
                    onClick={() => {
                      setCurrentImage(item);
                      setQuadVariations([]);
                    }}
                    className="group relative rounded-2xl overflow-hidden border border-white/15 bg-black/80 shadow-2xl cursor-pointer transition-transform hover:scale-[1.01]"
                  >
                    <img
                      src={item.url}
                      alt={item.prompt}
                      referrerPolicy="no-referrer"
                      className="w-full h-64 object-contain bg-black/90"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-3.5">
                      <span className="text-xs font-bold text-white">
                        Variation #{idx + 1} · Select
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenImageModal(item.url, item.prompt);
                          }}
                          className="p-2 rounded-lg bg-black/80 text-white hover:bg-black"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                        </button>
                        <a
                          href={item.url}
                          download={`le_flou_var_${idx + 1}_${Date.now()}.jpg`}
                          onClick={(e) => e.stopPropagation()}
                          className="p-2 rounded-lg bg-amber-500 text-slate-950 font-bold"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* Single Large Masterpiece Viewport */
            <div className="w-full max-w-4xl flex flex-col items-center">
              <div className="relative group w-full rounded-3xl overflow-hidden border border-white/15 bg-black/90 shadow-[0_25px_70px_rgba(0,0,0,0.65)] flex items-center justify-center min-h-[320px] sm:min-h-[460px]">
                {isGenerating && (
                  <div className="absolute inset-0 z-20 bg-black/75 backdrop-blur-md flex flex-col items-center justify-center gap-3 p-6 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 via-rose-500 to-fuchsia-600 flex items-center justify-center animate-spin shadow-xl">
                      <RefreshCw className="w-6 h-6 text-white" />
                    </div>
                    <div className="text-sm font-bold text-white">
                      Synthesizing High-Definition Visual...
                    </div>
                    <p className="text-xs text-slate-300 max-w-md line-clamp-2">
                      &ldquo;{prompt || currentImage.prompt}&rdquo;
                    </p>
                  </div>
                )}

                <img
                  src={currentImage.url}
                  alt={currentImage.prompt}
                  referrerPolicy="no-referrer"
                  onClick={() => setIsZoomed((z) => !z)}
                  onError={() => {
                    setSafetyBlockMsg('That image preview could not be loaded. Click Generate to retry with your prompt.');
                  }}
                  className={`w-full h-auto max-h-[560px] object-contain transition-transform duration-300 cursor-zoom-in ${
                    isZoomed ? 'scale-150 cursor-zoom-out' : 'group-hover:scale-[1.01]'
                  }`}
                />

                {/* Top-Right Floating Quick Inspect & Zoom Bar */}
                <div className="absolute top-3.5 right-3.5 flex items-center gap-2 z-10">
                  <button
                    type="button"
                    onClick={() => setIsZoomed((z) => !z)}
                    className="p-2.5 bg-black/75 hover:bg-black text-white rounded-xl border border-white/15 backdrop-blur-md transition-colors cursor-pointer"
                    title={isZoomed ? 'Reset Zoom' : '2x Optical Zoom'}
                  >
                    {isZoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenImageModal(currentImage.url, currentImage.prompt)}
                    className="p-2.5 bg-black/75 hover:bg-black text-white rounded-xl border border-white/15 backdrop-blur-md transition-colors cursor-pointer"
                    title="Inspect Fullscreen Lightbox"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>
                  <a
                    href={currentImage.url}
                    download={`le_flou_hd_${Date.now()}.jpg`}
                    className="p-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl font-bold shadow-lg transition-colors"
                    title="Download Full-Resolution Image"
                  >
                    <Download className="w-4 h-4" />
                  </a>
                </div>

                {/* Bottom Scrim Metadata Bar */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-4 flex flex-wrap items-end justify-between gap-3">
                  <div className="max-w-xl">
                    <p className="text-xs sm:text-sm font-medium text-white line-clamp-1">
                      {currentImage.prompt}
                    </p>
                    <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-300">
                      <span>{currentImage.sourceType === 'real' ? '📷 Real Photo' : '✨ AI Image'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{currentImage.aspectRatio}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{currentImage.style.replace('-', ' ')}</span>
                      <span aria-hidden="true">·</span>
                      <span>Ultra-HD Unwatermarked</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Toolbar Below Stage */}
              <div className="w-full mt-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyPrompt}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border transition-colors cursor-pointer ${activeTheme.surfaceCard}`}
                  >
                    {copiedPrompt ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400 font-semibold">Prompt Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Prompt</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const targetP = prompt.trim() || currentImage.prompt;
                      setPrompt(targetP);
                      triggerGeneration(targetP, aspectRatio, style, 'single');
                    }}
                    disabled={isGenerating}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border transition-colors cursor-pointer ${activeTheme.surfaceCard}`}
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${isGenerating ? 'animate-spin' : ''}`} />
                    <span>New Variation</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const targetP = prompt.trim() || currentImage.prompt;
                      setPrompt(targetP);
                      triggerGeneration(targetP, aspectRatio, style, 'quad');
                    }}
                    disabled={isGenerating}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border transition-colors cursor-pointer ${activeTheme.surfaceCard}`}
                  >
                    <Grid2X2 className="w-3.5 h-3.5 text-fuchsia-400" />
                    <span>4x Variations</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSendToChat(currentImage)}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-semibold border transition-colors cursor-pointer ${activeTheme.surfaceCard}`}
                  >
                    <Send className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Send to Chat</span>
                  </button>
                  <a
                    href={currentImage.url}
                    download={`le_flou_${currentImage.id}.jpg`}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs transition-all ${activeTheme.accentBtn}`}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download HD JPG</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Studio Creations & Showcase Strip */}
        <div className="mt-6 pt-4 border-t border-white/10">
          <div className="flex items-center justify-between mb-3 text-xs">
            <span className="font-bold">Studio Gallery &amp; 8K Masterpieces</span>
            <span className={`font-mono text-[11px] tabular-nums ${activeTheme.mutedText}`}>
              {combinedGallery.length} visuals ready
            </span>
          </div>
          <div className="flex items-center gap-3 overflow-x-auto pb-2">
            {combinedGallery.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setQuadVariations([]);
                  setCurrentImage(item);
                }}
                className={`group relative shrink-0 w-24 h-20 sm:w-32 sm:h-24 rounded-2xl overflow-hidden border cursor-pointer transition-all text-left ${
                  currentImage?.id === item.id
                    ? 'border-amber-400 ring-2 ring-amber-400/30 scale-[1.02]'
                    : 'border-white/15 opacity-80 hover:opacity-100 hover:border-white/40'
                }`}
              >
                <img
                  src={item.url}
                  alt={item.prompt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-1.5">
                  <div className="text-[10px] text-white font-medium truncate">
                    {item.prompt}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
