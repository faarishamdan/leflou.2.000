import React, { useState, useEffect, useRef } from 'react';
import { PresentationDeck, SlideItem, PresentationTypography, UserProfile, CREDIT_COSTS } from '../types';
import {
  Presentation,
  Sparkles,
  Download,
  Play,
  Plus,
  Trash2,
  Copy,
  ChevronLeft,
  ChevronRight,
  Sliders,
  Palette,
  FileText,
  CheckCircle2,
  Loader2,
  Edit3,
  Layers,
  ArrowUp,
  ArrowDown,
  Info,
  Type,
  LayoutTemplate,
  AlignCenter,
  AlignLeft,
  X,
  Image as ImageIcon,
  Upload,
  PlusCircle,
  Link,
  Eye,
  Camera
} from 'lucide-react';
import pptxgen from 'pptxgenjs';
import { hasUnlimitedCredits, deductUserCredits, getMaxAllowedSlides } from '../utils/storage';
import { speakText, stopSpeech } from '../utils/audio';
import { generateStructuredDeck } from '../utils/deckParser';
import { containsExplicitContent } from './ImageStudio';
import { NexaLogo } from './NexaLogo';

interface PptMakerProps {
  onOpenImageStudio?: (prompt: string) => void;
  soundEffects?: boolean;
  autoScroll?: boolean;
  onToggleAutoScroll?: () => void;
  currentUser?: UserProfile;
  onUpdateUser?: (u: UserProfile) => void;
  onOpenSubscription?: (reason?: string) => void;
}

const SAMPLE_TOPICS = [
  { label: 'Autonomous AI Agents 2026', desc: 'Enterprise architecture & agentic workflows' },
  { label: 'Startup Seed Pitch Deck', desc: 'Market size, traction, business model & ask' },
  { label: 'Fintech & Modern Banking', desc: 'Decentralized ledgers, instant settlements & security' },
  { label: 'Quantum Computing Breakthroughs', desc: 'Hardware scaling, quantum supremacy & roadmap' },
  { label: 'Luxury Brand Strategy 2026', desc: 'High-craft digital exclusivity & omnichannel growth' },
  { label: 'Climate Tech & Renewable Grid', desc: 'Energy storage, microgrids & carbon capture' },
];

export interface DeckTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  theme: PresentationDeck['theme'];
  typography: PresentationTypography;
  deck: PresentationDeck;
}

export const TEMPLATE_COLLECTION: DeckTemplate[] = [
  {
    id: 'startup-pitch',
    name: '🚀 Startup Seed Pitch Deck',
    category: 'Venture & Pitch',
    description: 'Crisp, persuasive pitch deck format designed for angel and venture investors.',
    theme: 'obsidian',
    typography: { fontFamily: 'sans', titleSize: 'lg', bodySize: 'md', alignment: 'left' },
    deck: {
      id: 'template_startup',
      title: 'Next-Gen Autonomous Enterprise Platform',
      topic: 'Startup Seed Round Pitch',
      theme: 'obsidian',
      typography: { fontFamily: 'sans', titleSize: 'lg', bodySize: 'md', alignment: 'left' },
      slides: [
        {
          id: 's1',
          layout: 'title',
          badge: '01 / SEED ROUND',
          title: 'Autonomous Enterprise Engine',
          subtitle: 'The intelligent operating system automating corporate workflows in real time',
          customSentences: [
            'Empowering Fortune 500 enterprises to eliminate operational latency with verifiable autonomous agents.',
          ],
          presenterNotes: 'Hook the investors immediately with the $40B market opportunity and our unfair advantage.',
        },
        {
          id: 's2',
          layout: 'split',
          badge: '02 / PROBLEM & SOLUTION',
          title: 'The Pain: Fragmentation vs. Unified Autonomous Flow',
          leftColumn: {
            title: 'Legacy Enterprise Friction',
            points: [
              '8+ disconnected SaaS tools per employee causing workflow loss',
              'Manual copy-pasting of data creating 22% error rates',
              'Slow reaction times costing $3.2M annually per mid-tier firm',
            ],
          },
          rightColumn: {
            title: 'Our Autonomous Solution',
            points: [
              'Unified AI reasoning engine connecting all internal databases',
              'Zero-code real-time automated action agents',
              'Sub-second execution with verifiable audit trails',
            ],
          },
          presenterNotes: 'Contrast the acute pain point against our defensible IP and software architecture.',
        },
        {
          id: 's3',
          layout: 'metrics',
          badge: '03 / TRACTION',
          title: 'Early Market Validation & Growth',
          metrics: [
            { label: 'Annual Recurring Run-Rate', value: '$2.8M', subtext: '3.4x YoY Growth' },
            { label: 'Net Revenue Retention', value: '142%', subtext: 'Enterprise cohort' },
            { label: 'Payback Period', value: '< 4 Mo', subtext: 'Exceptional capital efficiency' },
          ],
          customSentences: [
            'Consistent quarter-over-quarter expansion driven entirely by organic enterprise word of mouth.',
          ],
          presenterNotes: 'Emphasize the strong net retention indicating high product stickiness and word-of-mouth.',
        },
        {
          id: 's4',
          layout: 'bullets',
          badge: '04 / MOAT & TECH',
          title: 'Proprietary Architectural Moat',
          bullets: [
            'Patented Multi-Agent Orchestration: Asynchronous event loop with deterministic guardrails.',
            'Private On-Premises & Hybrid VPC Deployments: Banking-grade compliance out of the box.',
            'Flywheel Data Effect: Enterprise workflows get smarter with every automated decision cycle.',
          ],
          presenterNotes: 'Walk through why competitors cannot easily clone this pipeline without our specialized training weights.',
        },
        {
          id: 's5',
          layout: 'conclusion',
          badge: '05 / THE ASK',
          title: 'Funding Ask & Milestones',
          subtitle: 'Raising $3.5M Seed to scale engineering and enterprise sales',
          bullets: [
            '60% Engineering: Scale core AI infrastructure and real-time connector ecosystem',
            '25% Enterprise Go-To-Market: Expand enterprise pilots across Fortune 500',
            '15% Operations & Compliance: SOC2 Type II, ISO27001, and global regulatory certifications',
          ],
          presenterNotes: 'Close with confidence, highlight runway (24 months), and open the floor for investor questions.',
        },
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
  },
  {
    id: 'executive-qbr',
    name: '💼 Executive Business Review (QBR)',
    category: 'Corporate & Strategy',
    description: 'High-level executive deck for board meetings, leadership syncs, and quarterly reviews.',
    theme: 'luxury-gold',
    typography: { fontFamily: 'serif', titleSize: 'lg', bodySize: 'md', alignment: 'left' },
    deck: {
      id: 'template_qbr',
      title: 'Q3 Executive Performance & Strategic Outlook',
      topic: 'Quarterly Executive Review',
      theme: 'luxury-gold',
      typography: { fontFamily: 'serif', titleSize: 'lg', bodySize: 'md', alignment: 'left' },
      slides: [
        {
          id: 'q1',
          layout: 'title',
          badge: 'EXECUTIVE BRIEFING',
          title: 'Q3 Strategic Performance Review',
          subtitle: 'Operational excellence, commercial acceleration, and 2026 expansion roadmap',
          presenterNotes: 'Welcome the Board of Directors and key leadership partners to the Q3 executive briefing.',
        },
        {
          id: 'q2',
          layout: 'metrics',
          badge: 'FINANCIAL SNAPSHOT',
          title: 'Key Financial & Operational Metrics',
          metrics: [
            { label: 'Gross Margin', value: '78.4%', subtext: '+320 bps quarter-on-quarter' },
            { label: 'Operating Cash Flow', value: '$14.2M', subtext: 'Cash flow positive' },
            { label: 'Customer CSAT', value: '98.6%', subtext: 'Highest recorded benchmark' },
          ],
          presenterNotes: 'Walk through the margin expansion driven by automation and reduced infrastructure costs.',
        },
        {
          id: 'q3',
          layout: 'split',
          badge: 'PERFORMANCE ANALYSIS',
          title: 'Strategic Wins vs. Operational Friction',
          leftColumn: {
            title: 'Q3 Core Achievements',
            points: [
              'Exceeded revenue forecast by 14% across top enterprise accounts',
              'Successfully launched automated self-serve onboarding tier',
              'Recruited top engineering and go-to-market leaders',
            ],
          },
          rightColumn: {
            title: 'Mitigated Roadblocks',
            points: [
              'Supply chain lead-times reduced from 6 weeks to 8 business days',
              'Consolidated redundant cloud tooling, cutting $420k quarterly waste',
              'Implemented rigorous SLA protocols across all customer tiers',
            ],
          },
          presenterNotes: 'Be candid about early quarter supply challenges and show how swiftly leadership responded.',
        },
        {
          id: 'q4',
          layout: 'bullets',
          badge: 'STRATEGIC PRIORITIES',
          title: 'Q4 Core Execution Objectives',
          bullets: [
            'Tier 1 Regional Expansion: Accelerate market entry into European and APAC financial centers.',
            'Product Innovation: Release next-generation predictive intelligence suite in November.',
            'Enterprise Customer Success: Deepen account penetration with high-touch executive sponsorship.',
          ],
          presenterNotes: 'Highlight the disciplined focus on just 3 strategic pillars rather than diluting efforts.',
        },
        {
          id: 'q5',
          layout: 'conclusion',
          badge: 'LOOKING AHEAD',
          title: 'Summary & Leadership Alignment',
          subtitle: 'Well positioned to achieve our FY2026 milestone targets',
          bullets: [
            'All division heads aligned on capital efficiency and profitability',
            'Strong cash reserves providing 36+ months of operating runway',
            'Reaffirming FY revenue guidance of $52M with positive EBITDA',
          ],
          presenterNotes: 'Thank the leadership team and invite board members for discussion.',
        },
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
  },
  {
    id: 'ai-agents-tech',
    name: '🤖 AI & Autonomous Agents 2026',
    category: 'Technology & AI',
    description: 'Technical and architectural deep dive on autonomous agents, neural workflows, and scaling.',
    theme: 'emerald',
    typography: { fontFamily: 'mono', titleSize: 'md', bodySize: 'sm', alignment: 'left' },
    deck: {
      id: 'template_ai_tech',
      title: 'Agentic Intelligence: System Architecture 2026',
      topic: 'Autonomous AI Agents Architecture',
      theme: 'emerald',
      typography: { fontFamily: 'mono', titleSize: 'md', bodySize: 'sm', alignment: 'left' },
      slides: [
        {
          id: 'a1',
          layout: 'title',
          badge: '01 / TECHNICAL KEYNOTE',
          title: 'Autonomous Agentic Architectures',
          subtitle: 'Next-Generation Multi-Agent Swarms, Tool-Use & Deterministic Validation',
          presenterNotes: 'Set the tone: moving past simple chatbots into self-healing, multi-step agent systems.',
        },
        {
          id: 'a2',
          layout: 'split',
          badge: '02 / ARCHITECTURAL SHIFT',
          title: 'Monolithic Models vs. Agentic Networks',
          leftColumn: {
            title: 'Single Model Limitations',
            points: [
              'Context window degradation and hallucination accumulation',
              'Zero native rollback on multi-step API failures',
              'Prohibitive compute cost on complex iterative tasks',
            ],
          },
          rightColumn: {
            title: 'Agentic Network Superiority',
            points: [
              'Specialized sub-agents with dedicated tools & prompt schemas',
              'Server-authoritative state machine with checkpoint rollback',
              'Parallelized execution reducing task completion time by 75%',
            ],
          },
          presenterNotes: 'Explain why single large models fail at production workflows without an agent coordinator.',
        },
        {
          id: 'a3',
          layout: 'metrics',
          badge: '03 / BENCHMARKS',
          title: 'Empirical Benchmark Improvements',
          metrics: [
            { label: 'Accuracy SLA', value: '99.4%', subtext: 'In code & data extraction' },
            { label: 'Latency P99', value: '420ms', subtext: 'Optimized neural inference' },
            { label: 'Throughput', value: '10k RPS', subtext: 'Distributed edge mesh' },
          ],
          presenterNotes: 'Review the rigorous benchmark datasets tested across 500,000 real-world API invocations.',
        },
        {
          id: 'a4',
          layout: 'bullets',
          badge: '04 / DEPLOYMENT PILLARS',
          title: 'Production Guardrails & Sandboxing',
          bullets: [
            'Strict Semantic Firewalls: Prevents prompt injection and parameter exfiltration in real time.',
            'Dry-Run Verification: All mutating database actions require pre-flight schema validation.',
            'Deterministic Telemetry: Full trace replay allows deterministic bug debugging at exact execution frames.',
          ],
          presenterNotes: 'Reassure security engineers that agent actions are tightly audited and bounded.',
        },
        {
          id: 'a5',
          layout: 'conclusion',
          badge: '05 / FUTURE VISION',
          title: 'Roadmap to Continuous Self-Evolution',
          subtitle: 'Built by Arkeon Studios — Founder Faaris Hamdan, CEO Yashwin Muthukrishnan & MD Mithran Prabakaran',
          bullets: [
            'Autonomous schema discovery and automated unit test authoring',
            'Decentralized model fine-tuning driven by runtime user feedback',
            'Full enterprise integration kit available today',
          ],
          presenterNotes: 'Wrap up and transition to the live system demonstration.',
        },
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
  },
];

export const THEME_CONFIGS: Record<
  PresentationDeck['theme'],
  {
    name: string;
    bgClass: string;
    cardBg: string;
    textPrimary: string;
    textSecondary: string;
    accent: string;
    accentBorder: string;
    badgeBg: string;
    pptxBg: string;
    pptxAccent: string;
    pptxText: string;
    pptxCardBg: string;
  }
> = {
  obsidian: {
    name: 'Obsidian Cyber',
    bgClass: 'bg-gradient-to-br from-[#070913] via-[#0b0f1e] to-[#05070d]',
    cardBg: 'bg-slate-900/70 border-slate-800/80',
    textPrimary: 'text-white',
    textSecondary: 'text-slate-400',
    accent: 'text-cyan-400',
    accentBorder: 'border-cyan-500/40',
    badgeBg: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30',
    pptxBg: '070913',
    pptxAccent: '06B6D4',
    pptxText: 'F8FAFC',
    pptxCardBg: '0F172A',
  },
  'luxury-gold': {
    name: 'Executive Gold',
    bgClass: 'bg-gradient-to-br from-[#090b10] via-[#15120c] to-[#07080a]',
    cardBg: 'bg-[#181510]/80 border-amber-500/20',
    textPrimary: 'text-amber-50',
    textSecondary: 'text-amber-200/70',
    accent: 'text-amber-400',
    accentBorder: 'border-amber-400/40',
    badgeBg: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    pptxBg: '090B10',
    pptxAccent: 'F59E0B',
    pptxText: 'FFFBEB',
    pptxCardBg: '1C1917',
  },
  emerald: {
    name: 'Emerald Horizon',
    bgClass: 'bg-gradient-to-br from-[#04130d] via-[#081f16] to-[#020b08]',
    cardBg: 'bg-emerald-950/40 border-emerald-800/50',
    textPrimary: 'text-emerald-50',
    textSecondary: 'text-emerald-200/70',
    accent: 'text-emerald-400',
    accentBorder: 'border-emerald-500/40',
    badgeBg: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    pptxBg: '04130D',
    pptxAccent: '10B981',
    pptxText: 'ECFDF5',
    pptxCardBg: '064E3B',
  },
  cosmic: {
    name: 'Cosmic Violet',
    bgClass: 'bg-gradient-to-br from-[#0c0817] via-[#170e2b] to-[#080512]',
    cardBg: 'bg-purple-950/40 border-purple-800/50',
    textPrimary: 'text-purple-50',
    textSecondary: 'text-purple-200/70',
    accent: 'text-purple-400',
    accentBorder: 'border-purple-500/40',
    badgeBg: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    pptxBg: '0C0817',
    pptxAccent: 'A855F7',
    pptxText: 'FAF5FF',
    pptxCardBg: '3B0764',
  },
  'minimal-light': {
    name: 'Minimal Platinum',
    bgClass: 'bg-gradient-to-br from-[#f8fafc] via-[#f1f5f9] to-[#e2e8f0]',
    cardBg: 'bg-white/90 border-slate-300 shadow-sm',
    textPrimary: 'text-slate-900',
    textSecondary: 'text-slate-600',
    accent: 'text-indigo-600',
    accentBorder: 'border-indigo-500/40',
    badgeBg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    pptxBg: 'F8FAFC',
    pptxAccent: '4F46E5',
    pptxText: '0F172A',
    pptxCardBg: 'FFFFFF',
  },
};

const DEFAULT_TYPOGRAPHY: PresentationTypography = {
  fontFamily: 'sans',
  titleSize: 'lg',
  bodySize: 'md',
  alignment: 'left',
};

export const PptMaker: React.FC<PptMakerProps> = ({
  soundEffects = true,
  autoScroll = true,
  onToggleAutoScroll,
  currentUser,
  onUpdateUser,
  onOpenSubscription,
}) => {
  const [deck, setDeck] = useState<PresentationDeck>(() => {
    const saved = localStorage.getItem('le_flou_presentation_deck');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (!parsed.typography) {
          parsed.typography = DEFAULT_TYPOGRAPHY;
        }
        return parsed;
      } catch {
        // fallback
      }
    }
    return TEMPLATE_COLLECTION[0].deck;
  });

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [topicInput, setTopicInput] = useState('');
  const [audienceInput, setAudienceInput] = useState('Executive & Stakeholders');
  const [toneInput, setToneInput] = useState('Executive & Inspiring');
  const [slideCountInput, setSlideCountInput] = useState(10);
  const [isExporting, setIsExporting] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [isPresenting, setIsPresenting] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // New sentence input state
  const [newSentenceText, setNewSentenceText] = useState('');

  // Interactive Slide State (Highlight, Voice Narration, Live Quiz Check, Inline Edit)
  const [highlightedItemIdx, setHighlightedItemIdx] = useState<number | null>(null);
  const [showInteractiveQuiz, setShowInteractiveQuiz] = useState(false);
  const [selectedQuizOption, setSelectedQuizOption] = useState<number | null>(null);
  const [isNarratingSlide, setIsNarratingSlide] = useState(false);

  // Photo upload ref
  const photoFileInputRef = useRef<HTMLInputElement>(null);
  const presentationRef = useRef<HTMLDivElement>(null);
  const slideStageRef = useRef<HTMLDivElement>(null);
  const [deckResponseSeq, setDeckResponseSeq] = useState(0);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('le_flou_presentation_deck', JSON.stringify(deck));
  }, [deck]);

  useEffect(() => {
    if (autoScroll === false || deckResponseSeq === 0) return;
    const t = setTimeout(() => {
      slideStageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 90);
    return () => clearTimeout(t);
  }, [deckResponseSeq, autoScroll]);

  // Reset interactive highlight & quiz selection when switching slides
  useEffect(() => {
    setHighlightedItemIdx(null);
    setSelectedQuizOption(null);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsNarratingSlide(false);
    }
  }, [activeSlideIndex]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const currentSlide = deck.slides[activeSlideIndex] || deck.slides[0];
  const theme = THEME_CONFIGS[deck.theme || 'obsidian'] || THEME_CONFIGS.obsidian;
  const typography = deck.typography || DEFAULT_TYPOGRAPHY;

  // Interactive Voice Narration of Current Slide (Mobile & Desktop Compatible)
  const handleNarrateCurrentSlide = () => {
    if (isNarratingSlide) {
      stopSpeech();
      setIsNarratingSlide(false);
      showToast('🔇 Slide narration paused');
      return;
    }
    const parts: string[] = [
      `Slide ${activeSlideIndex + 1}: ${currentSlide.title || ''}.`,
      currentSlide.subtitle || '',
      ...(currentSlide.bullets || []),
      ...(currentSlide.leftColumn ? [currentSlide.leftColumn.title, ...currentSlide.leftColumn.points] : []),
      ...(currentSlide.rightColumn ? [currentSlide.rightColumn.title, ...currentSlide.rightColumn.points] : []),
      ...(currentSlide.metrics ? currentSlide.metrics.map((m) => `${m.label}: ${m.value}`) : []),
      currentSlide.quoteText || '',
      currentSlide.presenterNotes ? `Speaker note: ${currentSlide.presenterNotes}` : '',
    ].filter(Boolean);

    setIsNarratingSlide(true);
    const activeVoice = (() => {
      try {
        const raw = localStorage.getItem('nexa_ai_settings_v3');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.voiceName) return parsed.voiceName;
        }
      } catch {
        // ignore
      }
      return 'Kore';
    })();
    speakText(parts.join(' '), activeVoice);
    showToast(`🔊 Narrating current slide aloud in ${activeVoice} voice...`);
    setTimeout(() => setIsNarratingSlide(false), Math.min(parts.join(' ').length * 75, 12000));
  };

  // One-Click Real + AI Visual Generation for Current Slide
  const handleGenerateAiSlidePhoto = async () => {
    const promptSubject = `${deck.topic || deck.title} - ${currentSlide.title}`;
    showToast('🎨 Generating Real + AI visual for this slide...');
    try {
      const res = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `${promptSubject}`,
          aspectRatio: '16:9',
          style: 'photorealistic',
          imageMode: 'hybrid',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.dataUrl) {
        showToast(`⚠️ ${data?.error || 'Could not generate slide visual right now.'}`);
        return;
      }
      handleUpdateCurrentSlide({
        photoUrl: data.dataUrl,
        photoCaption: `${currentSlide.title} — ${data.sourceType === 'real' ? 'Real Photo' : 'AI Visual'}`,
      });
      showToast(`✨ Added ${data.sourceType === 'real' ? 'Real Photo' : 'AI Visual'} to this slide!`);
    } catch {
      showToast('⚠️ Could not reach image engine. Please try again.');
    }
  };

  // Typography font family classes
  const getFontFamilyClass = (family: PresentationTypography['fontFamily']) => {
    switch (family) {
      case 'mono':
        return 'font-mono';
      case 'serif':
        return 'font-serif';
      case 'display':
        return 'font-sans font-black tracking-tight';
      case 'sans':
      default:
        return 'font-sans';
    }
  };

  // Typography font size classes for slide titles
  const getTitleSizeClass = (size: PresentationTypography['titleSize']) => {
    switch (size) {
      case 'sm':
        return 'text-xl sm:text-2xl lg:text-3xl';
      case 'md':
        return 'text-2xl sm:text-3xl lg:text-4xl';
      case 'lg':
        return 'text-3xl sm:text-4xl lg:text-5xl';
      case 'xl':
        return 'text-4xl sm:text-5xl lg:text-6xl';
      default:
        return 'text-3xl sm:text-4xl lg:text-5xl';
    }
  };

  // Typography font size classes for body
  const getBodySizeClass = (size: PresentationTypography['bodySize']) => {
    switch (size) {
      case 'sm':
        return 'text-xs sm:text-sm';
      case 'md':
        return 'text-xs sm:text-sm lg:text-base';
      case 'lg':
        return 'text-sm sm:text-base lg:text-lg';
      default:
        return 'text-xs sm:text-sm lg:text-base';
    }
  };

  // Update typography property
  const handleUpdateTypography = (patch: Partial<PresentationTypography>) => {
    const newTypo = { ...typography, ...patch };
    setDeck((prev) => ({ ...prev, typography: newTypo, updatedAt: Date.now() }));
  };

  // Load a chosen template deck
  const handleSelectTemplate = (template: DeckTemplate) => {
    setDeck({
      ...template.deck,
      id: 'deck_' + Date.now(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    setActiveSlideIndex(0);
    setDeckResponseSeq((s) => s + 1);
    setIsTemplateModalOpen(false);
    showToast(`✨ Loaded template: "${template.name}"!`);
  };

  // Photo Upload Handler for current slide
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      handleUpdateCurrentSlide({
        photoUrl: dataUrl,
        photoPosition: currentSlide.photoPosition || 'right',
        photoCaption: file.name.replace(/\.[^/.]+$/, ''),
      });
      showToast('📸 Photo added to slide!');
    };
    reader.readAsDataURL(file);

    if (photoFileInputRef.current) photoFileInputRef.current.value = '';
  };

  // Add custom sentence to current slide
  const handleAddCustomSentence = () => {
    if (!newSentenceText.trim()) return;
    const currentSentences = currentSlide.customSentences || [];
    handleUpdateCurrentSlide({
      customSentences: [...currentSentences, newSentenceText.trim()],
    });
    setNewSentenceText('');
    showToast('✍️ Sentence added to slide!');
  };

  // Remove custom sentence
  const handleRemoveCustomSentence = (sentenceIndex: number) => {
    const currentSentences = currentSlide.customSentences || [];
    const updated = currentSentences.filter((_, idx) => idx !== sentenceIndex);
    handleUpdateCurrentSlide({ customSentences: updated });
  };

  // Handle AI generation of presentation (supports 3 up to 50 slides: 20, 30, 50)
  const handleGenerateDeck = async () => {
    const requestedCount = Math.min(Math.max(Number(slideCountInput) || 10, 3), 50);

    // Optional credit tracking without blocking 20/30/50 slide generation
    if (currentUser && onUpdateUser && !hasUnlimitedCredits(currentUser)) {
      if ((currentUser.credits ?? 0) >= CREDIT_COSTS.PPT_DECK) {
        deductUserCredits(currentUser, CREDIT_COSTS.PPT_DECK, onUpdateUser);
      }
    }

    const queryTopic = topicInput.trim() || 'Modern AI Innovation and Strategic Growth 2026';
    if (containsExplicitContent(queryTopic)) {
      showToast('🛡️ Explicit or inappropriate content is strictly prohibited.');
      return;
    }
    setIsGenerating(true);

    let customApiKey = '';
    try {
      const savedSettings = localStorage.getItem('nexa_ai_settings_v3');
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings);
        if (parsed.secondaryApiKey) customApiKey = parsed.secondaryApiKey;
      }
    } catch {
      // ignore
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 22000);

    try {
      const res = await fetch('/api/generate-presentation', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...(customApiKey ? { 'x-custom-api-key': customApiKey } : {}),
        },
        body: JSON.stringify({
          topic: queryTopic,
          audience: audienceInput,
          tone: toneInput,
          slideCount: requestedCount,
          theme: deck.theme || 'obsidian',
        }),
      });
      clearTimeout(timer);

      if (res.status === 400) {
        showToast('🛡️ Explicit or inappropriate content is strictly prohibited.');
        setIsGenerating(false);
        return;
      }

      if (!res.ok) {
        throw new Error('Server returned ' + res.status);
      }

      const data = await res.json();
      if (data.deck && Array.isArray(data.deck.slides) && data.deck.slides.length >= requestedCount) {
        setDeck({
          ...data.deck,
          theme: deck.theme || 'obsidian',
          typography,
        });
        setActiveSlideIndex(0);
        setDeckResponseSeq((s) => s + 1);
        showToast(`✨ Generated ${data.deck.slides.length} distinct slides for "${data.deck.title}"!`);
      } else {
        throw new Error('Incomplete deck payload');
      }
    } catch (err: any) {
      clearTimeout(timer);
      console.error('Deck generation fallback:', err);
      const fallbackDeck = generateStructuredDeck(queryTopic, requestedCount);
      setDeck({
        ...fallbackDeck,
        theme: deck.theme || 'obsidian',
        typography,
      });
      setActiveSlideIndex(0);
      setDeckResponseSeq((s) => s + 1);
      showToast(`✨ Generated ${fallbackDeck.slides.length} slides for "${fallbackDeck.title}"!`);
    } finally {
      setIsGenerating(false);
    }
  };

  // Full-Screen Slideshow Keyboard Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isPresenting) return;

      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        setActiveSlideIndex((prev) => Math.min(prev + 1, deck.slides.length - 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setActiveSlideIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Escape') {
        setIsPresenting(false);
      } else if (e.key === 'n' || e.key === 'N') {
        setShowNotes((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPresenting, deck.slides.length]);

  // Download Genuine .pptx File with custom fonts, photos & sentences
  const handleDownloadPptx = async () => {
    setIsExporting(true);
    showToast('⏳ Compiling PowerPoint (.pptx) file with photos & typography...');

    try {
      const pres = new pptxgen();
      pres.layout = 'LAYOUT_16x9';
      pres.author = 'LE FLOU RESOLVE AI';
      pres.company = 'LE FLOU RESOLVE';
      pres.title = deck.title;
      pres.subject = deck.topic;

      const themeCfg = THEME_CONFIGS[deck.theme || 'obsidian'] || THEME_CONFIGS.obsidian;

      let pptxFontFace = 'Arial';
      if (typography.fontFamily === 'mono') pptxFontFace = 'Consolas';
      else if (typography.fontFamily === 'serif') pptxFontFace = 'Georgia';
      else if (typography.fontFamily === 'display') pptxFontFace = 'Trebuchet MS';

      let titleFontSize = 26;
      if (typography.titleSize === 'sm') titleFontSize = 22;
      else if (typography.titleSize === 'md') titleFontSize = 26;
      else if (typography.titleSize === 'lg') titleFontSize = 32;
      else if (typography.titleSize === 'xl') titleFontSize = 38;

      let bodyFontSize = 12;
      if (typography.bodySize === 'sm') bodyFontSize = 10;
      else if (typography.bodySize === 'md') bodyFontSize = 12;
      else if (typography.bodySize === 'lg') bodyFontSize = 15;

      const textAlign = typography.alignment === 'center' ? 'center' : 'left';

      deck.slides.forEach((slide, idx) => {
        const pptxSlide = pres.addSlide();
        pptxSlide.background = { color: themeCfg.pptxBg };

        // Top decorative accent line
        pptxSlide.addShape(pres.ShapeType.rect, {
          x: 0.5,
          y: 0.4,
          w: 9.0,
          h: 0.05,
          fill: { color: themeCfg.pptxAccent },
          line: { color: themeCfg.pptxAccent },
        });

        // Badge / Category indicator
        pptxSlide.addText(slide.badge || `0${idx + 1} / SLIDE`, {
          x: 0.5,
          y: 0.55,
          w: 8.0,
          h: 0.35,
          fontSize: 10,
          bold: true,
          color: themeCfg.pptxAccent,
          fontFace: pptxFontFace,
          align: textAlign,
        });

        // Main Slide Title
        pptxSlide.addText(slide.title, {
          x: 0.5,
          y: 0.9,
          w: 9.0,
          h: 0.8,
          fontSize: slide.layout === 'title' ? titleFontSize + 6 : titleFontSize,
          bold: true,
          color: themeCfg.pptxText,
          fontFace: pptxFontFace,
          align: textAlign,
        });

        // Subtitle (if available)
        if (slide.subtitle) {
          pptxSlide.addText(slide.subtitle, {
            x: 0.5,
            y: 1.7,
            w: 9.0,
            h: 0.5,
            fontSize: bodyFontSize + 1,
            color: '94A3B8',
            fontFace: pptxFontFace,
            align: textAlign,
          });
        }

        const contentStartY = slide.subtitle ? 2.3 : 1.9;

        // Embed Custom Slide Photo if provided
        if (slide.photoUrl) {
          try {
            pptxSlide.addImage({
              data: slide.photoUrl,
              x: 5.4,
              y: contentStartY,
              w: 4.0,
              h: 2.6,
            });
          } catch {
            // ignore
          }
        }

        const contentWidth = slide.photoUrl ? 4.6 : 8.8;

        if (slide.layout === 'split' && (slide.leftColumn || slide.rightColumn)) {
          if (slide.leftColumn) {
            pptxSlide.addShape(pres.ShapeType.rect, {
              x: 0.5,
              y: contentStartY,
              w: 4.3,
              h: 2.8,
              fill: { color: themeCfg.pptxCardBg },
              line: { color: '334155', width: 1 },
            });
            pptxSlide.addText(slide.leftColumn.title, {
              x: 0.7,
              y: contentStartY + 0.15,
              w: 3.9,
              h: 0.4,
              fontSize: bodyFontSize + 2,
              bold: true,
              color: themeCfg.pptxAccent,
              fontFace: pptxFontFace,
            });
            const leftBullets = slide.leftColumn.points.map((p) => ({ text: p, options: { bullet: true } }));
            pptxSlide.addText(leftBullets as any, {
              x: 0.7,
              y: contentStartY + 0.6,
              w: 3.9,
              h: 2.0,
              fontSize: bodyFontSize,
              color: themeCfg.pptxText,
              fontFace: pptxFontFace,
            });
          }

          if (slide.rightColumn) {
            pptxSlide.addShape(pres.ShapeType.rect, {
              x: 5.1,
              y: contentStartY,
              w: 4.3,
              h: 2.8,
              fill: { color: themeCfg.pptxCardBg },
              line: { color: '334155', width: 1 },
            });
            pptxSlide.addText(slide.rightColumn.title, {
              x: 5.3,
              y: contentStartY + 0.15,
              w: 3.9,
              h: 0.4,
              fontSize: bodyFontSize + 2,
              bold: true,
              color: themeCfg.pptxAccent,
              fontFace: pptxFontFace,
            });
            const rightBullets = slide.rightColumn.points.map((p) => ({ text: p, options: { bullet: true } }));
            pptxSlide.addText(rightBullets as any, {
              x: 5.3,
              y: contentStartY + 0.6,
              w: 3.9,
              h: 2.0,
              fontSize: bodyFontSize,
              color: themeCfg.pptxText,
              fontFace: pptxFontFace,
            });
          }
        } else if (slide.layout === 'metrics' && slide.metrics && slide.metrics.length > 0) {
          const colWidth = contentWidth / slide.metrics.length;
          slide.metrics.forEach((m, mIdx) => {
            const cardX = 0.5 + mIdx * colWidth;
            pptxSlide.addShape(pres.ShapeType.rect, {
              x: cardX,
              y: contentStartY + 0.2,
              w: colWidth - 0.2,
              h: 2.2,
              fill: { color: themeCfg.pptxCardBg },
              line: { color: themeCfg.pptxAccent, width: 1 },
            });
            pptxSlide.addText(m.value, {
              x: cardX + 0.1,
              y: contentStartY + 0.4,
              w: colWidth - 0.4,
              h: 0.7,
              fontSize: 24,
              bold: true,
              color: themeCfg.pptxAccent,
              align: 'center',
              fontFace: pptxFontFace,
            });
            pptxSlide.addText(m.label, {
              x: cardX + 0.1,
              y: contentStartY + 1.1,
              w: colWidth - 0.4,
              h: 0.4,
              fontSize: bodyFontSize,
              bold: true,
              color: themeCfg.pptxText,
              align: 'center',
              fontFace: pptxFontFace,
            });
            if (m.subtext) {
              pptxSlide.addText(m.subtext, {
                x: cardX + 0.1,
                y: contentStartY + 1.5,
                w: colWidth - 0.4,
                h: 0.5,
                fontSize: bodyFontSize - 2,
                color: '94A3B8',
                align: 'center',
                fontFace: pptxFontFace,
              });
            }
          });
        } else if (slide.layout === 'quote' && slide.quoteText) {
          pptxSlide.addText(`"${slide.quoteText}"`, {
            x: 0.8,
            y: contentStartY + 0.4,
            w: contentWidth,
            h: 1.2,
            fontSize: titleFontSize - 6,
            italic: true,
            color: themeCfg.pptxAccent,
            align: 'center',
            fontFace: pptxFontFace,
          });
          if (slide.quoteAuthor) {
            pptxSlide.addText(`— ${slide.quoteAuthor}`, {
              x: 0.8,
              y: contentStartY + 1.7,
              w: contentWidth,
              h: 0.4,
              fontSize: bodyFontSize,
              bold: true,
              color: themeCfg.pptxText,
              align: 'center',
              fontFace: pptxFontFace,
            });
          }
        } else if (slide.bullets && slide.bullets.length > 0) {
          const bulletItems = slide.bullets.map((b) => ({
            text: b,
            options: { bullet: true, fontSize: bodyFontSize, color: themeCfg.pptxText, spaceAfter: 8 },
          }));
          pptxSlide.addText(bulletItems as any, {
            x: 0.7,
            y: contentStartY,
            w: contentWidth,
            h: 2.8,
            fontFace: pptxFontFace,
          });
        }

        // Add custom user-added sentences if present
        if (slide.customSentences && slide.customSentences.length > 0) {
          const customSentenceItems = slide.customSentences.map((s) => ({
            text: `• ${s}`,
            options: { fontSize: bodyFontSize, color: 'E2E8F0', spaceAfter: 6 },
          }));
          pptxSlide.addText(customSentenceItems as any, {
            x: 0.7,
            y: contentStartY + 2.2,
            w: contentWidth,
            h: 1.2,
            fontFace: pptxFontFace,
          });
        }

        // Footer branding
        pptxSlide.addText(`LE FLOU Studio · Slide ${idx + 1} of ${deck.slides.length}`, {
          x: 0.5,
          y: 5.2,
          w: 9.0,
          h: 0.3,
          fontSize: 8,
          color: '64748B',
          align: 'right',
        });

        if (slide.presenterNotes) {
          pptxSlide.addNotes(slide.presenterNotes);
        }
      });

      const sanitizedFilename = (deck.title || 'presentation')
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 40);

      await pres.writeFile({ fileName: `${sanitizedFilename}_LE_FLOU.pptx` });
      showToast('🎉 PowerPoint presentation (.pptx) downloaded!');
    } catch (err: any) {
      console.error('PPTX export error:', err);
      showToast('⚠️ Failed to export .pptx file: ' + (err.message || 'Error'));
    } finally {
      setIsExporting(false);
    }
  };

  // Add a new slide to deck
  const handleAddSlide = (layout: SlideItem['layout'] = 'bullets') => {
    const newSlideId = 'slide_' + Date.now();
    const newIdx = deck.slides.length + 1;
    const newSlide: SlideItem = {
      id: newSlideId,
      layout,
      badge: `0${newIdx} / SLIDE`,
      title: 'New Slide Title',
      subtitle: 'Add a descriptive takeaway for this slide',
      bullets: layout === 'bullets' || layout === 'conclusion' ? [
        'Strategic pillar detailing execution milestones and measurable KPIs',
        'Operational efficiency gain with real-time auditability',
        'Cross-functional alignment and governance framework',
      ] : undefined,
      metrics: layout === 'metrics' ? [
        { label: 'Growth Lift', value: '+340%', subtext: 'Year-over-year' },
        { label: 'Accuracy SLA', value: '99.8%', subtext: 'Continuous validation' },
        { label: 'Response Latency', value: '< 200ms', subtext: 'Edge neural inference' },
      ] : undefined,
      leftColumn: layout === 'split' ? { title: 'Strategic Challenges', points: ['Legacy technical debt', 'Workflow fragmentation'] } : undefined,
      rightColumn: layout === 'split' ? { title: 'Modern Solutions', points: ['Autonomous unified pipeline', 'Zero-latency sync'] } : undefined,
      customSentences: ['Add your own custom sentence or observation here.'],
      presenterNotes: 'Key speaking points to emphasize during the presentation.',
    };

    const newSlides = [...deck.slides, newSlide];
    setDeck({ ...deck, slides: newSlides, updatedAt: Date.now() });
    setActiveSlideIndex(newSlides.length - 1);
    showToast('➕ Added new slide');
  };

  // Duplicate current slide
  const handleDuplicateSlide = () => {
    const copy = { ...currentSlide, id: 'slide_' + Date.now(), badge: `${currentSlide.badge} (Copy)` };
    const newSlides = [...deck.slides];
    newSlides.splice(activeSlideIndex + 1, 0, copy);
    setDeck({ ...deck, slides: newSlides, updatedAt: Date.now() });
    setActiveSlideIndex(activeSlideIndex + 1);
    showToast('📑 Slide duplicated');
  };

  // Delete current slide
  const handleDeleteSlide = (indexToDelete: number) => {
    if (deck.slides.length <= 1) {
      showToast('Cannot delete the last remaining slide');
      return;
    }
    const newSlides = deck.slides.filter((_, idx) => idx !== indexToDelete);
    setDeck({ ...deck, slides: newSlides, updatedAt: Date.now() });
    setActiveSlideIndex((prev) => Math.min(prev, newSlides.length - 1));
    showToast('🗑️ Slide removed');
  };

  // Move slide up / down
  const handleMoveSlide = (direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? activeSlideIndex - 1 : activeSlideIndex + 1;
    if (newIndex < 0 || newIndex >= deck.slides.length) return;

    const newSlides = [...deck.slides];
    const [moved] = newSlides.splice(activeSlideIndex, 1);
    newSlides.splice(newIndex, 0, moved);
    setDeck({ ...deck, slides: newSlides, updatedAt: Date.now() });
    setActiveSlideIndex(newIndex);
  };

  // Update slide property in state
  const handleUpdateCurrentSlide = (patch: Partial<SlideItem>) => {
    const newSlides = [...deck.slides];
    newSlides[activeSlideIndex] = { ...currentSlide, ...patch };
    setDeck({ ...deck, slides: newSlides, updatedAt: Date.now() });
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#080a11] overflow-y-auto md:overflow-hidden text-slate-100 select-none">
      {/* Hidden File Input for Slide Photo Upload */}
      <input
        type="file"
        ref={photoFileInputRef}
        onChange={handlePhotoUpload}
        accept="image/*"
        className="hidden"
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-14 right-6 z-50 bg-slate-900 border border-indigo-500/50 text-white px-4 py-2.5 rounded-xl shadow-2xl text-xs font-semibold flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
          <Info className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Bar / Generator Bar */}
      <div className="border-b border-slate-900 bg-slate-950/80 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <NexaLogo size="sm" showText={false} />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold text-white tracking-wide">LE FLOU RESOLVE · PPT Maker</h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                STUDIO PRO
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Custom Photos · Add Your Own Sentences · Diverse Layouts · 16:9 Presentation &amp; .pptx Export
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {onToggleAutoScroll && (
            <button
              type="button"
              onClick={onToggleAutoScroll}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                autoScroll !== false
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-400 border-slate-800'
              }`}
              title={`Auto-Scroll After Every Response: ${autoScroll !== false ? 'ON' : 'OFF'}`}
            >
              <ArrowDown className={`w-3.5 h-3.5 ${autoScroll !== false ? 'text-emerald-400' : 'text-slate-500'}`} />
              <span className="hidden sm:inline">Auto-Scroll {autoScroll !== false ? 'On' : 'Off'}</span>
            </button>
          )}

          {/* Templates Collection Modal Trigger */}
          <button
            onClick={() => setIsTemplateModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-amber-500/20 to-orange-500/20 hover:from-amber-500/30 hover:to-orange-500/30 text-amber-300 border border-amber-500/40 transition-all cursor-pointer shadow-xs active:scale-95"
            title="Browse Ready-made Presentation Templates"
          >
            <LayoutTemplate className="w-3.5 h-3.5 text-amber-400" />
            <span>Templates</span>
          </button>

          {/* Theme Selector */}
          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5">
            <Palette className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={deck.theme || 'obsidian'}
              onChange={(e) => {
                const newTheme = e.target.value as PresentationDeck['theme'];
                setDeck({ ...deck, theme: newTheme });
              }}
              className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer"
            >
              {Object.entries(THEME_CONFIGS).map(([key, cfg]) => (
                <option key={key} value={key} className="bg-slate-900 text-slate-100">
                  {cfg.name}
                </option>
              ))}
            </select>
          </div>

          {/* Add Slide Photo Button */}
          <button
            onClick={() => photoFileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-cyan-500/30 transition-all cursor-pointer"
            title="Upload photo to current slide"
          >
            <Camera className="w-3.5 h-3.5 text-cyan-400" />
            <span>{currentSlide.photoUrl ? 'Change Photo' : 'Add Photo'}</span>
          </button>

          {/* Edit Slide & Typography Toggle */}
          <button
            onClick={() => setIsEditorOpen((prev) => !prev)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
              isEditorOpen
                ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-500/20'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-800'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Content &amp; Fonts</span>
          </button>

          {/* Full-Screen Presentation Mode */}
          <button
            onClick={() => setIsPresenting(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 transition-all cursor-pointer active:scale-95"
            title="Present Fullscreen (Slideshow)"
          >
            <Play className="w-3.5 h-3.5 text-cyan-400 fill-cyan-400" />
            <span>Present</span>
          </button>

          {/* Download PowerPoint (.pptx) */}
          <button
            onClick={handleDownloadPptx}
            disabled={isExporting}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white shadow-md shadow-cyan-500/20 transition-all cursor-pointer disabled:opacity-50 active:scale-95"
          >
            {isExporting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>Export .pptx</span>
          </button>
        </div>
      </div>

      {/* AI Deck Generation Prompt Bar */}
      <div className="bg-slate-900/50 border-b border-slate-800/80 px-4 sm:px-6 py-2.5">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2">
          {/* Topic Input */}
          <div className="flex-1 relative">
            <input
              type="text"
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !isGenerating) {
                  e.preventDefault();
                  handleGenerateDeck();
                }
              }}
              placeholder="Enter unique presentation topic (e.g. 'Solar Energy Systems', 'Next-Gen Robotics & Vision', 'Cancer Immunotherapy')..."
              className="w-full bg-slate-950/80 border border-slate-800 rounded-lg px-3.5 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500/60"
            />
          </div>

          {/* Options: Audience, Tone & Slide Count */}
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={slideCountInput}
              onChange={(e) => setSlideCountInput(Number(e.target.value))}
              className="bg-slate-950/80 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-300 focus:outline-none focus:border-cyan-500/60 cursor-pointer font-medium"
            >
              <option value={3}>3 Slides (Brief)</option>
              <option value={5}>5 Slides (Standard)</option>
              <option value={8}>8 Slides (Strategic)</option>
              <option value={10}>10 Slides (Complete Deck)</option>
              <option value={15}>15 Slides (Executive)</option>
              <option value={20}>20 Slides (Silver / Free Max)</option>
              <option value={25}>25 Slides (Pro Tier)</option>
              <option value={30}>30 Slides (Pro Plan Max · $10)</option>
              <option value={40}>40 Slides (Platinum Tier)</option>
              <option value={50}>50 Slides (Platinum Plan Max · $20 · Full Keynote)</option>
            </select>

            <select
              value={toneInput}
              onChange={(e) => setToneInput(e.target.value)}
              className="bg-slate-950/80 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-300 focus:outline-none focus:border-cyan-500/60 cursor-pointer"
            >
              <option value="Executive & Inspiring">Executive &amp; Inspiring</option>
              <option value="Visionary Tech">Visionary Tech</option>
              <option value="Investor Pitch">Investor Pitch</option>
              <option value="Minimalist Direct">Minimalist Direct</option>
            </select>

            {/* Quick Presets: 20, 30 (Pro), 50 (Platinum) */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSlideCountInput(20);
                  showToast('🎯 Set to 20 Slides Deck!');
                }}
                className={`px-2 py-2 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                  slideCountInput === 20
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400'
                    : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-800'
                }`}
                title="Set 20 Slides (Silver / Free)"
              >
                ⚡ 20 Slides
              </button>

              <button
                type="button"
                onClick={() => {
                  setSlideCountInput(30);
                  showToast('💎 Set to 30 Slides Pro Deck!');
                }}
                className={`px-2 py-2 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                  slideCountInput === 30
                    ? 'bg-indigo-500/20 text-indigo-300 border-indigo-400'
                    : 'bg-slate-900 hover:bg-slate-800 text-indigo-300 border-slate-800'
                }`}
                title="Set 30 Slides (Pro Plan)"
              >
                💎 30 Slides (Pro)
              </button>

              <button
                type="button"
                onClick={() => {
                  setSlideCountInput(50);
                  showToast('👑 Set to 50 Slides Platinum Keynote!');
                }}
                className={`px-2 py-2 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                  slideCountInput === 50
                    ? 'bg-amber-500/20 text-amber-300 border-amber-400'
                    : 'bg-slate-900 hover:bg-slate-800 text-amber-300 border-slate-800'
                }`}
                title="Set 50 Slides (Platinum / Founder)"
              >
                👑 50 Slides (Platinum)
              </button>
            </div>

            {/* Generate Button */}
            <button
              onClick={handleGenerateDeck}
              disabled={isGenerating}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-md shadow-indigo-600/30 cursor-pointer disabled:opacity-50 active:scale-95 whitespace-nowrap"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Synthesizing {slideCountInput} Slides Deck...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Generate {slideCountInput} Slides (10 Credits)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Quick Sample Presets */}
        <div className="flex items-center gap-1.5 mt-2 overflow-x-auto pb-1 scrollbar-none text-[11px]">
          <span className="text-slate-500 shrink-0 font-medium mr-1">Diverse Presets:</span>
          <button
            onClick={() => {
              setTopicInput('Autonomous Enterprise AI & Strategic Scaling 2026');
              setSlideCountInput(20);
            }}
            className="px-2.5 py-0.5 rounded-full bg-cyan-950/60 hover:bg-cyan-900/60 text-cyan-300 border border-cyan-500/40 whitespace-nowrap transition-colors cursor-pointer font-bold"
          >
            ⚡ 20-Slide Enterprise Deck
          </button>
          <button
            onClick={() => {
              setTopicInput('Global Market Disruption & Scaled Architecture 2026');
              setSlideCountInput(30);
            }}
            className="px-2.5 py-0.5 rounded-full bg-indigo-950/60 hover:bg-indigo-900/60 text-indigo-300 border border-indigo-500/40 whitespace-nowrap transition-colors cursor-pointer font-bold"
          >
            💎 30-Slide Pro Deck
          </button>
          <button
            onClick={() => {
              setTopicInput('Frontier Multimodal Neural Intelligence & 5-Year Vision');
              setSlideCountInput(50);
            }}
            className="px-2.5 py-0.5 rounded-full bg-amber-950/60 hover:bg-amber-900/60 text-amber-300 border border-amber-500/40 whitespace-nowrap transition-colors cursor-pointer font-bold"
          >
            👑 50-Slide Platinum Grand Master Deck
          </button>
          {SAMPLE_TOPICS.map((item, idx) => (
            <button
              key={idx}
              onClick={() => {
                setTopicInput(item.label);
              }}
              className="px-2.5 py-0.5 rounded-full bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 hover:text-white border border-slate-700/50 whitespace-nowrap transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Workspace: Left Slides Navigator | Center Canvas | Right Slide & Typography Editor */}
      <div className="flex-1 flex flex-col md:flex-row md:overflow-hidden">
        {/* Left: Slides Strip / Navigator */}
        <div className="w-full md:w-56 lg:w-64 border-b md:border-b-0 md:border-r border-slate-900 bg-[#090b14] flex flex-col shrink-0 order-2 md:order-1 max-h-64 md:max-h-none">
          <div className="p-3 border-b border-slate-900 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <span>Slides ({deck.slides.length})</span>
            </span>
            <button
              onClick={() => handleAddSlide('bullets')}
              className="p-1 rounded-md bg-slate-800 hover:bg-indigo-600 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Add New Slide"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Slide Thumbnails List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {deck.slides.map((s, idx) => {
              const isActive = idx === activeSlideIndex;
              return (
                <div
                  key={s.id || idx}
                  onClick={() => setActiveSlideIndex(idx)}
                  className={`group relative p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                    isActive
                      ? 'bg-slate-900/90 border-cyan-500/80 shadow-md shadow-cyan-500/10'
                      : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-mono font-bold text-cyan-400">
                      #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      {s.photoUrl && (
                        <span title="Has Photo">
                          <ImageIcon className="w-3 h-3 text-cyan-400" />
                        </span>
                      )}
                      <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 font-semibold">
                        {s.layout}
                      </span>
                    </div>
                  </div>

                  <h4 className="text-xs font-semibold text-slate-200 line-clamp-1 mb-1">
                    {s.title || `Slide ${idx + 1}`}
                  </h4>
                  <p className="text-[10px] text-slate-500 line-clamp-1">
                    {s.subtitle || s.badge || 'Slide content'}
                  </p>

                  {/* Hover Quick Actions */}
                  <div className="absolute right-2 top-2 hidden group-hover:flex items-center gap-1 bg-slate-900/90 p-1 rounded-md border border-slate-700">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteSlide(idx);
                      }}
                      className="p-1 text-slate-400 hover:text-red-400 rounded"
                      title="Delete Slide"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Navigator Footer */}
          <div className="p-3 border-t border-slate-900 flex items-center justify-between text-xs text-slate-400">
            <div className="flex items-center gap-1">
              <button
                onClick={() => handleMoveSlide('up')}
                disabled={activeSlideIndex === 0}
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 disabled:opacity-30 cursor-pointer"
                title="Move Slide Up"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => handleMoveSlide('down')}
                disabled={activeSlideIndex === deck.slides.length - 1}
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 disabled:opacity-30 cursor-pointer"
                title="Move Slide Down"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>
            <button
              onClick={handleDuplicateSlide}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
              title="Duplicate Slide"
            >
              <Copy className="w-3 h-3" />
              <span>Duplicate</span>
            </button>
          </div>
        </div>

        {/* Center: Interactive 16:9 Slide Canvas */}
        <div className="flex-1 flex flex-col bg-[#06080e] md:overflow-y-auto p-3 sm:p-6 lg:p-8 items-center justify-center relative select-text order-1 md:order-2">
          <div className="w-full max-w-4xl flex flex-col items-center">
            {/* Interactive Slide Canvas Control Strip */}
            <div className="w-full mb-3 flex flex-wrap items-center justify-between gap-2 bg-slate-900/80 border border-slate-800/90 rounded-xl px-3 py-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                  Interactive Layout:
                </span>
                {(['title', 'bullets', 'split', 'metrics', 'quote', 'conclusion'] as const).map((layoutType) => (
                  <button
                    key={layoutType}
                    type="button"
                    onClick={() => {
                      const patch: Partial<SlideItem> = { layout: layoutType };
                      if ((layoutType === 'bullets' || layoutType === 'conclusion' || layoutType === 'title') && (!currentSlide.bullets || currentSlide.bullets.length === 0)) {
                        patch.bullets = [
                          `Core strategic pillar for ${currentSlide.title || deck.topic}`,
                          `Measurable execution milestone and quality benchmark`,
                          `Long-term impact and continuous optimization`,
                        ];
                      }
                      if (layoutType === 'split' && !currentSlide.leftColumn) {
                        patch.leftColumn = {
                          title: 'Dimension A — Baseline',
                          points: ['Foundational framework & scope', 'Core operational parameters'],
                        };
                        patch.rightColumn = {
                          title: 'Dimension B — Breakthroughs',
                          points: ['High-efficiency execution', 'Verified measurable outcomes'],
                        };
                      }
                      if (layoutType === 'metrics' && (!currentSlide.metrics || currentSlide.metrics.length === 0)) {
                        patch.metrics = [
                          { label: 'Impact Lift', value: '3.8x', subtext: 'Accelerated outcome' },
                          { label: 'Adoption Rate', value: '92%', subtext: 'Target benchmark' },
                          { label: 'Reliability', value: '99.4%', subtext: 'Verified standard' },
                        ];
                      }
                      if (layoutType === 'quote' && !currentSlide.quoteText) {
                        patch.quoteText = `Mastering ${deck.topic || currentSlide.title} transforms strategic vision into measurable reality.`;
                        patch.quoteAuthor = '2026 Executive Keynote';
                      }
                      handleUpdateCurrentSlide(patch);
                      showToast(`🎨 Switched slide to "${layoutType.toUpperCase()}" layout!`);
                    }}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      currentSlide.layout === layoutType
                        ? 'bg-cyan-500 text-slate-950 shadow-xs'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white'
                    }`}
                  >
                    {layoutType}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={handleGenerateAiSlidePhoto}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 transition-all cursor-pointer"
                  title="Generate a topic-matched AI photograph for this slide"
                >
                  <Sparkles className="w-3 h-3 text-cyan-400" />
                  <span>AI Slide Visual</span>
                </button>

                <button
                  type="button"
                  onClick={handleNarrateCurrentSlide}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                    isNarratingSlide
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 animate-pulse'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                  }`}
                  title="Read this slide aloud with AI Voice Narration"
                >
                  <Play className="w-3 h-3 text-emerald-400" />
                  <span>{isNarratingSlide ? 'Stop Narration' : 'Narrate Slide'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowInteractiveQuiz((prev) => !prev);
                    setSelectedQuizOption(null);
                  }}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                    showInteractiveQuiz
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-slate-700'
                  }`}
                  title="Toggle Interactive Live Audience Quiz Check on this slide"
                >
                  <span>🎯 {showInteractiveQuiz ? 'Hide Live Quiz' : 'Interactive Quiz'}</span>
                </button>
              </div>
            </div>

            {/* 16:9 Aspect Ratio Slide Canvas */}
            <div
              ref={slideStageRef}
              className={`w-full min-h-[280px] sm:aspect-[16/9] rounded-2xl p-4 sm:p-10 lg:p-12 flex flex-col justify-between shadow-2xl border transition-all duration-300 relative overflow-y-auto scroll-mt-6 ${theme.bgClass} ${theme.accentBorder} ${getFontFamilyClass(typography.fontFamily)}`}
            >
              {/* Subtle Ambient Glow */}
              <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

              {/* Header Zone: Badge & Branding */}
              <div className="flex items-center justify-between relative z-10">
                <span
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={(e) => handleUpdateCurrentSlide({ badge: e.currentTarget.textContent || '' })}
                  title="Click to edit badge text directly"
                  className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border outline-none focus:ring-2 focus:ring-cyan-400/60 cursor-text ${theme.badgeBg}`}
                >
                  {currentSlide.badge || `0${activeSlideIndex + 1} / SLIDE`}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-cyan-400/80 bg-cyan-950/40 border border-cyan-500/20 px-2 py-0.5 rounded-md hidden sm:inline">
                    💡 Click any text or card to edit / highlight
                  </span>
                  <span className="text-[11px] font-mono tracking-wider text-slate-500 font-semibold">
                    LE FLOU RESOLVE · SLIDE {activeSlideIndex + 1} / {deck.slides.length}
                  </span>
                </div>
              </div>

              {/* Center Zone: Slide Content & Custom Photos */}
              <div
                className={`flex-1 flex flex-col justify-center my-3 relative z-10 ${
                  typography.alignment === 'center' ? 'text-center items-center' : 'text-left'
                }`}
              >
                {/* Slide Title (Click-to-Edit Inline) */}
                <h2
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={(e) =>
                    handleUpdateCurrentSlide({ title: e.currentTarget.textContent || currentSlide.title })
                  }
                  title="Click to edit slide title directly"
                  className={`font-extrabold tracking-tight mb-2 outline-none focus:ring-2 focus:ring-cyan-500/50 rounded-lg px-1 -mx-1 cursor-text transition-all ${theme.textPrimary} ${getTitleSizeClass(
                    typography.titleSize
                  )}`}
                >
                  {currentSlide.title}
                </h2>

                {/* Subtitle (Click-to-Edit Inline) */}
                {currentSlide.subtitle && (
                  <p
                    contentEditable
                    suppressContentEditableWarning
                    onBlur={(e) =>
                      handleUpdateCurrentSlide({ subtitle: e.currentTarget.textContent || '' })
                    }
                    title="Click to edit subtitle directly"
                    className={`mb-4 max-w-2xl leading-relaxed outline-none focus:ring-2 focus:ring-cyan-500/40 rounded-lg px-1 -mx-1 cursor-text ${theme.textSecondary} ${getBodySizeClass(
                      typography.bodySize
                    )}`}
                  >
                    {currentSlide.subtitle}
                  </p>
                )}

                {/* Main Content Grid (Supports Custom Photo Display) */}
                <div className={`w-full ${currentSlide.photoUrl ? 'grid grid-cols-1 md:grid-cols-2 gap-4 items-center' : ''}`}>
                  {/* Left Column / Primary Content */}
                  <div className="w-full space-y-3">
                    {/* Split Layout */}
                    {currentSlide.layout === 'split' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                        {currentSlide.leftColumn && (
                          <div
                            onClick={() => setHighlightedItemIdx(highlightedItemIdx === 0 ? null : 0)}
                            className={`p-4 rounded-xl border transition-all cursor-pointer ${theme.cardBg} ${
                              highlightedItemIdx === 0 ? 'ring-2 ring-cyan-400 scale-[1.01]' : ''
                            }`}
                          >
                            <h3
                              contentEditable
                              suppressContentEditableWarning
                              onClick={(e) => e.stopPropagation()}
                              onBlur={(e) =>
                                handleUpdateCurrentSlide({
                                  leftColumn: {
                                    ...currentSlide.leftColumn!,
                                    title: e.currentTarget.textContent || currentSlide.leftColumn!.title,
                                  },
                                })
                              }
                              className={`font-bold uppercase tracking-wider mb-2 outline-none focus:ring-1 focus:ring-cyan-400 rounded px-1 -mx-1 cursor-text ${theme.accent} ${getBodySizeClass(typography.bodySize)}`}
                            >
                              {currentSlide.leftColumn.title}
                            </h3>
                            <ul className={`space-y-1.5 ${getBodySizeClass(typography.bodySize)}`}>
                              {currentSlide.leftColumn.points.map((pt, pIdx) => (
                                <li key={pIdx} className="flex items-start gap-2 text-slate-300">
                                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 shrink-0" />
                                  <span
                                    contentEditable
                                    suppressContentEditableWarning
                                    onClick={(e) => e.stopPropagation()}
                                    onBlur={(e) => {
                                      const updatedPts = [...currentSlide.leftColumn!.points];
                                      updatedPts[pIdx] = e.currentTarget.textContent || pt;
                                      handleUpdateCurrentSlide({
                                        leftColumn: { ...currentSlide.leftColumn!, points: updatedPts },
                                      });
                                    }}
                                    className="outline-none focus:ring-1 focus:ring-cyan-400 rounded px-1 -mx-1 cursor-text flex-1"
                                  >
                                    {pt}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {currentSlide.rightColumn && (
                          <div
                            onClick={() => setHighlightedItemIdx(highlightedItemIdx === 1 ? null : 1)}
                            className={`p-4 rounded-xl border transition-all cursor-pointer ${theme.cardBg} ${
                              highlightedItemIdx === 1 ? 'ring-2 ring-indigo-400 scale-[1.01]' : ''
                            }`}
                          >
                            <h3
                              contentEditable
                              suppressContentEditableWarning
                              onClick={(e) => e.stopPropagation()}
                              onBlur={(e) =>
                                handleUpdateCurrentSlide({
                                  rightColumn: {
                                    ...currentSlide.rightColumn!,
                                    title: e.currentTarget.textContent || currentSlide.rightColumn!.title,
                                  },
                                })
                              }
                              className={`font-bold uppercase tracking-wider mb-2 outline-none focus:ring-1 focus:ring-indigo-400 rounded px-1 -mx-1 cursor-text ${theme.accent} ${getBodySizeClass(typography.bodySize)}`}
                            >
                              {currentSlide.rightColumn.title}
                            </h3>
                            <ul className={`space-y-1.5 ${getBodySizeClass(typography.bodySize)}`}>
                              {currentSlide.rightColumn.points.map((pt, pIdx) => (
                                <li key={pIdx} className="flex items-start gap-2 text-slate-300">
                                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5 shrink-0" />
                                  <span
                                    contentEditable
                                    suppressContentEditableWarning
                                    onClick={(e) => e.stopPropagation()}
                                    onBlur={(e) => {
                                      const updatedPts = [...currentSlide.rightColumn!.points];
                                      updatedPts[pIdx] = e.currentTarget.textContent || pt;
                                      handleUpdateCurrentSlide({
                                        rightColumn: { ...currentSlide.rightColumn!, points: updatedPts },
                                      });
                                    }}
                                    className="outline-none focus:ring-1 focus:ring-indigo-400 rounded px-1 -mx-1 cursor-text flex-1"
                                  >
                                    {pt}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Metrics Cards Layout */}
                    {currentSlide.layout === 'metrics' && currentSlide.metrics && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
                        {currentSlide.metrics.map((m, mIdx) => (
                          <div
                            key={mIdx}
                            onClick={() => setHighlightedItemIdx(highlightedItemIdx === mIdx ? null : mIdx)}
                            className={`p-3.5 rounded-xl border text-center flex flex-col justify-center transition-all cursor-pointer ${theme.cardBg} ${
                              highlightedItemIdx === mIdx ? 'ring-2 ring-cyan-400 scale-[1.03] shadow-lg shadow-cyan-500/10' : 'hover:border-cyan-500/40'
                            }`}
                          >
                            <span
                              contentEditable
                              suppressContentEditableWarning
                              onClick={(e) => e.stopPropagation()}
                              onBlur={(e) => {
                                const updatedMetrics = [...currentSlide.metrics!];
                                updatedMetrics[mIdx] = { ...m, value: e.currentTarget.textContent || m.value };
                                handleUpdateCurrentSlide({ metrics: updatedMetrics });
                              }}
                              className={`text-2xl sm:text-3xl font-extrabold tracking-tight mb-0.5 outline-none focus:ring-1 focus:ring-cyan-400 rounded cursor-text ${theme.accent}`}
                            >
                              {m.value}
                            </span>
                            <span
                              contentEditable
                              suppressContentEditableWarning
                              onClick={(e) => e.stopPropagation()}
                              onBlur={(e) => {
                                const updatedMetrics = [...currentSlide.metrics!];
                                updatedMetrics[mIdx] = { ...m, label: e.currentTarget.textContent || m.label };
                                handleUpdateCurrentSlide({ metrics: updatedMetrics });
                              }}
                              className={`font-bold text-slate-200 outline-none focus:ring-1 focus:ring-cyan-400 rounded cursor-text ${getBodySizeClass(typography.bodySize)}`}
                            >
                              {m.label}
                            </span>
                            {m.subtext && (
                              <span className="text-[11px] text-slate-400 mt-0.5">
                                {m.subtext}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Bullets & Conclusion Layout (Interactive Click-to-Highlight + Click-to-Edit) */}
                    {(currentSlide.layout === 'bullets' || currentSlide.layout === 'conclusion' || currentSlide.layout === 'title') && currentSlide.bullets && (
                      <div className="space-y-2 w-full text-left">
                        {currentSlide.bullets.map((b, bIdx) => (
                          <div
                            key={bIdx}
                            onClick={() => setHighlightedItemIdx(highlightedItemIdx === bIdx ? null : bIdx)}
                            className={`group flex items-start gap-2.5 p-2.5 sm:p-3 rounded-xl border transition-all cursor-pointer ${theme.cardBg} ${
                              highlightedItemIdx === bIdx
                                ? 'ring-2 ring-cyan-400 bg-cyan-950/30 scale-[1.01] shadow-md'
                                : 'hover:border-slate-600'
                            }`}
                          >
                            <CheckCircle2 className={`w-4 h-4 mt-0.5 shrink-0 ${theme.accent}`} />
                            <span
                              contentEditable
                              suppressContentEditableWarning
                              onClick={(e) => e.stopPropagation()}
                              onBlur={(e) => {
                                const updatedBullets = [...(currentSlide.bullets || [])];
                                updatedBullets[bIdx] = e.currentTarget.textContent || b;
                                handleUpdateCurrentSlide({ bullets: updatedBullets });
                              }}
                              title="Click to edit this point directly"
                              className={`flex-1 text-slate-200 leading-relaxed font-medium outline-none focus:ring-1 focus:ring-cyan-400 rounded px-1 -mx-1 cursor-text ${getBodySizeClass(typography.bodySize)}`}
                            >
                              {b}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const updated = (currentSlide.bullets || []).filter((_, i) => i !== bIdx);
                                handleUpdateCurrentSlide({ bullets: updated });
                              }}
                              className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 p-0.5 transition-opacity"
                              title="Remove bullet point"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            const updated = [
                              ...(currentSlide.bullets || []),
                              `New key insight on ${currentSlide.title || deck.topic} (click to edit)`,
                            ];
                            handleUpdateCurrentSlide({ bullets: updated });
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 px-2 py-1 rounded-lg bg-slate-900/60 border border-slate-800 hover:border-cyan-500/40 transition-all cursor-pointer"
                        >
                          <PlusCircle className="w-3 h-3" />
                          <span>Add Interactive Bullet Point</span>
                        </button>
                      </div>
                    )}

                    {/* Quote Layout */}
                    {currentSlide.layout === 'quote' && currentSlide.quoteText && (
                      <div className="py-4 px-2 text-center w-full">
                        <p
                          contentEditable
                          suppressContentEditableWarning
                          onBlur={(e) =>
                            handleUpdateCurrentSlide({ quoteText: e.currentTarget.textContent || currentSlide.quoteText })
                          }
                          className={`text-base sm:text-lg italic max-w-2xl mx-auto leading-relaxed outline-none focus:ring-1 focus:ring-cyan-400 rounded px-2 cursor-text ${theme.textPrimary}`}
                        >
                          "{currentSlide.quoteText}"
                        </p>
                        {currentSlide.quoteAuthor && (
                          <p
                            contentEditable
                            suppressContentEditableWarning
                            onBlur={(e) =>
                              handleUpdateCurrentSlide({ quoteAuthor: e.currentTarget.textContent || currentSlide.quoteAuthor })
                            }
                            className="text-xs font-bold uppercase tracking-wider text-slate-400 mt-2 outline-none focus:ring-1 focus:ring-cyan-400 rounded cursor-text"
                          >
                            — {currentSlide.quoteAuthor}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Interactive Live Quiz & Knowledge Check Card */}
                    {showInteractiveQuiz && (
                      <div className="mt-3 p-3.5 rounded-xl bg-slate-950/90 border border-amber-500/40 text-left space-y-2 animate-in fade-in">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400">
                            🎯 Interactive Slide Knowledge Check
                          </span>
                          <span className="text-[10px] text-slate-400">Click an option to test comprehension</span>
                        </div>
                        <p className="text-xs font-bold text-white">
                          What is the primary focus of "{currentSlide.title}" within {deck.topic || deck.title}?
                        </p>
                        <div className="grid grid-cols-1 gap-1.5">
                          {[
                            currentSlide.bullets?.[0] ||
                              currentSlide.subtitle ||
                              `Driving measurable outcomes and structured execution in ${deck.topic || currentSlide.title}`,
                            `Ignoring domain data and relying strictly on unverified manual guesswork`,
                            `Postponing all strategic initiatives indefinitely without measurable KPIs`,
                          ].map((optText, optIdx) => {
                            const isSelected = selectedQuizOption === optIdx;
                            const isCorrect = optIdx === 0;
                            return (
                              <button
                                key={optIdx}
                                type="button"
                                onClick={() => setSelectedQuizOption(optIdx)}
                                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium border transition-all cursor-pointer flex items-center justify-between ${
                                  isSelected
                                    ? isCorrect
                                      ? 'bg-emerald-950/80 border-emerald-400 text-emerald-200 font-bold'
                                      : 'bg-rose-950/80 border-rose-400 text-rose-200'
                                    : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-amber-500/50 hover:text-white'
                                }`}
                              >
                                <span className="line-clamp-2">
                                  {String.fromCharCode(65 + optIdx)}. {optText.slice(0, 120)}
                                </span>
                                {isSelected && (
                                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-black/40 shrink-0 ml-2">
                                    {isCorrect ? '✅ Correct!' : '❌ Try Option A'}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Custom User-Added Sentences Section */}
                    {currentSlide.customSentences && currentSlide.customSentences.length > 0 && (
                      <div className="pt-2 border-t border-slate-800/60 space-y-2">
                        {currentSlide.customSentences.map((sentence, sIdx) => (
                          <div
                            key={sIdx}
                            className="p-2.5 rounded-lg bg-indigo-950/30 border border-indigo-500/20 text-indigo-100 flex items-start gap-2 text-xs"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 shrink-0" />
                            <span className="flex-1 font-sans">{sentence}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right Column / Custom Slide Photo Display */}
                  {currentSlide.photoUrl && (
                    <div className="relative group rounded-xl overflow-hidden border border-slate-700 bg-slate-900/80 shadow-lg max-h-64 sm:max-h-72 flex items-center justify-center">
                      <img
                        src={currentSlide.photoUrl}
                        alt={currentSlide.photoCaption || 'Slide Photo'}
                        className="w-full h-full object-cover max-h-64 sm:max-h-72 rounded-xl transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                      {currentSlide.photoCaption && (
                        <div className="absolute bottom-0 inset-x-0 bg-black/70 backdrop-blur-xs p-2 text-center text-[10px] text-slate-300 font-mono">
                          {currentSlide.photoCaption}
                        </div>
                      )}
                      <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={handleGenerateAiSlidePhoto}
                          className="p-1 bg-cyan-950/90 hover:bg-cyan-900 text-cyan-200 rounded text-xs"
                          title="Regenerate AI Slide Visual"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => photoFileInputRef.current?.click()}
                          className="p-1 bg-black/80 hover:bg-black text-white rounded text-xs"
                          title="Upload Custom Photo"
                        >
                          <Upload className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleUpdateCurrentSlide({ photoUrl: undefined, photoCaption: undefined })}
                          className="p-1 bg-red-950/80 hover:bg-red-900 text-red-200 rounded text-xs"
                          title="Remove Photo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Strip: Presenter Notes Pill */}
              <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-800/40 relative z-10">
                <span>{deck.title}</span>
                {currentSlide.presenterNotes && (
                  <button
                    onClick={() => setShowNotes((prev) => !prev)}
                    className="flex items-center gap-1 text-[11px] text-cyan-400 hover:text-cyan-300 font-medium cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{showNotes ? 'Hide Speaker Notes' : 'View Speaker Notes'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Presenter Notes Expandable Drawer */}
            {showNotes && currentSlide.presenterNotes && (
              <div className="w-full mt-3 p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 flex items-start gap-2.5 animate-in fade-in">
                <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-cyan-300 block mb-0.5">Presenter Talking Points:</strong>
                  <p className="leading-relaxed">{currentSlide.presenterNotes}</p>
                </div>
              </div>
            )}

            {/* Slide Navigation Controls */}
            <div className="flex items-center justify-between w-full mt-4 px-2">
              <button
                onClick={() => setActiveSlideIndex((prev) => Math.max(prev - 1, 0))}
                disabled={activeSlideIndex === 0}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 disabled:opacity-30 cursor-pointer text-xs font-medium"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous Slide</span>
              </button>

              <div className="flex items-center gap-1 text-xs text-slate-400 font-mono">
                <span>Slide</span>
                <span className="font-bold text-white">{activeSlideIndex + 1}</span>
                <span>of</span>
                <span>{deck.slides.length}</span>
              </div>

              <button
                onClick={() => setActiveSlideIndex((prev) => Math.min(prev + 1, deck.slides.length - 1))}
                disabled={activeSlideIndex === deck.slides.length - 1}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 disabled:opacity-30 cursor-pointer text-xs font-medium"
              >
                <span>Next Slide</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Drawer: Live Slide, Photo & Custom Sentence Editor */}
        {isEditorOpen && (
          <div className="w-full md:w-80 lg:w-96 border-t md:border-t-0 md:border-l border-slate-900 bg-[#090b14] flex flex-col shrink-0 order-3 animate-in slide-in-from-right duration-200">
            <div className="p-3.5 border-b border-slate-900 flex items-center justify-between">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Sliders className="w-4 h-4 text-indigo-400" />
                <span>Custom Content &amp; Fonts</span>
              </span>
              <button
                onClick={() => setIsEditorOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
              {/* Add Custom Sentence Section */}
              <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-200 font-bold uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                    <PlusCircle className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Add Your Own Sentence</span>
                  </span>
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newSentenceText}
                    onChange={(e) => setNewSentenceText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddCustomSentence()}
                    placeholder="Type your custom sentence or paragraph..."
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                  <button
                    onClick={handleAddCustomSentence}
                    className="px-2.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs"
                  >
                    Add
                  </button>
                </div>

                {/* List of custom sentences on slide */}
                {currentSlide.customSentences && currentSlide.customSentences.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {currentSlide.customSentences.map((s, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-300"
                      >
                        <span className="truncate max-w-[200px]">{s}</span>
                        <button
                          onClick={() => handleRemoveCustomSentence(idx)}
                          className="p-1 text-slate-500 hover:text-red-400"
                          title="Remove sentence"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Slide Photo & Visual Upload Section */}
              <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-200 font-bold uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Slide Photo &amp; Visual</span>
                  </span>
                  {currentSlide.photoUrl && (
                    <button
                      onClick={() => handleUpdateCurrentSlide({ photoUrl: undefined, photoCaption: undefined })}
                      className="text-[10px] text-red-400 hover:underline"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>

                {currentSlide.photoUrl ? (
                  <div className="space-y-2">
                    <div className="w-full h-28 rounded-lg overflow-hidden border border-slate-700 bg-slate-950">
                      <img src={currentSlide.photoUrl} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                    <input
                      type="text"
                      value={currentSlide.photoCaption || ''}
                      onChange={(e) => handleUpdateCurrentSlide({ photoCaption: e.target.value })}
                      placeholder="Photo caption..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                    <button
                      onClick={() => photoFileInputRef.current?.click()}
                      className="w-full py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <Upload className="w-3 h-3" />
                      <span>Replace Photo</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <button
                      onClick={() => photoFileInputRef.current?.click()}
                      className="w-full py-2.5 rounded-lg border border-dashed border-cyan-500/40 bg-cyan-950/20 hover:bg-cyan-950/40 text-cyan-300 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <Upload className="w-4 h-4 text-cyan-400" />
                      <span>Upload Photo from Device</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Typography & Font Size Controls */}
              <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div className="flex items-center gap-1.5 text-slate-200 font-bold uppercase text-[11px] tracking-wider">
                  <Type className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Typography &amp; Font Size</span>
                </div>

                {/* Font Family */}
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Font Family
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: 'sans', label: 'Modern Sans' },
                      { id: 'serif', label: 'Luxury Serif' },
                      { id: 'mono', label: 'Tech Code' },
                      { id: 'display', label: 'Futurist Hero' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        onClick={() => handleUpdateTypography({ fontFamily: f.id as any })}
                        className={`px-2 py-1.5 rounded-lg text-xs font-medium border text-center transition-all cursor-pointer ${
                          typography.fontFamily === f.id
                            ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50 font-bold'
                            : 'bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-900'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Title Font Size */}
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Title Font Size
                  </label>
                  <div className="grid grid-cols-4 gap-1 text-center">
                    {(['sm', 'md', 'lg', 'xl'] as const).map((sz) => (
                      <button
                        key={sz}
                        onClick={() => handleUpdateTypography({ titleSize: sz })}
                        className={`py-1 rounded-md text-[11px] uppercase font-bold border transition-all cursor-pointer ${
                          typography.titleSize === sz
                            ? 'bg-indigo-600 text-white border-indigo-500'
                            : 'bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-900'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Body Font Size */}
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Body / Bullet Font Size
                  </label>
                  <div className="grid grid-cols-3 gap-1 text-center">
                    {(['sm', 'md', 'lg'] as const).map((sz) => (
                      <button
                        key={sz}
                        onClick={() => handleUpdateTypography({ bodySize: sz })}
                        className={`py-1 rounded-md text-[11px] uppercase font-bold border transition-all cursor-pointer ${
                          typography.bodySize === sz
                            ? 'bg-indigo-600 text-white border-indigo-500'
                            : 'bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-900'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Title Alignment */}
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Text Alignment
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleUpdateTypography({ alignment: 'left' })}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                        typography.alignment === 'left'
                          ? 'bg-indigo-600 text-white border-indigo-500'
                          : 'bg-slate-950 text-slate-400 border-slate-800'
                      }`}
                    >
                      <AlignLeft className="w-3.5 h-3.5" />
                      <span>Left</span>
                    </button>
                    <button
                      onClick={() => handleUpdateTypography({ alignment: 'center' })}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                        typography.alignment === 'center'
                          ? 'bg-indigo-600 text-white border-indigo-500'
                          : 'bg-slate-950 text-slate-400 border-slate-800'
                      }`}
                    >
                      <AlignCenter className="w-3.5 h-3.5" />
                      <span>Center</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Slide Layout Switcher */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Current Slide Layout
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['title', 'bullets', 'split', 'metrics', 'quote', 'conclusion'] as const).map((l) => (
                    <button
                      key={l}
                      onClick={() => handleUpdateCurrentSlide({ layout: l })}
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold capitalize border transition-all cursor-pointer ${
                        currentSlide.layout === l
                          ? 'bg-indigo-600 text-white border-indigo-500'
                          : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-800'
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title & Subtitle */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Slide Title
                </label>
                <textarea
                  rows={2}
                  value={currentSlide.title || ''}
                  onChange={(e) => handleUpdateCurrentSlide({ title: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Subtitle
                </label>
                <textarea
                  rows={2}
                  value={currentSlide.subtitle || ''}
                  onChange={(e) => handleUpdateCurrentSlide({ subtitle: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Presenter Notes */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Speaker Notes (Private)
                </label>
                <textarea
                  rows={3}
                  value={currentSlide.presenterNotes || ''}
                  onChange={(e) => handleUpdateCurrentSlide({ presenterNotes: e.target.value })}
                  placeholder="Key points to mention when presenting this slide..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Templates Collection Modal */}
      {isTemplateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="w-full max-w-4xl bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl flex flex-col max-h-[88vh] overflow-hidden">
            {/* Header */}
            <div className="p-5 border-b border-slate-900 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
                  <LayoutTemplate className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white tracking-tight">
                    LE FLOU · Presentation Templates Collection
                  </h3>
                  <p className="text-xs text-slate-400">
                    Choose a ready-to-present, beautifully styled template deck for your topic
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsTemplateModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Template Grid */}
            <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {TEMPLATE_COLLECTION.map((t) => (
                <div
                  key={t.id}
                  className="p-4 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-900 hover:border-amber-500/40 transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20">
                        {t.category}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">
                        {t.deck.slides.length} Slides
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-white mb-1.5 group-hover:text-amber-300 transition-colors">
                      {t.name}
                    </h4>
                    <p className="text-xs text-slate-400 leading-relaxed mb-4">
                      {t.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                    <span className="text-[11px] text-slate-500 capitalize">
                      Theme: {THEME_CONFIGS[t.theme].name}
                    </span>
                    <button
                      onClick={() => handleSelectTemplate(t)}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-sm transition-all cursor-pointer active:scale-95"
                    >
                      Use Template
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Presentation Mode Overlay */}
      {isPresenting && (
        <div
          ref={presentationRef}
          className="fixed inset-0 z-50 bg-black flex flex-col justify-between p-6 sm:p-12 animate-in fade-in"
        >
          {/* Top Overlay Bar */}
          <div className="flex items-center justify-between text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <span className="font-bold text-white">{deck.title}</span>
              <span className="text-slate-600">·</span>
              <span className="font-mono text-cyan-400">
                Slide {activeSlideIndex + 1} of {deck.slides.length}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[11px] text-slate-500 hidden sm:inline">
                Use ← / → Arrow Keys to Navigate · ESC to Exit
              </span>
              <button
                onClick={() => setIsPresenting(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
              >
                Exit Slideshow (ESC)
              </button>
            </div>
          </div>

          {/* Full Screen Slide Canvas */}
          <div className="flex-1 flex items-center justify-center py-6">
            <div
              className={`w-full max-w-5xl aspect-[16/9] rounded-2xl p-8 sm:p-14 flex flex-col justify-between shadow-2xl border ${theme.bgClass} ${theme.accentBorder} ${getFontFamilyClass(typography.fontFamily)}`}
            >
              <div className="flex items-center justify-between">
                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${theme.badgeBg}`}>
                  {currentSlide.badge || `0${activeSlideIndex + 1} / SLIDE`}
                </span>
                <span className="text-xs font-mono text-slate-500 font-bold">LE FLOU</span>
              </div>

              <div className={`my-auto ${typography.alignment === 'center' ? 'text-center' : 'text-left'}`}>
                <h1 className={`font-extrabold tracking-tight mb-3 ${theme.textPrimary} ${getTitleSizeClass(typography.titleSize)}`}>
                  {currentSlide.title}
                </h1>
                {currentSlide.subtitle && (
                  <p className={`max-w-3xl leading-relaxed mb-6 ${theme.textSecondary} ${getBodySizeClass(typography.bodySize)} ${typography.alignment === 'center' ? 'mx-auto' : ''}`}>
                    {currentSlide.subtitle}
                  </p>
                )}

                {/* Bullets */}
                {(currentSlide.layout === 'bullets' || currentSlide.layout === 'conclusion' || currentSlide.layout === 'title') && currentSlide.bullets && (
                  <div className="space-y-3 mt-4 text-left">
                    {currentSlide.bullets.map((b, bIdx) => (
                      <div key={bIdx} className={`flex items-start gap-3 p-3.5 rounded-xl border ${theme.cardBg}`}>
                        <CheckCircle2 className={`w-5 h-5 mt-0.5 shrink-0 ${theme.accent}`} />
                        <span className={`text-slate-100 font-medium ${getBodySizeClass(typography.bodySize)}`}>{b}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Custom Sentences in Fullscreen */}
                {currentSlide.customSentences && currentSlide.customSentences.length > 0 && (
                  <div className="space-y-2 mt-4 text-left">
                    {currentSlide.customSentences.map((s, sIdx) => (
                      <div key={sIdx} className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-500/30 text-indigo-100 text-sm">
                        {s}
                      </div>
                    ))}
                  </div>
                )}

                {/* Metrics */}
                {currentSlide.layout === 'metrics' && currentSlide.metrics && (
                  <div className="grid grid-cols-3 gap-6 mt-4">
                    {currentSlide.metrics.map((m, mIdx) => (
                      <div key={mIdx} className={`p-6 rounded-2xl border text-center ${theme.cardBg}`}>
                        <div className={`text-4xl sm:text-5xl font-extrabold mb-1 ${theme.accent}`}>
                          {m.value}
                        </div>
                        <div className={`font-bold text-white ${getBodySizeClass(typography.bodySize)}`}>{m.label}</div>
                        {m.subtext && <div className="text-xs text-slate-400 mt-1">{m.subtext}</div>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="text-right text-xs text-slate-500 font-mono">
                Slide {activeSlideIndex + 1} of {deck.slides.length}
              </div>
            </div>
          </div>

          {/* Bottom Floating Navigation Bar in Presentation Mode */}
          <div className="flex items-center justify-center gap-4">
            <button
              onClick={() => setActiveSlideIndex((prev) => Math.max(prev - 1, 0))}
              disabled={activeSlideIndex === 0}
              className="p-3 rounded-full bg-slate-900/90 hover:bg-slate-800 text-white disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-xs font-mono text-slate-400">
              {activeSlideIndex + 1} / {deck.slides.length}
            </span>
            <button
              onClick={() => setActiveSlideIndex((prev) => Math.min(prev + 1, deck.slides.length - 1))}
              disabled={activeSlideIndex === deck.slides.length - 1}
              className="p-3 rounded-full bg-slate-900/90 hover:bg-slate-800 text-white disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
