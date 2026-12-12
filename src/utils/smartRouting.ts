import { DynamicRouteInfo } from '../types';
import { downloadDeckAsPptx, generateStructuredDeck } from './deckParser';

/**
 * Dynamic Tool & Mode Routing
 * Automatically detects whether the user wants to brainstorm, code, analyze data,
 * look up live facts, or write structured documents — without manual setup.
 */
export function detectDynamicRoute(prompt: string): DynamicRouteInfo {
  const lower = prompt.toLowerCase().trim();

  // 1. Live Fact Lookup & Current Info (only trigger web search when fresh/real-time external info is needed)
  if (
    /\b(latest|today|current|news|price|weather|stock|live score|score today|who won|release date|2026|update|trending|live|search|lookup|fact check|verify|compare specs)\b/i.test(
      lower
    )
  ) {
    return {
      id: 'fact-lookup',
      label: 'Fact Lookup & Web Search',
      systemHint:
        'Dynamic Mode: Comprehensive Fact Lookup. Provide a large, thorough, verified answer with detailed background, dates, comparisons, and clear sections.',
      enableWebSearch: true,
      enableDeepThinking: false,
    };
  }

  // 2. Reports, Essays, Proposals & Structured Writing (check before Code so reports about tech/languages stay reports)
  if (
    /\b(report|whitepaper|case study|executive summary|research paper|essay|article|proposal|study guide|briefing)\b/i.test(
      lower
    ) &&
    !/\b(code only|only code|just code|write code|python script|generate code)\b/i.test(lower)
  ) {
    return {
      id: 'writing',
      label: 'Report & Document Architect',
      systemHint:
        'Dynamic Mode: Prompt-Grounded Report Writer. Write a comprehensive, structured Markdown report directly covering every aspect, comparison, metric, and instruction in the user prompt.',
      enableWebSearch: false,
      enableDeepThinking: true,
    };
  }

  // 3. Code, Python, Scripts & Debugging
  if (
    /\b(python|script|code|function|class|algorithm|debug|bug|error|traceback|sql|java|c\+\+|rust|golang|bash|regex|api|json|refactor|automate|pandas|numpy|fastapi|flask)\b/i.test(
      lower
    )
  ) {
    return {
      id: 'code',
      label: 'Code Only',
      systemHint:
        'Dynamic Mode: Code Only. Output ONLY complete, clean, runnable source code inside a single fenced code block—with zero prompt text or conversational explanations unless explicitly asked to explain.',
      enableWebSearch: false,
      enableDeepThinking: true,
    };
  }

  // 3. Data Analysis, Metrics, Tables & Spreadsheets
  if (
    /\b(analyze|analysis|dataset|csv|excel|spreadsheet|table|chart|graph|kpi|metrics|forecast|roi|revenue|statistics|average|percentage|breakdown|compare data|trend)\b/i.test(
      lower
    )
  ) {
    return {
      id: 'data-analysis',
      label: 'Data Analysis & Insights',
      systemHint:
        'Dynamic Mode: Deep Data Analyst. Provide a large, thorough quantitative breakdown with a structured Markdown table, calculations, insights, and recommendations.',
      enableWebSearch: false,
      enableDeepThinking: true,
    };
  }

  // 4. Brainstorming & Ideation
  if (
    /\b(brainstorm|ideas|concept|startup|campaign|names|tagline|creative|innovate|strategy|pitch|suggest|options|what if|invent)\b/i.test(
      lower
    )
  ) {
    return {
      id: 'brainstorm',
      label: 'Brainstorm & Strategy',
      systemHint:
        'Dynamic Mode: Deep Creative Strategist. Generate a rich, detailed set of distinct ideas with clear rationale, pros/cons, and execution steps.',
      enableWebSearch: false,
      enableDeepThinking: false,
    };
  }

  // 5. Writing, Editing & Documents
  if (
    /\b(write|draft|email|essay|letter|proposal|report|blog|article|speech|rewrite|polish|summarize|outline|plan|roadmap)\b/i.test(
      lower
    )
  ) {
    return {
      id: 'writing',
      label: 'Co-Writing & Drafting',
      systemHint:
        'Dynamic Mode: Comprehensive Co-Writer. Deliver a large, thorough, polished piece with well-developed sections ready to use immediately.',
      enableWebSearch: false,
      enableDeepThinking: false,
    };
  }

  return {
    id: 'general',
    label: 'Smart Assistant',
    systemHint:
      'Dynamic Mode: Comprehensive Expert. Provide a large, detailed, well-structured answer covering full context, examples, and key takeaways.',
    enableWebSearch: false,
    enableDeepThinking: false,
  };
}

/**
 * Proactive Follow-ups
 * Suggests 3 logical, context-aware next steps after every assistant response.
 */
export function buildProactiveFollowUps(
  userPrompt: string,
  assistantReply: string,
  routeId: string
): string[] {
  const topic = userPrompt
    .replace(/[?!.]+$/g, '')
    .trim()
    .slice(0, 48);

  if (routeId === 'code') {
    return [
      'Add unit tests and error handling to this code',
      'Explain how this works step by step',
      'Optimize performance and memory usage',
    ];
  }

  if (routeId === 'data-analysis') {
    return [
      'Convert this breakdown into a clean CSV table',
      'Highlight the top 3 risks and opportunities',
      'Turn these findings into an executive summary',
    ];
  }

  if (routeId === 'brainstorm') {
    return [
      'Expand the strongest idea into an action roadmap',
      'Create a 6-slide pitch outline for the top pick',
      'Compare pros, cons, and effort for each option',
    ];
  }

  if (routeId === 'fact-lookup') {
    return [
      `Summarize the key takeaways on ${topic || 'this topic'}`,
      'Compare this against the top alternatives',
      'Give me a quick 5-point briefing I can share',
    ];
  }

  if (assistantReply.includes('```')) {
    return [
      'Open and refine this code with edge-case tests',
      'Show a real-world example using this script',
      'Explain each part simply',
    ];
  }

  return [
    'Turn this into an actionable step-by-step checklist',
    'Give me a shorter executive version',
    'Go deeper with real-world examples',
  ];
}

// --- RICH OUTPUT EXPORTERS ---

export interface ChartDatum {
  label: string;
  value: number;
}

/**
 * Extracts structured tabular rows from Markdown text or generates a clean 2-column summary table.
 */
export function extractRowsForSpreadsheet(text: string, fallbackTitle = 'LE FLOU Export'): string[][] {
  const lines = text.split('\n').map((l) => l.trim());
  const mdTableLines = lines.filter((l) => l.startsWith('|') && l.endsWith('|'));

  if (mdTableLines.length >= 2) {
    const parsed = mdTableLines
      .filter((l) => !/^\|[\s:-]+\|$/.test(l))
      .map((l) =>
        l
          .slice(1, -1)
          .split('|')
          .map((cell) => cell.replace(/\*\*/g, '').trim())
      );
    if (parsed.length >= 2) return parsed;
  }

  // Fallback: turn bullet lines or key: value lines into structured spreadsheet rows
  const rows: string[][] = [['Section / Item', 'Details']];
  let currentHeading = fallbackTitle;

  for (const line of lines) {
    if (!line || line.startsWith('```')) continue;
    if (/^#{1,4}\s+/.test(line)) {
      currentHeading = line.replace(/^#{1,4}\s+/, '').replace(/\*\*/g, '').trim();
    } else if (/^[-*•\d.)]+\s+/.test(line)) {
      const clean = line.replace(/^[-*•\d.)]+\s+/, '').replace(/\*\*/g, '').trim();
      const colonIdx = clean.indexOf(':');
      if (colonIdx > 1 && colonIdx < 45) {
        rows.push([clean.slice(0, colonIdx).trim(), clean.slice(colonIdx + 1).trim()]);
      } else if (clean.length > 3) {
        rows.push([currentHeading, clean]);
      }
    }
  }

  if (rows.length === 1) {
    const paragraphs = text
      .split(/\n\n+/)
      .map((p) => p.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .slice(0, 12);
    paragraphs.forEach((p, idx) => rows.push([`Row ${idx + 1}`, p]));
  }

  return rows;
}

export function downloadAsCsvSpreadsheet(text: string, filenameBase = 'le_flou_sheet'): void {
  const rows = extractRowsForSpreadsheet(text, filenameBase);
  const csv = rows
    .map((row) =>
      row
        .map((cell) => `"${String(cell || '').replace(/"/g, '""')}"`)
        .join(',')
    )
    .join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filenameBase.replace(/[^a-z0-9_-]/gi, '_').toLowerCase()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadAsCleanMarkdown(text: string, filenameBase = 'le_flou_document'): void {
  const blob = new Blob([text], { type: 'text/markdown;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filenameBase.replace(/[^a-z0-9_-]/gi, '_').toLowerCase()}.md`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function downloadTextAsPptxDeck(text: string, title = 'LE FLOU Deck'): Promise<void> {
  const deck = generateStructuredDeck(title, 6);
  const lines = text
    .split('\n')
    .map((l) => l.replace(/^[-*•#>\s]+/, '').replace(/\*\*/g, '').trim())
    .filter((l) => l.length > 6 && !l.startsWith('```'));

  if (lines.length >= 4 && deck.slides.length >= 3) {
    deck.slides[1].bullets = lines.slice(0, 4);
    deck.slides[2].bullets = lines.slice(4, 8).length > 0 ? lines.slice(4, 8) : lines.slice(0, 4);
  }
  await downloadDeckAsPptx(deck);
}

export function extractChartDataFromText(text: string): ChartDatum[] {
  const results: ChartDatum[] = [];
  const lines = text.split('\n');

  for (const raw of lines) {
    const line = raw.replace(/\*\*/g, '').trim();
    // Match "| Label | 45 |" or "Label: 45%" or "- Label - 120"
    const pipeMatch = line.match(/^\|\s*([^|]{2,28}?)\s*\|\s*[$€₹]?\s*(-?\d+(?:\.\d+)?)\s*%?\s*\|/);
    if (pipeMatch) {
      const val = parseFloat(pipeMatch[2]);
      if (!isNaN(val)) {
        results.push({ label: pipeMatch[1].trim(), value: Math.abs(val) });
        continue;
      }
    }
    const kvMatch = line.match(/^[-*•\d.)\s]*([A-Za-z][A-Za-z0-9\s/&+-]{1,24})[:–-]\s*[$€₹]?\s*(-?\d+(?:\.\d+)?)\s*%?/);
    if (kvMatch) {
      const val = parseFloat(kvMatch[2]);
      if (!isNaN(val)) {
        results.push({ label: kvMatch[1].trim(), value: Math.abs(val) });
      }
    }
  }

  if (results.length >= 2) {
    return results.slice(0, 8);
  }

  return [
    { label: 'Q1', value: 42 },
    { label: 'Q2', value: 58 },
    { label: 'Q3', value: 74 },
    { label: 'Q4', value: 91 },
  ];
}
