import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Code2,
  Copy,
  Check,
  Download,
  Send,
  Plus,
  Loader2,
  Terminal,
  FileCode2,
  Wand2,
  CheckSquare,
  Square,
  Mail,
  Wrench,
  Edit3,
  FileText,
  Crown,
  Lock,
  ArrowDown,
} from 'lucide-react';
import { NexaLogo } from './NexaLogo';
import { MarkdownRenderer } from './MarkdownRenderer';
import { ViewTab, AppSettings, PresentationDeck, UserProfile } from '../types';
import { playUiSound } from '../utils/audio';
import { downloadDeckAsPptx, generateStructuredDeck } from '../utils/deckParser';
import { getPlanCapabilities, isFreeVipEmail } from '../utils/storage';
import { containsExplicitContent } from './ImageStudio';

export interface WorkProject {
  id: string;
  title: string;
  filename: string;
  language: string;
  code: string;
  framework: string;
  history: Array<{ id: string; role: 'user' | 'assistant'; text: string }>;
}

interface WorkStudioProps {
  project: WorkProject | null;
  onChangeProject: (project: WorkProject | null) => void;
  settings: AppSettings;
  onToggleAutoScroll?: () => void;
  onSelectTab: (tab: ViewTab) => void;
  themeMode: 'dark' | 'light';
  currentUser?: UserProfile;
  onOpenSubscription?: () => void;
}

const WORK_DRAFT_KEY = 'leflou_work_code_draft';

const QUICK_LANGUAGES = [
  { id: 'auto', label: 'Auto' },
  { id: 'python', label: 'Python' },
  { id: 'javascript', label: 'JavaScript' },
  { id: 'java', label: 'Java' },
];

const ALL_LANGUAGES = [
  { id: 'auto', label: 'Auto (Any Language)' },
  { id: 'python', label: 'Python (.py)' },
  { id: 'javascript', label: 'JavaScript (.js)' },
  { id: 'typescript', label: 'TypeScript (.ts)' },
  { id: 'java', label: 'Java (.java)' },
  { id: 'c', label: 'C (.c)' },
  { id: 'cpp', label: 'C++ (.cpp)' },
  { id: 'csharp', label: 'C# (.cs)' },
  { id: 'go', label: 'Go (.go)' },
  { id: 'rust', label: 'Rust (.rs)' },
  { id: 'php', label: 'PHP (.php)' },
  { id: 'swift', label: 'Swift (.swift)' },
  { id: 'kotlin', label: 'Kotlin (.kt)' },
  { id: 'dart', label: 'Dart / Flutter (.dart)' },
  { id: 'ruby', label: 'Ruby (.rb)' },
  { id: 'sql', label: 'SQL (.sql)' },
  { id: 'bash', label: 'Bash / Shell (.sh)' },
  { id: 'r', label: 'R (.R)' },
  { id: 'lua', label: 'Lua (.lua)' },
  { id: 'scala', label: 'Scala (.scala)' },
  { id: 'solidity', label: 'Solidity (.sol)' },
  { id: 'matlab', label: 'MATLAB (.m)' },
  { id: 'perl', label: 'Perl (.pl)' },
];

const CODE_TEMPLATES: Array<{
  title: string;
  subtitle: string;
  prompt: string;
  framework: string;
  badge: string;
}> = [
  {
    title: 'Python Data Script',
    subtitle: 'Clean CSV analyzer & summary stats',
    prompt:
      'Write a clean, well-documented Python script that parses a CSV dataset, computes summary statistics, detects outliers, and exports a formatted JSON report.',
    framework: 'python',
    badge: 'Python',
  },
  {
    title: 'Java OOP Manager',
    subtitle: 'Clean classes, sorting & console tests',
    prompt:
      'Write a clean, production-grade Java program implementing a Student Grade & Attendance Manager with sorting, averages, and console tests.',
    framework: 'java',
    badge: 'Java',
  },
  {
    title: 'TypeScript REST API',
    subtitle: 'Typed CRUD endpoints & input validation',
    prompt:
      'Write a clean TypeScript Express REST API for a task tracker with strict input validation, error middleware, and in-memory CRUD routes.',
    framework: 'typescript',
    badge: 'TypeScript',
  },
  {
    title: 'SQL Analytics Queries',
    subtitle: 'Schema, joins & monthly KPI rollups',
    prompt:
      'Write a clean PostgreSQL script with normalized orders/customers tables, indexes, and window-function queries for monthly revenue growth and retention.',
    framework: 'sql',
    badge: 'SQL',
  },
];

type WorkSection = 'code' | 'ppt' | 'docs' | 'easy';
type EasyToolKind = 'email' | 'checklist' | 'fix-code' | 'summarize';
type DocTypeKind = 'report' | 'essay' | 'proposal' | 'technical' | 'letter' | 'study-guide';

export const WorkStudio: React.FC<WorkStudioProps> = ({
  project,
  onChangeProject,
  settings,
  onToggleAutoScroll,
  onSelectTab,
  themeMode,
  currentUser,
  onOpenSubscription,
}) => {
  const isLight = themeMode === 'light';
  const autoScroll = settings.autoScrollResponse !== false;
  const [section, setSection] = useState<WorkSection>('code');

  const isVipFree = isFreeVipEmail(currentUser?.email);
  const planCaps = getPlanCapabilities(currentUser?.plan || 'Silver', currentUser?.isFounder || isVipFree);
  const maxAllowedSlides = Math.max(50, isVipFree ? 50 : planCaps.maxSlides);

  // --- CODE BUILDER STATE (auto-saved draft) ---
  const [promptInput, setPromptInput] = useState<string>(() => {
    try {
      return localStorage.getItem(WORK_DRAFT_KEY) || '';
    } catch {
      return '';
    }
  });
  const [framework, setFramework] = useState<string>('auto');
  const [isBuilding, setIsBuilding] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<'chat' | 'code'>('code');
  const [copied, setCopied] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // --- INLINE PPT GENERATOR STATE (Silver 20 | Gold 30 | Platinum 50) ---
  const [pptTopic, setPptTopic] = useState('');
  const [pptSlidesCount, setPptSlidesCount] = useState(12);
  const [pptTone, setPptTone] = useState<'Executive & Deep' | 'Startup Pitch' | 'Academic & Research' | 'Creative Keynote'>('Executive & Deep');
  const [pptTheme, setPptTheme] = useState<'obsidian' | 'minimal' | 'cyber' | 'emerald'>('obsidian');
  const [isGeneratingPpt, setIsGeneratingPpt] = useState(false);
  const [workDeck, setWorkDeck] = useState<PresentationDeck | null>(null);
  const [editingSlideIdx, setEditingSlideIdx] = useState<number | null>(null);
  const [pptError, setPptError] = useState<string | null>(null);

  // --- DOCUMENT WRITER STATE ---
  const [docType, setDocType] = useState<DocTypeKind>('report');
  const [docTone, setDocTone] = useState<'Executive' | 'Academic' | 'Creative' | 'Technical'>('Executive');
  const [docLength, setDocLength] = useState<'Concise' | 'Detailed' | 'Comprehensive'>('Detailed');
  const [docTopic, setDocTopic] = useState('');
  const [docInstructions, setDocInstructions] = useState('');
  const [isWritingDoc, setIsWritingDoc] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [generatedDoc, setGeneratedDoc] = useState<{
    title: string;
    typeLabel: string;
    markdown: string;
    wordCount: number;
    model?: string;
  } | null>(null);
  const [isEditingDoc, setIsEditingDoc] = useState(false);
  const [docCopied, setDocCopied] = useState(false);

  // --- EASY TOOLS STATE ---
  const [easyKind, setEasyKind] = useState<EasyToolKind>('email');
  const [easyTone, setEasyTone] = useState<'Professional' | 'Friendly' | 'Short'>('Professional');
  const [easyInput, setEasyInput] = useState('');
  const [easyOutput, setEasyOutput] = useState('');
  const [easyError, setEasyError] = useState<string | null>(null);
  const [easyChecklist, setEasyChecklist] = useState<Array<{ id: string; text: string; done: boolean }>>([]);
  const [isRunningEasy, setIsRunningEasy] = useState(false);
  const [easyCopied, setEasyCopied] = useState(false);

  const codeTextareaRef = useRef<HTMLTextAreaElement>(null);
  const pptResultRef = useRef<HTMLDivElement>(null);
  const docResultRef = useRef<HTMLDivElement>(null);
  const easyResultRef = useRef<HTMLDivElement>(null);
  const [codeResponseSeq, setCodeResponseSeq] = useState(0);
  const [pptResponseSeq, setPptResponseSeq] = useState(0);
  const [docResponseSeq, setDocResponseSeq] = useState(0);
  const [easyResponseSeq, setEasyResponseSeq] = useState(0);

  useEffect(() => {
    try {
      if (promptInput) {
        localStorage.setItem(WORK_DRAFT_KEY, promptInput);
      } else {
        localStorage.removeItem(WORK_DRAFT_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [promptInput]);

  useEffect(() => {
    if (!autoScroll) return;
    const t = setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 60);
    return () => clearTimeout(t);
  }, [project?.history?.length, isBuilding, autoScroll]);

  useEffect(() => {
    if (!autoScroll || codeResponseSeq === 0) return;
    const t = setTimeout(() => {
      codeTextareaRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }, 90);
    return () => clearTimeout(t);
  }, [codeResponseSeq, autoScroll]);

  useEffect(() => {
    if (!autoScroll || pptResponseSeq === 0 || !workDeck) return;
    const t = setTimeout(() => {
      pptResultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 90);
    return () => clearTimeout(t);
  }, [pptResponseSeq, autoScroll, workDeck]);

  useEffect(() => {
    if (!autoScroll || docResponseSeq === 0 || !generatedDoc) return;
    const t = setTimeout(() => {
      docResultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 90);
    return () => clearTimeout(t);
  }, [docResponseSeq, autoScroll, generatedDoc]);

  useEffect(() => {
    if (!autoScroll || easyResponseSeq === 0) return;
    const t = setTimeout(() => {
      easyResultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 90);
    return () => clearTimeout(t);
  }, [easyResponseSeq, autoScroll]);

  // --- CODE GENERATION ---
  const handleGenerateCode = async (customPrompt?: string, customFramework?: string) => {
    const finalPrompt = (customPrompt ?? promptInput).trim();
    if (!finalPrompt || isBuilding) return;
    if (containsExplicitContent(finalPrompt)) {
      setErrorMsg('Explicit or inappropriate content is strictly blocked.');
      return;
    }

    const activeFramework = customFramework || project?.framework || framework;
    setErrorMsg(null);
    setIsBuilding(true);
    if (settings.soundEffects) playUiSound('send');

    const userEntry = {
      id: 'u_' + Date.now(),
      role: 'user' as const,
      text: finalPrompt,
    };

    if (project) {
      onChangeProject({
        ...project,
        history: [...project.history, userEntry],
      });
    }
    setPromptInput('');
    try {
      localStorage.removeItem(WORK_DRAFT_KEY);
    } catch {
      // ignore
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 28000);
    try {
      const res = await fetch('/api/generate-code', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: finalPrompt,
          existingCode: project?.code || '',
          framework: activeFramework,
          history: project?.history || [],
        }),
      });
      clearTimeout(timer);

      const data = await res.json();
      if (res.status === 400 && data?.isBlocked) {
        setErrorMsg(data.error || 'Explicit or harmful content is strictly blocked.');
        setIsBuilding(false);
        return;
      }
      if (!res.ok) {
        throw new Error(data.error || 'Server error');
      }

      const assistantEntry = {
        id: 'a_' + Date.now(),
        role: 'assistant' as const,
        text: data.summary || `Generated ${data.filename || 'code'} cleanly.`,
      };

      const nextProject: WorkProject = {
        id: project?.id || 'proj_' + Date.now(),
        title: data.title || project?.title || 'Untitled Build',
        filename: data.filename || 'main.py',
        language: data.language || activeFramework,
        code: data.code || '',
        framework: activeFramework,
        history: project
          ? [...project.history, userEntry, assistantEntry]
          : [userEntry, assistantEntry],
      };

      onChangeProject(nextProject);
      setMobilePane('code');
      setCodeResponseSeq((s) => s + 1);
      if (settings.soundEffects) playUiSound('receive');
    } catch {
      clearTimeout(timer);
      const safeTitle = finalPrompt.replace(/[<>&"']/g, '').slice(0, 44) || 'Starter Program';
      const fallbackLang = activeFramework === 'auto' ? 'python' : activeFramework;
      const extMap: Record<string, string> = {
        python: 'main.py',
        javascript: 'index.js',
        typescript: 'app.ts',
        java: 'Main.java',
        sql: 'query.sql',
        cpp: 'main.cpp',
        go: 'main.go',
        rust: 'main.rs',
      };
      const fallbackFilename = extMap[fallbackLang] || 'main.py';
      let fallbackCode = `# ${safeTitle}\n\ndef main():\n    print("Running: ${safeTitle}")\n\nif __name__ == "__main__":\n    main()\n`;
      if (fallbackLang === 'javascript' || fallbackLang === 'typescript') {
        fallbackCode = `// ${safeTitle}\n\nexport function run() {\n  console.log("Running: ${safeTitle}");\n  return { ok: true };\n}\n\nrun();\n`;
      } else if (fallbackLang === 'java') {
        fallbackCode = `// ${safeTitle}\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println("Running: ${safeTitle}");\n    }\n}\n`;
      }
      const assistantEntry = {
        id: 'a_' + Date.now(),
        role: 'assistant' as const,
        text: `Generated ${fallbackFilename} starter template ready to edit.`,
      };
      onChangeProject({
        id: project?.id || 'proj_' + Date.now(),
        title: safeTitle,
        filename: fallbackFilename,
        language: fallbackLang,
        code: fallbackCode,
        framework: activeFramework,
        history: project ? [...project.history, userEntry, assistantEntry] : [userEntry, assistantEntry],
      });
      setMobilePane('code');
      setCodeResponseSeq((s) => s + 1);
    } finally {
      setIsBuilding(false);
    }
  };

  const handleCopyCode = async () => {
    if (!project?.code) return;
    try {
      await navigator.clipboard.writeText(project.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleDownloadCode = () => {
    if (!project?.code) return;
    const blob = new Blob([project.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = project.filename || 'index.html';
    link.click();
    URL.revokeObjectURL(url);
  };

  // --- INLINE PPT GENERATION (Up to 50 Slides: 8, 12, 20, 30, 50) ---
  const handleGenerateWorkPpt = async (customTopic?: string) => {
    const cleanTopic = (customTopic ?? pptTopic).trim();
    if (!cleanTopic || isGeneratingPpt) return;
    if (containsExplicitContent(cleanTopic)) {
      setPptError('Explicit or inappropriate content is strictly blocked.');
      return;
    }
    const targetSlides = Math.min(Math.max(Number(pptSlidesCount) || 12, 3), 50);
    setPptError(null);
    setIsGeneratingPpt(true);
    setEditingSlideIdx(null);
    if (settings.soundEffects) playUiSound('send');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 22000);

    try {
      const res = await fetch('/api/generate-presentation', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: cleanTopic,
          slideCount: targetSlides,
          tone: pptTone,
          audience: 'Executives, Professionals & Students',
          theme: pptTheme,
        }),
      });
      clearTimeout(timer);
      const data = await res.json();
      if (res.status === 400 && data?.isBlocked) {
        setPptError(data.error || 'Explicit content is blocked.');
        setIsGeneratingPpt(false);
        return;
      }
      if (res.ok && data?.deck && Array.isArray(data.deck.slides) && data.deck.slides.length >= targetSlides) {
        setWorkDeck(data.deck);
      } else {
        setWorkDeck(generateStructuredDeck(cleanTopic, targetSlides));
      }
      setPptResponseSeq((s) => s + 1);
      if (settings.soundEffects) playUiSound('receive');
    } catch {
      clearTimeout(timer);
      setWorkDeck(generateStructuredDeck(cleanTopic, targetSlides));
      setPptResponseSeq((s) => s + 1);
    } finally {
      setIsGeneratingPpt(false);
    }
  };

  // --- DOCUMENT WRITER EXECUTION ---
  const handleGenerateDocument = async (customTopic?: string, customDocType?: DocTypeKind) => {
    const cleanTopic = (customTopic ?? docTopic).trim();
    const activeType = customDocType ?? docType;
    if (!cleanTopic || isWritingDoc) return;
    if (containsExplicitContent(`${cleanTopic} ${docInstructions}`)) {
      setDocError('Explicit or inappropriate content is strictly blocked.');
      return;
    }
    setDocError(null);
    setIsWritingDoc(true);
    setIsEditingDoc(false);
    if (settings.soundEffects) playUiSound('send');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);

    try {
      const res = await fetch('/api/generate-document', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...(settings.secondaryApiKey ? { 'x-custom-api-key': settings.secondaryApiKey } : {}),
        },
        body: JSON.stringify({
          topic: cleanTopic,
          docType: activeType,
          tone: docTone,
          length: docLength,
          instructions: docInstructions.trim(),
        }),
      });
      clearTimeout(timer);
      const data = await res.json();
      if (res.status === 400 && data?.isBlocked) {
        setDocError(data.error || 'Explicit content is blocked.');
        return;
      }
      if (!res.ok) {
        throw new Error(data?.error || 'Could not generate document.');
      }
      setGeneratedDoc({
        title: data.title || cleanTopic,
        typeLabel: data.typeLabel || 'Document',
        markdown: data.markdown || '',
        wordCount: data.wordCount || 0,
        model: data.model,
      });
      setDocResponseSeq((s) => s + 1);
      if (settings.soundEffects) playUiSound('receive');
    } catch {
      clearTimeout(timer);
      const fallbackMd = `# ${cleanTopic}\n\n*Prepared in ${docTone} Tone (${docLength})*\n\n## 1. Executive Summary\nThis document examines **${cleanTopic}**, outlining core principles, operational workflows, measurable milestones, and practical recommendations.\n\n## 2. Core Pillars & Analysis\n- **Foundational Drivers:** Why ${cleanTopic} delivers high-leverage outcomes right now.\n- **Execution Architecture:** Repeatable workflows, quality benchmarks, and stakeholder alignment.\n- **Risk & Safeguards:** Proactive mitigation of bottlenecks, compliance gaps, and scalability constraints.\n\n## 3. Recommended Roadmap\n| Phase | Focus | Key Deliverable |\n| :--- | :--- | :--- |\n| Phase 1 (Days 1–30) | Discovery & Baseline | Clear requirements & baseline KPIs |\n| Phase 2 (Days 31–60) | Pilot Execution | Validated prototype and measurable results |\n| Phase 3 (Days 61–90) | Scale & Review | Full production rollout & documentation |\n\n## 4. Key Takeaways\n- Anchor execution in clear measurable milestones tailored to ${cleanTopic}.\n- Maintain rapid feedback loops across teams to sustain quality and impact.`;
      setGeneratedDoc({
        title: cleanTopic,
        typeLabel: 'Structured Document',
        markdown: fallbackMd,
        wordCount: fallbackMd.split(/\s+/).filter(Boolean).length,
        model: 'le-flou-doc-architect',
      });
      setDocResponseSeq((s) => s + 1);
      if (settings.soundEffects) playUiSound('receive');
    } finally {
      setIsWritingDoc(false);
    }
  };

  const handleDownloadDocument = (format: 'doc' | 'md') => {
    if (!generatedDoc) return;
    const safeName = (generatedDoc.title || 'le_flou_document')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .slice(0, 48);

    if (format === 'md') {
      const blob = new Blob([generatedDoc.markdown], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeName}.md`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    // Word-compatible .doc HTML export
    const htmlBody = generatedDoc.markdown
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/^###\s+(.+)$/gm, '<h3>$1</h3>')
      .replace(/^##\s+(.+)$/gm, '<h2>$1</h2>')
      .replace(/^#\s+(.+)$/gm, '<h1>$1</h1>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/^[-*]\s+(.+)$/gm, '<li>$1</li>')
      .replace(/\n\n/g, '</p><p>');

    const wordDoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${generatedDoc.title}</title><style>body{font-family:Calibri,Arial,sans-serif;line-height:1.6;color:#1e293b;max-width:780px;margin:32px auto;}h1{color:#0f172a;border-bottom:2px solid #c99b3b;padding-bottom:8px;}h2{color:#1e3a5f;margin-top:24px;}h3{color:#334155;}li{margin-bottom:6px;}</style></head><body><p>${htmlBody}</p></body></html>`;
    const blob = new Blob([wordDoc], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // --- EASY TOOLS EXECUTION (Dedicated /api/easy-tool endpoint) ---
  const handleRunEasyTool = async (customText?: string, customTool?: EasyToolKind) => {
    const clean = (customText ?? easyInput).trim();
    const activeTool = customTool ?? easyKind;
    if (!clean || isRunningEasy) return;
    if (containsExplicitContent(clean)) {
      setEasyError('Explicit or inappropriate content is strictly blocked.');
      return;
    }
    setIsRunningEasy(true);
    setEasyError(null);
    setEasyOutput('');
    if (activeTool === 'checklist') {
      setEasyChecklist([]);
    }
    if (settings.soundEffects) playUiSound('send');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 16000);

    try {
      const res = await fetch('/api/easy-tool', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tool: activeTool,
          input: clean,
          tone: easyTone,
        }),
      });
      clearTimeout(timer);
      const data = await res.json();
      if (res.status === 400 && data?.isBlocked) {
        setEasyError(data.error || 'Explicit content is blocked.');
        return;
      }
      if (!res.ok) {
        throw new Error(data?.error || 'Easy Tool failed.');
      }

      const text = String(data?.text || '').trim();
      const serverItems: string[] = Array.isArray(data?.items) ? data.items : [];

      if (activeTool === 'checklist') {
        const lines =
          serverItems.length > 0
            ? serverItems
            : text
                .split('\n')
                .map((l) => l.replace(/^[-*•\d.)\[\]xX\s]+/, '').trim())
                .filter((l) => l.length > 2)
                .slice(0, 12);
        if (lines.length > 0) {
          setEasyChecklist(
            lines.map((line, idx) => ({
              id: `chk_${Date.now()}_${idx}`,
              text: line,
              done: false,
            }))
          );
        } else {
          setEasyOutput(text || 'Checklist created!');
        }
      } else {
        setEasyOutput(text || 'Done! Try refining your prompt for a more specific result.');
      }
      setEasyResponseSeq((s) => s + 1);
      if (settings.soundEffects) playUiSound('receive');
    } catch {
      clearTimeout(timer);
      if (activeTool === 'checklist') {
        const items = [
          `Clarify core objective and scope for: ${clean.slice(0, 80)}`,
          'Gather required tools, data, and key references',
          'Complete initial structured draft or milestone',
          'Review quality, test edge cases, and finalize output',
        ];
        setEasyChecklist(
          items.map((line, idx) => ({
            id: `chk_${Date.now()}_${idx}`,
            text: line,
            done: false,
          }))
        );
      } else if (activeTool === 'email') {
        setEasyOutput(`Subject: ${clean.slice(0, 60)}\n\nHi there,\n\nI am writing regarding ${clean}.\n\nPlease let me know if you need any additional details or next steps.\n\nBest regards,\n[Your Name]`);
      } else if (activeTool === 'fix-code') {
        setEasyOutput(`### Code Cleanup & Checklist\n- Verify null/undefined checks and error handling around async operations.\n- Ensure clear variable naming and modular function boundaries.\n\n\`\`\`\n${clean}\n\`\`\``);
      } else {
        setEasyOutput(`**TL;DR:** ${clean.split(/(?<=[.!?])\s+/)[0] || clean}\n\n- Key takeaway captured cleanly from your input.`);
      }
      setEasyResponseSeq((s) => s + 1);
      if (settings.soundEffects) playUiSound('receive');
    } finally {
      setIsRunningEasy(false);
    }
  };

  // Shared Spacious Work Section Bar (Code | PPT | Document Writer | Easy Tools)
  const renderSectionBar = () => (
    <div
      className={`shrink-0 px-4 sm:px-8 py-3.5 sm:py-4 border-b flex items-center justify-between gap-4 ${
        isLight ? 'bg-[#FAF6EE]/95 border-[#E7E0D2]' : 'bg-[#050814]/90 border-cyan-500/15'
      }`}
    >
      <div
        className={`flex items-center gap-1.5 sm:gap-2 p-1.5 rounded-full border overflow-x-auto no-scrollbar max-w-full ${
          isLight ? 'bg-[#F2ECE0] border-[#E4DCCB]' : 'bg-[#0a1024] border-white/10'
        }`}
      >
        {(
          [
            { id: 'code', label: 'Code Studio' },
            { id: 'ppt', label: 'PPT Maker' },
            { id: 'docs', label: 'Document Writer' },
            { id: 'easy', label: 'Easy Tools' },
          ] as Array<{ id: WorkSection; label: string }>
        ).map((tab) => {
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSection(tab.id);
                if (settings.soundEffects) playUiSound('click');
              }}
              className={`px-4 sm:px-5 py-2 rounded-full text-xs sm:text-[13px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? isLight
                    ? 'bg-[#FFFDF8] text-[#1F1A14] shadow-xs ring-1 ring-[#DECFA8]/60'
                    : 'bg-gradient-to-r from-cyan-500/25 to-violet-500/25 text-white ring-1 ring-cyan-400/40'
                  : isLight
                  ? 'text-[#665E52] hover:text-[#1F1A14]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {onToggleAutoScroll && (
          <button
            type="button"
            onClick={onToggleAutoScroll}
            className={`px-3.5 py-2 rounded-full border text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors ${
              autoScroll
                ? isLight
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                : isLight
                ? 'border-[#E4DCCB] bg-[#FFFDF8] text-[#5B5246]'
                : 'border-white/10 bg-white/5 text-slate-400'
            }`}
            title={`Auto-Scroll After Every Response: ${autoScroll ? 'ON' : 'OFF'}`}
          >
            <ArrowDown className={`w-3.5 h-3.5 ${autoScroll ? 'text-emerald-400' : 'text-slate-400'}`} />
            <span className="hidden sm:inline">Auto-Scroll {autoScroll ? 'On' : 'Off'}</span>
          </button>
        )}

        {section === 'code' && project && (
          <button
            type="button"
            onClick={() => {
              onChangeProject(null);
              setErrorMsg(null);
            }}
            className={`px-4 py-2 rounded-full border text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors ${
              isLight
                ? 'border-[#E4DCCB] bg-[#FFFDF8] text-[#352E24] hover:bg-[#F3EDE1]'
                : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Build</span>
          </button>
        )}
      </div>
    </div>
  );

  // =========================================================================
  // SECTION 2: WORK PPT GENERATOR (DIRECT, CLICK-TO-EDIT, PPTX DOWNLOAD)
  // =========================================================================
  if (section === 'ppt') {
    return (
      <div
        className={`flex-1 w-full h-full min-h-0 min-w-0 flex flex-col overflow-hidden ${
          isLight ? 'bg-gemini-light text-slate-900' : 'bg-gemini-dark text-slate-100'
        }`}
      >
        {renderSectionBar()}
        <div className="flex-1 min-h-0 studio-scroll px-5 sm:px-10 pt-8 sm:pt-12 pb-28">
          <div className="max-w-4xl mx-auto space-y-8">
            <div className="text-center space-y-3">
              <h1
                className={`text-2xl sm:text-3xl font-bold tracking-tight ${
                  isLight
                    ? 'text-[#231E18]'
                    : 'bg-gradient-to-r from-white via-cyan-100 to-violet-200 bg-clip-text text-transparent'
                }`}
              >
                Forge Presentation Studio
              </h1>
              <p className={`text-sm sm:text-base max-w-2xl mx-auto leading-relaxed ${isLight ? 'text-[#5C5346]' : 'text-slate-400'}`}>
                ChatGPT &amp; Gemini-grade detailed decks · Up to <strong>20 Slides (Free)</strong>,{' '}
                <strong className="text-amber-500">30 Slides (Gold)</strong> &amp;{' '}
                <strong className="text-cyan-400">50 Slides (Platinum)</strong>.
              </p>
            </div>

            {/* Spacious PPT Composer */}
            <div
              className={`rounded-2xl sm:rounded-[24px] border p-5 sm:p-6 backdrop-blur-xl space-y-5 ${
                isLight
                  ? 'bg-[#FFFDF8]/95 border-[#E5DEC9] shadow-lg shadow-[#D6CBB4]/30'
                  : 'futuristic-composer-dark border-transparent'
              }`}
            >
              <textarea
                value={pptTopic}
                onChange={(e) => {
                  setPptTopic(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleGenerateWorkPpt();
                  }
                }}
                rows={2}
                placeholder="Presentation topic & goals (e.g. Future of AI in Healthcare — market metrics, case studies & 5-year roadmap)..."
                className={`w-full bg-transparent text-sm sm:text-[15px] px-1.5 py-1.5 min-h-[48px] max-h-[120px] resize-none focus:outline-hidden leading-relaxed ${
                  isLight ? 'text-[#231E18] placeholder-[#8E8476]' : 'text-slate-100 placeholder-slate-500'
                }`}
              />

              {/* Tone & Theme Rows — Cleanly Separated */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    ['Executive & Deep', 'Startup Pitch', 'Academic & Research', 'Creative Keynote'] as const
                  ).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setPptTone(t)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all ${
                        pptTone === t
                          ? isLight
                            ? 'bg-[#231E18] text-[#FAF6EE]'
                            : 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/40'
                          : isLight
                          ? 'bg-[#F2ECE0] text-[#5B5246] hover:bg-[#E8DFCE]'
                          : 'bg-white/5 text-slate-400 hover:text-white'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'obsidian', label: 'Obsidian' },
                      { id: 'minimal', label: 'Milk White' },
                      { id: 'cyber', label: 'Indigo' },
                      { id: 'emerald', label: 'Emerald' },
                    ] as const
                  ).map((th) => (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => setPptTheme(th.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                        pptTheme === th.id
                          ? isLight
                            ? 'border-[#B88933] bg-[#F6EFE0] text-[#7A5312]'
                            : 'border-amber-400/60 bg-amber-400/15 text-amber-200'
                          : isLight
                          ? 'border-[#E5DEC9] text-[#6B6153]'
                          : 'border-white/10 text-slate-400'
                      }`}
                    >
                      {th.label}
                    </button>
                  ))}
                </div>
              </div>

              {pptError && (
                <div className="px-4 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400">
                  {pptError}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10">
                {/* Slide Count Buttons: 8, 12, 20, 30, 50 */}
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { count: 8, tier: 'Brief' },
                      { count: 12, tier: 'Standard' },
                      { count: 20, tier: 'Pro' },
                      { count: 30, tier: 'Deep' },
                      { count: 50, tier: 'Keynote' },
                    ] as const
                  ).map((opt) => {
                    const locked = opt.count > maxAllowedSlides;
                    const active = pptSlidesCount === opt.count;
                    return (
                      <button
                        key={opt.count}
                        type="button"
                        onClick={() => {
                          if (locked) {
                            onOpenSubscription?.();
                            return;
                          }
                          setPptError(null);
                          setPptSlidesCount(opt.count);
                          if (settings.soundEffects) playUiSound('click');
                        }}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all flex items-center gap-1.5 ${
                          active
                            ? isLight
                              ? 'bg-[#231E18] text-[#FAF6EE]'
                              : opt.count === 50
                              ? 'bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/60'
                              : 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/50'
                            : isLight
                            ? 'bg-[#F2ECE0] text-[#3B3328] hover:bg-[#E7DEC9]'
                            : 'bg-white/5 text-slate-300 hover:text-white'
                        }`}
                      >
                        {opt.count >= 30 && (
                          <Crown className={`w-3 h-3 ${opt.count === 50 ? 'text-cyan-400' : 'text-amber-400'}`} />
                        )}
                        <span>{opt.count} Slides</span>
                        {opt.count >= 20 && (
                          <span
                            className={`text-[9px] font-bold uppercase px-1.5 py-0.2 rounded-full ${
                              opt.count === 50
                                ? 'bg-cyan-500/20 text-cyan-300'
                                : opt.count === 30
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-emerald-500/20 text-emerald-300'
                            }`}
                          >
                            {opt.tier}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    disabled={isGeneratingPpt || !pptTopic.trim()}
                    onClick={() => handleGenerateWorkPpt()}
                    className="flex items-center gap-2 px-5 py-2 rounded-full text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 disabled:opacity-40 cursor-pointer active:scale-95 transition-all"
                  >
                    {isGeneratingPpt ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Building {pptSlidesCount} Slides...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Generate {pptSlidesCount}-Slide PPT</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Quick PPT Starters (when no deck yet) */}
            {!workDeck && (
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {[
                  'Startup Investor Pitch Deck',
                  'Artificial Intelligence in 2026',
                  'Cybersecurity Best Practices',
                  'Climate Tech & Clean Energy',
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    disabled={isGeneratingPpt}
                    onClick={() => {
                      setPptTopic(sample);
                      handleGenerateWorkPpt(sample);
                    }}
                    className={`px-4 py-2 rounded-full border text-xs font-medium cursor-pointer transition-all ${
                      isLight
                        ? 'bg-white border-slate-200 text-slate-700 hover:border-cyan-400'
                        : 'bg-[#080d1d]/80 border-white/10 text-slate-300 hover:border-cyan-400/40 hover:text-white'
                    }`}
                  >
                    {sample}
                  </button>
                ))}
              </div>
            )}

            {/* Interactive Editable Slide Deck Preview */}
            {workDeck && (
              <div ref={pptResultRef} className="space-y-4 pb-8 scroll-mt-6">
                <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                  <div>
                    <h2 className={`text-lg font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                      {workDeck.title}
                    </h2>
                    <p className="text-xs text-slate-400">
                      {workDeck.slides.length} slides · Tap any slide to edit text directly
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadDeckAsPptx(workDeck)}
                    className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 cursor-pointer active:scale-95 transition-all"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download .PPTX</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {workDeck.slides.map((slide, idx) => {
                    const isEditing = editingSlideIdx === idx;
                    return (
                      <div
                        key={slide.id || idx}
                        onClick={() => !isEditing && setEditingSlideIdx(idx)}
                        className={`p-5 rounded-2xl border transition-all cursor-pointer ${
                          isLight
                            ? 'bg-white border-slate-200 hover:border-cyan-400 shadow-xs'
                            : 'bg-[#080d1d]/90 border-cyan-500/15 hover:border-cyan-400/45'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 font-semibold">
                            Slide {idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingSlideIdx(isEditing ? null : idx);
                            }}
                            className="text-xs text-slate-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>{isEditing ? 'Done' : 'Edit'}</span>
                          </button>
                        </div>

                        {isEditing ? (
                          <div className="space-y-2.5" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="text"
                              value={slide.title}
                              onChange={(e) => {
                                const nextSlides = [...workDeck.slides];
                                nextSlides[idx] = { ...slide, title: e.target.value };
                                setWorkDeck({ ...workDeck, slides: nextSlides });
                              }}
                              className={`w-full px-3 py-1.5 rounded-lg border text-sm font-bold focus:outline-hidden ${
                                isLight
                                  ? 'bg-slate-50 border-slate-300 text-slate-900'
                                  : 'bg-[#0d142b] border-cyan-500/35 text-white'
                              }`}
                            />
                            <textarea
                              rows={4}
                              value={(slide.bullets || []).join('\n')}
                              onChange={(e) => {
                                const nextSlides = [...workDeck.slides];
                                nextSlides[idx] = {
                                  ...slide,
                                  bullets: e.target.value.split('\n'),
                                };
                                setWorkDeck({ ...workDeck, slides: nextSlides });
                              }}
                              placeholder="One bullet point per line..."
                              className={`w-full px-3 py-2 rounded-lg border text-xs leading-relaxed focus:outline-hidden ${
                                isLight
                                  ? 'bg-slate-50 border-slate-300 text-slate-800'
                                  : 'bg-[#0d142b] border-cyan-500/35 text-slate-200'
                              }`}
                            />
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            <h3 className={`text-sm sm:text-base font-bold leading-snug ${isLight ? 'text-[#1F1A14]' : 'text-white'}`}>
                              {slide.title}
                            </h3>
                            {slide.subtitle && (
                              <p className={`text-xs leading-relaxed ${isLight ? 'text-[#61584B]' : 'text-slate-400'}`}>
                                {slide.subtitle}
                              </p>
                            )}

                            {/* KPI Metrics Cards */}
                            {slide.metrics && slide.metrics.length > 0 && (
                              <div className="grid grid-cols-3 gap-2 pt-1">
                                {slide.metrics.map((m, mi) => (
                                  <div
                                    key={mi}
                                    className={`p-2 rounded-xl border text-center ${
                                      isLight
                                        ? 'bg-[#F6F1E6] border-[#E5DEC9]'
                                        : 'bg-cyan-500/10 border-cyan-500/20'
                                    }`}
                                  >
                                    <div className={`text-sm font-extrabold ${isLight ? 'text-[#9A6B1C]' : 'text-cyan-300'}`}>
                                      {m.value}
                                    </div>
                                    <div className={`text-[10px] font-semibold leading-tight mt-0.5 ${isLight ? 'text-[#2C251C]' : 'text-slate-200'}`}>
                                      {m.label}
                                    </div>
                                    {m.subtext && (
                                      <div className="text-[9px] text-slate-400 mt-0.5 leading-tight">{m.subtext}</div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Two-Column Split Comparison */}
                            {(slide.leftColumn || slide.rightColumn) && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                                {slide.leftColumn && (
                                  <div
                                    className={`p-2.5 rounded-xl border ${
                                      isLight ? 'bg-[#F8F4EA] border-[#E6DFCE]' : 'bg-white/5 border-white/10'
                                    }`}
                                  >
                                    <div className={`text-[11px] font-bold mb-1 ${isLight ? 'text-[#8F621A]' : 'text-cyan-300'}`}>
                                      {slide.leftColumn.title}
                                    </div>
                                    <ul className="space-y-1 text-[11px] list-disc pl-3.5">
                                      {slide.leftColumn.points.map((pt, pi) => (
                                        <li key={pi} className={isLight ? 'text-[#3B3328]' : 'text-slate-300'}>
                                          {pt}
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                                {slide.rightColumn && (
                                  <div
                                    className={`p-2.5 rounded-xl border ${
                                      isLight ? 'bg-[#F8F4EA] border-[#E6DFCE]' : 'bg-white/5 border-white/10'
                                    }`}
                                  >
                                    <div className={`text-[11px] font-bold mb-1 ${isLight ? 'text-[#8F621A]' : 'text-violet-300'}`}>
                                      {slide.rightColumn.title}
                                    </div>
                                    <ul className="space-y-1 text-[11px] list-disc pl-3.5">
                                      {slide.rightColumn.points.map((pt, pi) => (
                                        <li key={pi} className={isLight ? 'text-[#3B3328]' : 'text-slate-300'}>
                                          {pt}
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Quote Highlight */}
                            {slide.quoteText && (
                              <blockquote
                                className={`p-3 rounded-xl border-l-2 italic text-xs leading-relaxed ${
                                  isLight
                                    ? 'bg-[#F6F1E6] border-[#B88933] text-[#2F281E]'
                                    : 'bg-white/5 border-cyan-400 text-slate-200'
                                }`}
                              >
                                &ldquo;{slide.quoteText}&rdquo;
                                {slide.quoteAuthor && (
                                  <footer className="not-italic font-semibold text-[11px] opacity-75 mt-1">
                                    — {slide.quoteAuthor}
                                  </footer>
                                )}
                              </blockquote>
                            )}

                            {/* Rich Detailed Bullets */}
                            {slide.bullets && slide.bullets.length > 0 && (
                              <ul className="space-y-1.5 text-xs list-disc pl-4">
                                {slide.bullets.map((b, bi) => {
                                  const colonIdx = b.indexOf(':');
                                  const hasLead = colonIdx > 0 && colonIdx < 48;
                                  return (
                                    <li key={bi} className={`leading-relaxed ${isLight ? 'text-[#332C22]' : 'text-slate-300'}`}>
                                      {hasLead ? (
                                        <>
                                          <strong className={isLight ? 'text-[#1A1510]' : 'text-white'}>
                                            {b.slice(0, colonIdx + 1)}
                                          </strong>
                                          {b.slice(colonIdx + 1)}
                                        </>
                                      ) : (
                                        b
                                      )}
                                    </li>
                                  );
                                })}
                              </ul>
                            )}

                            {/* Key Takeaway Callout */}
                            {slide.customSentences && slide.customSentences.length > 0 && (
                              <div
                                className={`p-2.5 rounded-xl border text-[11px] leading-relaxed ${
                                  isLight
                                    ? 'bg-[#F5EFE1] border-[#E2D6BA] text-[#5B4520]'
                                    : 'bg-cyan-500/10 border-cyan-500/20 text-cyan-200'
                                }`}
                              >
                                {slide.customSentences[0]}
                              </div>
                            )}

                            {/* Presenter Notes Snippet */}
                            {slide.presenterNotes && (
                              <div className="pt-1 border-t border-white/10 text-[10px] text-slate-400 leading-relaxed">
                                <span className="font-semibold uppercase tracking-wider opacity-80">Speaker Notes: </span>
                                {slide.presenterNotes}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // SECTION 2B: FORGE DOCUMENT WRITER (REPORTS, ESSAYS, PROPOSALS, DOCS)
  // =========================================================================
  if (section === 'docs') {
    return (
      <div
        className={`flex-1 w-full h-full min-h-0 min-w-0 flex flex-col overflow-hidden ${
          isLight ? 'bg-gemini-light text-[#231E18]' : 'bg-gemini-dark text-slate-100'
        }`}
      >
        {renderSectionBar()}
        <div className="flex-1 min-h-0 studio-scroll px-5 sm:px-10 pt-8 sm:pt-12 pb-28">
          <div className="max-w-4xl mx-auto space-y-8">
            <div className="text-center space-y-3">
              <h1
                className={`text-2xl sm:text-3xl font-bold tracking-tight ${
                  isLight
                    ? 'text-[#231E18]'
                    : 'bg-gradient-to-r from-white via-cyan-100 to-violet-200 bg-clip-text text-transparent'
                }`}
              >
                Forge Document Writer
              </h1>
              <p className={`text-sm sm:text-base max-w-2xl mx-auto leading-relaxed ${isLight ? 'text-[#5C5346]' : 'text-slate-400'}`}>
                Write full executive reports, essays, business proposals, technical specs &amp; study guides — edit live and export to Word (.doc) or Markdown.
              </p>
            </div>

            {/* Document Type Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
              {(
                [
                  { id: 'report', label: 'Executive Report' },
                  { id: 'essay', label: 'Essay / Article' },
                  { id: 'proposal', label: 'Business Proposal' },
                  { id: 'technical', label: 'Technical Spec' },
                  { id: 'letter', label: 'Formal Letter' },
                  { id: 'study-guide', label: 'Study Guide' },
                ] as Array<{ id: DocTypeKind; label: string }>
              ).map((dt) => {
                const active = docType === dt.id;
                return (
                  <button
                    key={dt.id}
                    type="button"
                    onClick={() => setDocType(dt.id)}
                    className={`px-4 py-3.5 rounded-2xl border text-xs sm:text-[13px] font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      active
                        ? isLight
                          ? 'bg-[#231E18] text-[#FAF6EE] border-[#231E18]'
                          : 'bg-cyan-500/20 text-white border-cyan-400/50'
                        : isLight
                        ? 'bg-[#FFFDF8] border-[#E5DEC9] text-[#3B3328] hover:border-[#B88933]'
                        : 'bg-[#080d1d]/85 border-white/10 text-slate-300 hover:border-cyan-400/40'
                    }`}
                  >
                    <FileText className="w-4 h-4 shrink-0" />
                    <span>{dt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Document Composer Box */}
            <div
              className={`rounded-2xl sm:rounded-[24px] border p-5 sm:p-6 space-y-5 backdrop-blur-xl ${
                isLight
                  ? 'bg-[#FFFDF8]/95 border-[#E5DEC9] shadow-lg shadow-[#D6CBB4]/30'
                  : 'futuristic-composer-dark border-transparent'
              }`}
            >
              <textarea
                value={docTopic}
                onChange={(e) => {
                  setDocTopic(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
                }}
                rows={2}
                placeholder="Document title or topic (e.g. 2026 Clean Energy Investment Report, SaaS Go-To-Market Proposal)..."
                className={`w-full bg-transparent text-sm sm:text-[15px] px-1.5 py-1.5 min-h-[48px] max-h-[120px] resize-none focus:outline-hidden leading-relaxed ${
                  isLight ? 'text-[#231E18] placeholder-[#8E8476]' : 'text-slate-100 placeholder-slate-500'
                }`}
              />

              <input
                type="text"
                value={docInstructions}
                onChange={(e) => setDocInstructions(e.target.value)}
                placeholder="Optional: audience, sections to include, key points, or formatting notes..."
                className={`w-full rounded-xl border px-4 py-2.5 text-xs sm:text-sm focus:outline-hidden ${
                  isLight
                    ? 'bg-[#FAF6EE] border-[#E5DEC9] text-[#231E18] placeholder-[#8E8476]'
                    : 'bg-[#091124] border-white/10 text-slate-200 placeholder-slate-500'
                }`}
              />

              {/* Tone & Length Pills */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  {(['Executive', 'Academic', 'Creative', 'Technical'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setDocTone(t)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                        docTone === t
                          ? isLight
                            ? 'bg-[#231E18] text-[#FAF6EE]'
                            : 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/40'
                          : isLight
                          ? 'bg-[#F2ECE0] text-[#5B5246]'
                          : 'bg-white/5 text-slate-400'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  {(['Concise', 'Detailed', 'Comprehensive'] as const).map((len) => (
                    <button
                      key={len}
                      type="button"
                      onClick={() => setDocLength(len)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                        docLength === len
                          ? isLight
                            ? 'bg-[#B88933] text-white'
                            : 'bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/45'
                          : isLight
                          ? 'bg-[#F2ECE0] text-[#5B5246]'
                          : 'bg-white/5 text-slate-400'
                      }`}
                    >
                      {len}
                    </button>
                  ))}
                </div>
              </div>

              {docError && (
                <div className="px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400">
                  {docError}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  disabled={isWritingDoc}
                  onClick={() => {
                    const sample = 'Strategic Adoption of AI Agents in Modern Software Engineering Teams (2026)';
                    setDocTopic(sample);
                    handleGenerateDocument(sample, docType);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                    isLight
                      ? 'border-[#E5DEC9] bg-[#F5EFE3] text-[#4C4337] hover:bg-[#ECE4D4]'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  Try Example
                </button>

                <button
                  type="button"
                  disabled={isWritingDoc || !docTopic.trim()}
                  onClick={() => handleGenerateDocument()}
                  className="flex items-center gap-2 px-5 py-2 rounded-full text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 disabled:opacity-40 cursor-pointer active:scale-95 transition-all"
                >
                  {isWritingDoc ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Writing Document...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Write Document</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Generated Document Paper View */}
            {generatedDoc && (
              <div
                ref={docResultRef}
                className={`rounded-3xl border overflow-hidden shadow-xl scroll-mt-6 ${
                  isLight ? 'bg-[#FFFDF8] border-[#E5DEC9]' : 'bg-[#080d1d]/95 border-cyan-500/20'
                }`}
              >
                <div
                  className={`px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-2 ${
                    isLight ? 'bg-[#F6F1E6] border-[#E5DEC9]' : 'bg-[#0c1328] border-white/10'
                  }`}
                >
                  <div className="min-w-0">
                    <div className={`text-sm font-bold truncate ${isLight ? 'text-[#231E18]' : 'text-white'}`}>
                      {generatedDoc.title}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {generatedDoc.typeLabel} · {generatedDoc.wordCount.toLocaleString()} words
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsEditingDoc((prev) => !prev)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                        isEditingDoc
                          ? 'bg-amber-400 text-slate-950'
                          : isLight
                          ? 'bg-[#FFFDF8] border border-[#E5DEC9] text-[#3B3328]'
                          : 'bg-white/10 text-slate-200 hover:bg-white/15'
                      }`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{isEditingDoc ? 'Preview' : 'Edit'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(generatedDoc.markdown);
                          setDocCopied(true);
                          setTimeout(() => setDocCopied(false), 1800);
                        } catch {
                          // ignore
                        }
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                        isLight
                          ? 'bg-[#FFFDF8] border border-[#E5DEC9] text-[#3B3328]'
                          : 'bg-white/10 text-slate-200 hover:bg-white/15'
                      }`}
                    >
                      {docCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{docCopied ? 'Copied' : 'Copy'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadDocument('doc')}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>.DOC</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadDocument('md')}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>.MD</span>
                    </button>
                  </div>
                </div>

                <div className="p-5 sm:p-7">
                  {isEditingDoc ? (
                    <textarea
                      rows={18}
                      value={generatedDoc.markdown}
                      onChange={(e) => {
                        const next = e.target.value;
                        setGeneratedDoc({
                          ...generatedDoc,
                          markdown: next,
                          wordCount: next.split(/\s+/).filter(Boolean).length,
                        });
                      }}
                      className={`w-full rounded-xl border p-4 font-mono text-xs sm:text-sm leading-relaxed focus:outline-hidden ${
                        isLight
                          ? 'bg-[#FAF6EE] border-[#E5DEC9] text-[#231E18]'
                          : 'bg-[#050814] border-cyan-500/30 text-slate-100'
                      }`}
                    />
                  ) : (
                    <MarkdownRenderer content={generatedDoc.markdown} isLight={isLight} />
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // SECTION 3: EASY TOOLS (1-TAP EMAIL WRITER, CHECKLIST MAKER, CODE FIXER)
  // =========================================================================
  if (section === 'easy') {
    return (
      <div
        className={`flex-1 w-full h-full min-h-0 min-w-0 flex flex-col overflow-hidden ${
          isLight ? 'bg-gemini-light text-slate-900' : 'bg-gemini-dark text-slate-100'
        }`}
      >
        {renderSectionBar()}
        <div className="flex-1 min-h-0 studio-scroll px-5 sm:px-10 pt-8 sm:pt-12 pb-28">
          <div className="max-w-3xl mx-auto space-y-8">
            <div className="text-center space-y-3">
              <h1
                className={`text-2xl sm:text-3xl font-bold tracking-tight ${
                  isLight
                    ? 'text-slate-900'
                    : 'bg-gradient-to-r from-white via-cyan-100 to-violet-200 bg-clip-text text-transparent'
                }`}
              >
                Easy 1-Tap Helpers
              </h1>
              <p className={`text-sm sm:text-base ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                Fast, effortless tools for emails, checklists, and fixing code in seconds.
              </p>
            </div>

            {/* 4 Simple Helper Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4">
              {(
                [
                  { id: 'email', label: 'Email Writer', icon: Mail },
                  { id: 'checklist', label: 'Checklist', icon: CheckSquare },
                  { id: 'fix-code', label: 'Fix Code', icon: Wrench },
                  { id: 'summarize', label: 'Summarize', icon: Sparkles },
                ] as Array<{ id: EasyToolKind; label: string; icon: any }>
              ).map((tool) => {
                const Icon = tool.icon;
                const active = easyKind === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => {
                      setEasyKind(tool.id);
                      setEasyOutput('');
                      setEasyError(null);
                      setEasyChecklist([]);
                    }}
                    className={`p-4 sm:p-5 rounded-2xl border flex flex-col items-center gap-2.5 text-center transition-all cursor-pointer active:scale-95 ${
                      active
                        ? isLight
                          ? 'bg-[#231E18] text-[#FAF6EE] border-[#231E18]'
                          : 'bg-cyan-500/20 text-white border-cyan-400/50 shadow-[0_0_16px_rgba(34,211,238,0.18)]'
                        : isLight
                        ? 'bg-[#FFFDF8] border-[#E5DEC9] text-[#352E24] hover:border-[#B88933]'
                        : 'bg-[#080d1d]/85 border-white/10 text-slate-300 hover:border-cyan-400/40'
                    }`}
                  >
                    <Icon className={`w-5 h-5 ${active ? (isLight ? 'text-[#E5BE67]' : 'text-cyan-300') : 'text-slate-400'}`} />
                    <span className="text-xs sm:text-[13px] font-semibold">{tool.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Spacious Input Box */}
            <div
              className={`rounded-2xl sm:rounded-[24px] border p-5 sm:p-6 space-y-4 backdrop-blur-xl ${
                isLight
                  ? 'bg-[#FFFDF8]/95 border-[#E5DEC9] shadow-lg shadow-[#D6CBB4]/30'
                  : 'futuristic-composer-dark border-transparent'
              }`}
            >
              {easyKind === 'email' && (
                <div className="flex flex-wrap items-center gap-2">
                  {(['Professional', 'Friendly', 'Short'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setEasyTone(t)}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer transition-all ${
                        easyTone === t
                          ? isLight
                            ? 'bg-[#231E18] text-[#FAF6EE]'
                            : 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/40'
                          : isLight
                          ? 'bg-[#F2ECE0] text-[#5B5246]'
                          : 'bg-white/5 text-slate-400'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}

              <textarea
                value={easyInput}
                onChange={(e) => {
                  setEasyInput(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                    e.preventDefault();
                    handleRunEasyTool();
                  }
                }}
                rows={2}
                placeholder={
                  easyKind === 'email'
                    ? 'What do you want to say? (e.g. Reschedule Friday meeting to Monday at 11 AM)'
                    : easyKind === 'checklist'
                    ? 'Enter your goal or notes... (e.g. Launch my mobile app)'
                    : easyKind === 'fix-code'
                    ? 'Paste code (Python, JS, Java, C++, etc.) to explain and fix...'
                    : 'Paste long notes or paragraphs to summarize cleanly...'
                }
                className={`w-full bg-transparent text-sm px-1 py-1 min-h-[52px] max-h-[140px] resize-none focus:outline-hidden leading-snug ${
                  easyKind === 'fix-code' ? 'font-mono text-xs sm:text-sm' : ''
                } ${isLight ? 'text-[#231E18] placeholder-[#8E8476]' : 'text-slate-100 placeholder-slate-500'}`}
              />

              {easyError && (
                <div className="px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400">
                  {easyError}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  disabled={isRunningEasy}
                  onClick={() => {
                    const demoText =
                      easyKind === 'email'
                        ? 'Politely ask the client to share project feedback by Thursday so we stay on track for launch.'
                        : easyKind === 'checklist'
                        ? 'Prepare and launch a student startup pitch deck in 7 days'
                        : easyKind === 'fix-code'
                        ? 'function avg(nums) {\n  let total = 0;\n  for (let i = 0; i <= nums.length; i++) {\n    total += nums[i];\n  }\n  return total / nums.length;\n}'
                        : 'Artificial intelligence is reshaping education by personalizing study plans, automating routine grading, helping teachers spot struggling students earlier, and giving every learner instant 24/7 tutoring support.';
                    setEasyInput(demoText);
                    handleRunEasyTool(demoText, easyKind);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                    isLight
                      ? 'border-[#E5DEC9] bg-[#F5EFE3] text-[#4C4337] hover:bg-[#ECE4D4]'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  Try Example
                </button>

                <button
                  type="button"
                  disabled={isRunningEasy || !easyInput.trim()}
                  onClick={() => handleRunEasyTool()}
                  className="flex items-center gap-2 px-5 py-2 rounded-full text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 disabled:opacity-40 cursor-pointer active:scale-95 transition-all"
                >
                  {isRunningEasy ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Working...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>
                        {easyKind === 'email'
                          ? 'Write Email'
                          : easyKind === 'checklist'
                          ? 'Build Checklist'
                          : easyKind === 'fix-code'
                          ? 'Explain & Fix'
                          : 'Summarize'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Easy Tools Output Anchor */}
            <div ref={easyResultRef} className="space-y-4 scroll-mt-6">
              {/* Interactive Checklist Result */}
              {easyChecklist.length > 0 && (
                <div
                className={`p-5 rounded-3xl border space-y-3 ${
                  isLight ? 'bg-white border-slate-200' : 'bg-[#080d1d]/90 border-cyan-500/20'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                    Your Interactive Checklist ({easyChecklist.filter((c) => c.done).length}/
                    {easyChecklist.length})
                  </span>
                </div>
                <div className="space-y-2">
                  {easyChecklist.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setEasyChecklist((prev) =>
                          prev.map((c) => (c.id === item.id ? { ...c, done: !c.done } : c))
                        )
                      }
                      className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        isLight
                          ? 'bg-slate-50 border-slate-200 hover:border-cyan-400'
                          : 'bg-[#0c1328] border-white/10 hover:border-cyan-400/40'
                      }`}
                    >
                      {item.done ? (
                        <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span
                        className={`text-sm ${
                          item.done
                            ? 'line-through text-slate-500'
                            : isLight
                            ? 'text-slate-900'
                            : 'text-slate-100'
                        }`}
                      >
                        {item.text}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Text / Code Output */}
            {easyOutput && (
              <div
                className={`p-5 rounded-3xl border space-y-3 ${
                  isLight ? 'bg-white border-slate-200' : 'bg-[#080d1d]/90 border-cyan-500/20'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                    Result
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(easyOutput);
                        setEasyCopied(true);
                        setTimeout(() => setEasyCopied(false), 1800);
                      } catch {
                        // ignore
                      }
                    }}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer"
                  >
                    {easyCopied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{easyCopied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre
                  className={`whitespace-pre-wrap text-sm leading-relaxed font-sans ${
                    isLight ? 'text-slate-800' : 'text-slate-200'
                  }`}
                >
                  {easyOutput}
                </pre>
              </div>
            )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // SECTION 1A: CODE STUDIO WELCOME (ALL PROGRAMMING LANGUAGES, AIRY LAYOUT)
  // =========================================================================
  if (!project) {
    return (
      <div
        className={`flex-1 w-full h-full min-h-0 min-w-0 flex flex-col overflow-hidden ${
          isLight ? 'bg-gemini-light text-slate-900' : 'bg-gemini-dark text-slate-100'
        }`}
      >
        {renderSectionBar()}
        <div className="flex-1 min-h-0 studio-scroll">
          <div className="w-full max-w-4xl mx-auto px-5 sm:px-10 pt-8 sm:pt-12 pb-28 flex flex-col items-center">
            <div className="mb-5">
              <NexaLogo size="lg" showText={false} theme={themeMode} />
            </div>

            <h1
              className={`text-2xl sm:text-4xl font-bold tracking-tight text-center ${
                isLight
                  ? 'text-slate-900'
                  : 'bg-gradient-to-r from-white via-cyan-100 to-violet-200 bg-clip-text text-transparent'
              }`}
            >
              Build code in any language
            </h1>
            <p
              className={`text-sm sm:text-base text-center mt-3 mb-8 max-w-xl leading-relaxed ${
                isLight ? 'text-slate-600' : 'text-slate-400'
              }`}
            >
              Python, JavaScript, TypeScript, Java, C++, Rust, Go, Swift, SQL, and every programming language.
            </p>

            {/* Spacious ChatGPT-Style Code Prompt Box */}
            <div
              className={`w-full max-w-3xl rounded-2xl sm:rounded-[24px] border p-4 sm:p-5 transition-all backdrop-blur-xl ${
                isLight
                  ? 'bg-[#FFFDF8]/95 border-[#E5DEC9] shadow-lg shadow-[#D6CBB4]/30 focus-within:border-[#B88933]'
                  : 'futuristic-composer-dark border-transparent'
              }`}
            >
              <textarea
                value={promptInput}
                onChange={(e) => {
                  setPromptInput(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleGenerateCode();
                  }
                }}
                rows={2}
                placeholder="Describe any script, algorithm, API, or program in any language..."
                className={`w-full bg-transparent text-sm sm:text-[15px] px-1.5 py-1.5 min-h-[46px] max-h-[120px] resize-none focus:outline-hidden leading-relaxed ${
                  isLight ? 'text-slate-900 placeholder-slate-400' : 'text-slate-100 placeholder-slate-500'
                }`}
              />

              {errorMsg && (
                <div className="mt-3 px-4 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                  {errorMsg}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 mt-3 border-t border-white/10">
                {/* Language Quick Pills + All Languages Dropdown */}
                <div className="flex flex-wrap items-center gap-2">
                  {QUICK_LANGUAGES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFramework(item.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        framework === item.id
                          ? isLight
                            ? 'bg-slate-900 text-white'
                            : 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/45'
                          : isLight
                          ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          : 'bg-white/5 text-slate-400 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}

                  <select
                    aria-label="Choose any programming language"
                    value={framework}
                    onChange={(e) => setFramework(e.target.value)}
                    className={`px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-semibold border cursor-pointer focus:outline-hidden ${
                      isLight
                        ? 'bg-white border-slate-200 text-slate-700'
                        : 'bg-[#0b1124] border-cyan-500/25 text-cyan-200'
                    }`}
                  >
                    {ALL_LANGUAGES.map((lang) => (
                      <option key={lang.id} value={lang.id} className="bg-[#080d1d] text-slate-100">
                        {lang.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Build Button */}
                <button
                  type="button"
                  disabled={isBuilding || !promptInput.trim()}
                  onClick={() => handleGenerateCode()}
                  className="flex items-center gap-1.5 px-4 py-1.5 sm:py-2 rounded-full text-xs font-semibold text-white bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 disabled:opacity-40 shadow-[0_0_16px_rgba(34,211,238,0.25)] transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                >
                  {isBuilding ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Building...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Generate</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Clean Starter Templates */}
            <div className="w-full mt-8 pb-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {CODE_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.title}
                    type="button"
                    disabled={isBuilding}
                    onClick={() => handleGenerateCode(tpl.prompt, tpl.framework)}
                    className={`p-4 sm:p-5 rounded-2xl border text-left transition-all cursor-pointer active:scale-[0.99] group ${
                      isLight
                        ? 'bg-white border-slate-200 hover:border-cyan-400 shadow-xs'
                        : 'bg-[#080d1d]/85 border-cyan-500/15 hover:border-cyan-400/45 hover:bg-[#0c1328]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span
                        className={`text-sm font-bold ${
                          isLight ? 'text-slate-900' : 'text-white group-hover:text-cyan-200'
                        }`}
                      >
                        {tpl.title}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                          isLight
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20'
                        }`}
                      >
                        {tpl.badge}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">{tpl.subtitle}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // SECTION 1B: AI STUDIO SPLIT CODE WORKBENCH
  // =========================================================================
  return (
    <div
      className={`flex-1 w-full h-full min-h-0 min-w-0 flex flex-col overflow-hidden ${
        isLight ? 'bg-slate-50 text-slate-900' : 'bg-[#03050c] text-slate-100'
      }`}
    >
      {renderSectionBar()}

      {/* Mobile / Tablet Pane Switcher (< lg): Full-screen spacious panes */}
      <div
        className={`lg:hidden shrink-0 flex items-center justify-center px-4 py-3 border-b ${
          isLight ? 'bg-white border-slate-200' : 'bg-[#060a18] border-cyan-500/15'
        }`}
      >
        <div
          className={`flex items-center gap-1.5 p-1.5 rounded-full border ${
            isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#0a1024] border-white/10'
          }`}
        >
          {(
            [
              { id: 'chat', label: 'Build', icon: Wand2 },
              { id: 'code', label: 'Code', icon: Code2 },
            ] as Array<{ id: 'chat' | 'code'; label: string; icon: any }>
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mobilePane === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMobilePane(tab.id)}
                className={`flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? isLight
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'bg-cyan-500/20 text-white ring-1 ring-cyan-400/40'
                    : 'text-slate-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Responsive Split Container */}
      <div className="flex-1 flex min-h-0 min-w-0 overflow-hidden">
        {/* LEFT PANE: Conversational AI Studio Builder */}
        <section
          className={`${
            mobilePane === 'chat' ? 'flex' : 'hidden'
          } lg:flex flex-col w-full lg:w-[390px] xl:w-[430px] shrink-0 h-full min-h-0 border-r ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#050814] border-cyan-500/15'
          }`}
        >
          <div
            className={`hidden lg:flex items-center justify-between gap-3 px-5 h-14 shrink-0 border-b ${
              isLight ? 'border-slate-200' : 'border-white/8'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <FileCode2 className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="text-sm font-bold truncate">{project.title}</span>
            </div>
            <span className="text-[11px] font-mono text-cyan-400 uppercase shrink-0">
              {project.language}
            </span>
          </div>

          <div className="flex-1 min-h-0 studio-scroll px-5 py-5 space-y-5">
            {project.history.map((item) => (
              <div
                key={item.id}
                className={`flex ${item.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    item.role === 'user'
                      ? isLight
                        ? 'bg-slate-900 text-white'
                        : 'bg-gradient-to-r from-cyan-600/85 to-violet-600/85 text-white'
                      : isLight
                      ? 'bg-slate-100 text-slate-800 border border-slate-200'
                      : 'bg-[#0b1124] text-slate-200 border border-white/10'
                  }`}
                >
                  {item.role === 'assistant' && (
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-cyan-400 mb-1">
                      <Sparkles className="w-3 h-3" />
                      <span>{project.filename}</span>
                    </div>
                  )}
                  <p>{item.text}</p>
                </div>
              </div>
            ))}

            {isBuilding && (
              <div className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/25 text-xs text-cyan-200">
                <Loader2 className="w-4 h-4 animate-spin text-cyan-400 shrink-0" />
                <span>Generating clean code...</span>
              </div>
            )}

            {errorMsg && (
              <div className="px-4 py-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {errorMsg}
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Refinement Input */}
          <div
            className={`shrink-0 p-3.5 pb-[max(0.85rem,env(safe-area-inset-bottom))] border-t space-y-2.5 ${
              isLight ? 'border-slate-200 bg-slate-50/70' : 'border-white/8 bg-[#040712]'
            }`}
          >
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {['Add comments', 'Optimize speed', 'Add error handling'].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={isBuilding}
                  onClick={() => handleGenerateCode(chip)}
                  className={`px-2.5 py-1 rounded-full border text-[11px] font-medium shrink-0 cursor-pointer transition-colors ${
                    isLight
                      ? 'bg-white border-slate-200 text-slate-600 hover:border-cyan-400'
                      : 'bg-white/5 border-white/10 text-slate-300 hover:border-cyan-400/40 hover:text-white'
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>

            <div
              className={`flex items-end gap-2 rounded-2xl border p-1.5 sm:p-2 transition-all ${
                isLight
                  ? 'bg-white border-slate-200 focus-within:border-cyan-500'
                  : 'bg-[#0a1024] border-cyan-500/20 focus-within:border-cyan-400/50'
              }`}
            >
              <textarea
                value={promptInput}
                onChange={(e) => {
                  setPromptInput(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 96)}px`;
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleGenerateCode();
                  }
                }}
                rows={1}
                placeholder="Modify, convert language, or add features..."
                className={`flex-1 bg-transparent text-xs sm:text-sm px-2 py-1 min-h-[34px] max-h-[96px] resize-none focus:outline-hidden leading-snug ${
                  isLight ? 'text-slate-900 placeholder-slate-400' : 'text-slate-100 placeholder-slate-500'
                }`}
              />
              <button
                type="button"
                disabled={isBuilding || !promptInput.trim()}
                onClick={() => handleGenerateCode()}
                className="w-8 h-8 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 disabled:opacity-40 text-white flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-all"
                title="Apply changes"
              >
                {isBuilding ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT PANE: Editable Multi-Language Code Workbench */}
        <section
          className={`${
            mobilePane === 'chat' ? 'hidden' : 'flex'
          } lg:flex flex-1 flex-col h-full min-w-0 min-h-0 overflow-hidden`}
        >
          <div
            className={`shrink-0 h-14 px-4 sm:px-6 border-b flex items-center justify-between gap-3 ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#060a18] border-white/8'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  isLight ? 'bg-slate-100 text-slate-900' : 'bg-violet-500/20 text-violet-200'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Code</span>
              </span>

              <span
                className={`text-xs font-mono px-3 py-1.5 rounded-lg truncate ${
                  isLight ? 'bg-slate-100 text-slate-700' : 'bg-white/5 text-slate-300'
                }`}
              >
                {project.filename}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyCode}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  isLight
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    : 'bg-white/5 hover:bg-white/10 text-slate-200'
                }`}
                title="Copy code"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadCode}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  isLight
                    ? 'bg-slate-900 hover:bg-slate-800 text-white'
                    : 'bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 border border-cyan-400/30'
                }`}
                title="Download file"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export</span>
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-hidden relative flex items-center justify-center p-3.5 sm:p-5">
            <div
              className={`w-full h-full rounded-2xl border overflow-hidden flex flex-col ${
                isLight ? 'bg-white border-slate-200' : 'bg-[#070b18] border-white/10'
              }`}
            >
              <div
                className={`px-5 py-2.5 border-b flex items-center justify-between text-[11px] font-mono ${
                  isLight ? 'bg-slate-50 border-slate-200 text-slate-500' : 'bg-[#0a1024] border-white/8 text-slate-400'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                  Editable Source · {project.language.toUpperCase()}
                </span>
                <span>{project.code.split('\n').length} lines</span>
              </div>
              <textarea
                ref={codeTextareaRef}
                value={project.code}
                onChange={(e) =>
                  onChangeProject({
                    ...project,
                    code: e.target.value,
                  })
                }
                spellCheck={false}
                className={`flex-1 w-full min-h-0 overflow-y-auto p-5 font-mono text-xs sm:text-[13px] leading-relaxed resize-none focus:outline-hidden ${
                  isLight ? 'bg-white text-slate-800' : 'bg-[#070b18] text-cyan-50'
                }`}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
