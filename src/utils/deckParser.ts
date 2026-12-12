import pptxgen from 'pptxgenjs';
import { PresentationDeck, SlideItem, GeneratedLogoItem } from '../types';

/**
 * Parses markdown presentation text into structured PresentationDeck object
 */
export function parseDeckFromText(text: string, originalPrompt?: string): PresentationDeck | null {
  if (!text) return null;
  const hasSlideHeader = /#{2,4}\s*(?:🎬|📌|📈|💡|🚀|🎯|✨)?\s*Slide\s*\d+/i.test(text);
  if (!hasSlideHeader && !text.includes('Slide 1') && !text.includes('Slide 2')) {
    return null;
  }

  // Split into individual slide segments
  const segments = text.split(/(?=#{2,4}\s*(?:🎬|📌|📈|💡|🚀|🎯|✨)?\s*Slide\s*\d+)/i);
  const slides: SlideItem[] = [];

  // Extract deck title
  const titleMatch = text.match(/#+\s*(?:📊|✨)?\s*(?:Professional\s+)?Presentation\s+(?:Deck:\s*)?["“]?([^"”\n\r]+)["”]?/i);
  let deckTitle = titleMatch ? titleMatch[1].replace(/[#*]/g, '').trim() : '';
  if (!deckTitle) {
    const firstLine = text.split('\n')[0] || '';
    deckTitle = firstLine.replace(/^[#\s*📊✨]+/, '').trim() || (originalPrompt ? originalPrompt.slice(0, 32) : 'Strategic Presentation Deck');
  }

  segments.forEach((seg, idx) => {
    const lines = seg
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && l !== '---');
    if (lines.length === 0) return;

    const headerLine = lines[0];
    if (!/Slide\s*\d+/i.test(headerLine)) return;

    const cleanHeader = headerLine
      .replace(/^#{2,4}\s*/, '')
      .replace(/^[🎬📌📈💡🚀🎯✨🏆]\s*/, '')
      .replace(/^Slide\s*\d+\s*:\s*/i, '')
      .trim();

    const slideNumber = idx + 1;
    const bullets: string[] = [];
    const sentences: string[] = [];
    let subtitle = '';

    lines.slice(1).forEach((line) => {
      if (line.startsWith('- **Headline**:')) {
        subtitle = line.replace(/-\s*\*\*Headline\*\*:\s*/i, '').replace(/\*+/g, '').trim();
      } else if (line.startsWith('- **Executive Hook**:') || line.startsWith('- **The Core Challenge**:')) {
        sentences.push(line.replace(/^-\s*\*\*[^*]+\*\*:\s*/, '').trim());
      } else if (line.startsWith('-') || line.startsWith('*') || line.startsWith('•')) {
        bullets.push(line.replace(/^[-*•]\s*/, '').trim());
      } else if (!line.startsWith('#')) {
        sentences.push(line.trim());
      }
    });

    slides.push({
      id: `slide_${slideNumber}_${Date.now()}_${idx}`,
      layout: bullets.length > 3 ? 'bullets' : 'split',
      badge: `0${slideNumber} / SLIDE`,
      title: cleanHeader || `Slide ${slideNumber}`,
      subtitle: subtitle || (sentences[0] ? sentences[0] : undefined),
      bullets: bullets.length > 0 ? bullets : undefined,
      customSentences: sentences.length > 0 ? sentences : undefined,
    });
  });

  if (slides.length === 0) return null;

  return {
    id: 'deck_' + Date.now(),
    title: deckTitle,
    topic: originalPrompt || deckTitle,
    theme: 'obsidian',
    slides,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

/**
 * Creates a high-craft, topic-specific PresentationDeck (3 to 50 distinct slides)
 */
export function generateStructuredDeck(rawTopic: string, requestedSlides = 6): PresentationDeck {
  const cleanTopic = rawTopic
    .replace(/^(create|generate|make|gendrate|build|give me|write|prepare|design)\s+(a\s+)?(\d+\s*slides?\s*)?(ppt|powerpoint|presentation|slides|slide deck)\s+(on|about|for|of)?\s*/i, '')
    .replace(/["']/g, '')
    .trim() || 'Modern Strategic Innovation';
  const titleTopic = cleanTopic.charAt(0).toUpperCase() + cleanTopic.slice(1);
  const targetCount = Math.min(Math.max(Math.round(Number(requestedSlides) || 6), 3), 50);

  const chapterThemes = [
    'Executive Overview & Vision',
    'Problem Landscape & Opportunity',
    'Historical Context & Evolution',
    'Foundational Principles & Core Concepts',
    'Key Benchmarks & Measurable Impact',
    'System Architecture & Core Mechanics',
    'Traditional Limits vs. Modern Breakthroughs',
    'Essential Taxonomy & Terminology',
    'Stakeholder Roles & Value Chain',
    'Global Market & Adoption Drivers',
    'Real-World Industry Applications',
    'Applied Case Study & Results',
    'Guiding Philosophy & Strategic Lens',
    'Operational Workflow & Lifecycle',
    'Data Infrastructure & Reliability',
    'Cost-Benefit & ROI Evaluation',
    'Competitive Benchmark Comparison',
    'Implementation Obstacles & Safeguards',
    'Pilot Program Launch Blueprint',
    'Scaling From Pilot to Enterprise Scale',
    'Resource Allocation & Capital Planning',
    'Quality Standards & Verification',
    'Risk Management & Resilience',
    'Policy, Ethics & Compliance Guardrails',
    'Security & Privacy Foundations',
    'User & Customer Experience Impact',
    'Workforce Readiness & Capability Building',
    'Leadership & Change Management',
    'Partner & Ecosystem Collaboration',
    'Automation & Productivity Gains',
    'Regional & Cross-Market Perspectives',
    'Cross-Disciplinary Connections',
    'Sustainability & Environmental Impact',
    'Research Breakthroughs & Emerging IP',
    'Decision Frameworks & Trade-Offs',
    'Telemetry, Feedback & Iteration Loops',
    'Capital Markets & Investment Trends',
    'Modernization & Technical Agility',
    'Strategic Alliances & Network Effects',
    'Standardization & Interoperability',
    'Operational Continuity & Governance',
    'Short-Term 90-Day Action Plan',
    'Mid-Term 12-Month Growth Horizon',
    'Long-Term 5-Year Transformation Outlook',
    'Open Questions & Future Frontiers',
    'Executive Readiness Checklist',
    'Key Success Metrics & Scorecards',
    'Communication & Alignment Strategy',
    'Executive Summary & Priorities',
    'Conclusion & Call to Action',
  ];

  const layoutOrder: Array<'bullets' | 'split' | 'metrics' | 'quote'> = ['bullets', 'split', 'metrics', 'quote'];

  const finalSlides: SlideItem[] = Array.from({ length: targetCount }, (_, idx) => {
    const slideNum = idx + 1;
    const isFirst = idx === 0;
    const isLast = idx === targetCount - 1 && targetCount > 2;
    const themeLabel = chapterThemes[idx % chapterThemes.length];
    const badge = `${String(slideNum).padStart(2, '0')} / ${themeLabel.split(' ')[0].toUpperCase()}`;

    if (isFirst) {
      return {
        id: `s1_${Date.now()}`,
        layout: 'title',
        badge: '01 / OVERVIEW & VISION',
        title: `${titleTopic}: Core Overview & Vision`,
        subtitle: `A ${targetCount}-slide deep dive exploring the principles, real-world impact, and future trajectory of ${titleTopic}.`,
        bullets: [
          `Foundational Scope: Core drivers and mechanisms shaping ${titleTopic} today.`,
          `Real-World Value: Measurable benchmarks, case studies, and practical adoption.`,
          `Strategic Roadmap: Near-term execution milestones and 5-year outlook.`,
        ],
        customSentences: [
          `Why is ${titleTopic} transforming modern standards and reshaping outcomes across industries today?`,
          `Structured executive walkthrough across ${targetCount} dedicated slides on ${titleTopic}.`,
        ],
        presenterNotes: `Open with an engaging introduction to ${titleTopic} and preview this ${targetCount}-slide presentation.`,
      };
    }

    if (isLast) {
      return {
        id: `s${slideNum}_${Date.now()}`,
        layout: 'conclusion',
        badge: `${String(slideNum).padStart(2, '0')} / ACTION PLAN`,
        title: `${titleTopic}: Key Takeaways & Action Plan`,
        subtitle: `Turning ${targetCount} slides of insight into measurable momentum and next steps.`,
        bullets: [
          `Anchor Strategy: Ground decisions in the core mechanics and benchmarks of ${titleTopic}.`,
          `Execute Immediately: Launch a high-value pilot with clear success metrics this quarter.`,
          `Scale & Govern: Pair continuous iteration with strong quality, ethics, and resilience standards.`,
          `Open Discussion: Align stakeholders on next steps and welcome audience Q&A.`,
        ],
        customSentences: [
          `Lasting progress in ${titleTopic} combines strong fundamentals with disciplined real-world execution.`,
        ],
        presenterNotes: `Summarize the ${targetCount}-slide journey on ${titleTopic} clearly and invite audience questions.`,
      };
    }

    const cycleLayout = layoutOrder[idx % layoutOrder.length];

    if (cycleLayout === 'split') {
      return {
        id: `s${slideNum}_${Date.now()}`,
        layout: 'split',
        badge,
        title: `${titleTopic}: ${themeLabel}`,
        subtitle: `Comparing legacy constraints with modern best practices for ${themeLabel.toLowerCase()}.`,
        leftColumn: {
          title: 'Key Challenges & Constraints',
          points: [
            `Fragmented workflows and inconsistent visibility around ${themeLabel.toLowerCase()}`,
            `Resource bottlenecks slowing real-world ${titleTopic} execution`,
            `Higher error rates when relying on legacy unverified methods`,
          ],
        },
        rightColumn: {
          title: 'Modern Strategic Advances',
          points: [
            `Structured ${titleTopic} frameworks improving clarity and repeatability`,
            `Evidence-based benchmarks enabling faster, higher-confidence decisions`,
            `Scalable collaboration sustaining long-term ${themeLabel.toLowerCase()}`,
          ],
        },
        customSentences: [
          `Transitioning from reactive fixes to systematic ${themeLabel.toLowerCase()} unlocks compounding gains in ${titleTopic}.`,
        ],
        presenterNotes: `Compare traditional limitations with modern breakthroughs for ${themeLabel} in ${titleTopic}.`,
      };
    }

    if (cycleLayout === 'metrics') {
      return {
        id: `s${slideNum}_${Date.now()}`,
        layout: 'metrics',
        badge,
        title: `${titleTopic}: ${themeLabel}`,
        subtitle: `Quantitative focus dimensions and benchmark readiness for ${themeLabel.toLowerCase()}.`,
        metrics: [
          { label: 'Efficiency Gain', value: `+${140 + (idx % 6) * 20}%`, subtext: `${themeLabel} optimization` },
          { label: 'Adoption Velocity', value: `${72 + (idx % 5) * 5}%`, subtext: `Active ${titleTopic} growth` },
          { label: 'Reliability Target', value: '99.4%', subtext: 'Verified operational baseline' },
        ],
        bullets: [
          `Benchmark Tracking: Measure ${themeLabel.toLowerCase()} continuously against clear quantitative thresholds.`,
          `Outcome Focus: Translate metric improvements directly into stakeholder value across ${titleTopic}.`,
        ],
        customSentences: [
          `Consistent measurement turns ${themeLabel.toLowerCase()} into a repeatable growth lever for ${titleTopic}.`,
        ],
        presenterNotes: `Highlight the core quantitative benchmarks driving ${themeLabel} across ${titleTopic}.`,
      };
    }

    if (cycleLayout === 'quote') {
      return {
        id: `s${slideNum}_${Date.now()}`,
        layout: 'quote',
        badge,
        title: `${titleTopic} — ${themeLabel}`,
        subtitle: `Guiding strategic perspective on ${themeLabel.toLowerCase()}.`,
        quoteText: `Excellence in ${titleTopic} emerges when ${themeLabel.toLowerCase()} is treated as a disciplined, evidence-driven craft.`,
        quoteAuthor: `${titleTopic} Executive Perspective`,
        bullets: [
          `Core Lesson: Align teams early around shared standards for ${themeLabel.toLowerCase()}.`,
          `Practical Habit: Pair bold vision with rapid real-world feedback loops.`,
        ],
        presenterNotes: `Pause on this insight about ${themeLabel} to reinforce key themes in ${titleTopic}.`,
      };
    }

    return {
      id: `s${slideNum}_${Date.now()}`,
      layout: 'bullets',
      badge,
      title: `${titleTopic}: ${themeLabel}`,
      subtitle: `Essential principles, practical mechanisms, and strategic takeaways for ${themeLabel.toLowerCase()}.`,
      bullets: [
        `Core Mechanism: How ${themeLabel.toLowerCase()} shapes real-world performance across ${titleTopic}.`,
        `Practical Application: Proven methods teams use to turn ${themeLabel.toLowerCase()} into measurable results.`,
        `Risk & Governance: Key safeguards ensuring reliable, ethical, and scalable outcomes.`,
        `Forward Priority: Concrete milestones to advance ${themeLabel.toLowerCase()} over the next quarter.`,
      ],
      customSentences: [
        `Key Takeaway: Mastering ${themeLabel.toLowerCase()} strengthens the foundation and scalability of ${titleTopic}.`,
      ],
      presenterNotes: `Walk the audience through the practical pillars of ${themeLabel} in ${titleTopic}.`,
    };
  });

  return {
    id: 'deck_' + Date.now(),
    title: titleTopic,
    topic: titleTopic,
    theme: 'obsidian',
    slides: finalSlides,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

/**
 * Downloads presentation deck as a real PowerPoint (.pptx) file using pptxgenjs
 */
export async function downloadDeckAsPptx(deck: PresentationDeck): Promise<void> {
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_16x9';
  pres.author = 'LE FLOU AI';
  pres.company = 'LE FLOU';
  pres.title = deck.title;
  pres.subject = deck.topic;

  deck.slides.forEach((slide, slideIdx) => {
    const s = pres.addSlide();
    const isLightDeck = deck.theme === 'minimal-light';
    s.background = { color: isLightDeck ? 'FAF6EE' : '0A0D18' };
    const titleColor = isLightDeck ? '1F1A14' : 'FFFFFF';
    const bodyColor = isLightDeck ? '352E24' : 'E2E8F0';
    const mutedColor = isLightDeck ? '6E6456' : '94A3B8';
    const accentColor = isLightDeck ? 'B88933' : '38BDF8';
    const cardBg = isLightDeck ? 'F2ECE0' : '121A2F';

    // Top Accent Bar
    s.addShape(pres.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 10,
      h: 0.08,
      fill: { color: accentColor },
    });

    // Badge & Slide Number
    s.addText(slide.badge || `${String(slideIdx + 1).padStart(2, '0')} / SLIDE`, {
      x: 0.65,
      y: 0.35,
      w: 7.5,
      h: 0.3,
      fontSize: 10,
      fontFace: 'Arial',
      color: accentColor,
      bold: true,
    });
    s.addText(`${slideIdx + 1} / ${deck.slides.length}`, {
      x: 8.4,
      y: 0.35,
      w: 1.0,
      h: 0.3,
      fontSize: 9,
      fontFace: 'Arial',
      color: mutedColor,
      align: 'right',
    });

    // Title
    s.addText(slide.title, {
      x: 0.65,
      y: 0.68,
      w: 8.7,
      h: 0.72,
      fontSize: 22,
      fontFace: 'Arial',
      color: titleColor,
      bold: true,
    });

    // Subtitle
    if (slide.subtitle) {
      s.addText(slide.subtitle, {
        x: 0.65,
        y: 1.38,
        w: 8.7,
        h: 0.5,
        fontSize: 12,
        fontFace: 'Arial',
        color: mutedColor,
        italic: true,
      });
    }

    const contentTop = slide.subtitle ? 1.98 : 1.55;

    // Split two-column layout
    if (slide.leftColumn && slide.rightColumn) {
      s.addShape(pres.ShapeType.roundRect, {
        x: 0.65,
        y: contentTop,
        w: 4.15,
        h: 2.75,
        fill: { color: cardBg },
      });
      s.addText(slide.leftColumn.title, {
        x: 0.85,
        y: contentTop + 0.14,
        w: 3.75,
        h: 0.35,
        fontSize: 13,
        fontFace: 'Arial',
        color: accentColor,
        bold: true,
      });
      s.addText(slide.leftColumn.points.map((p) => `• ${p}`).join('\n'), {
        x: 0.85,
        y: contentTop + 0.54,
        w: 3.75,
        h: 2.1,
        fontSize: 10.5,
        fontFace: 'Arial',
        color: bodyColor,
        valign: 'top',
      });

      s.addShape(pres.ShapeType.roundRect, {
        x: 5.15,
        y: contentTop,
        w: 4.2,
        h: 2.75,
        fill: { color: cardBg },
      });
      s.addText(slide.rightColumn.title, {
        x: 5.35,
        y: contentTop + 0.14,
        w: 3.8,
        h: 0.35,
        fontSize: 13,
        fontFace: 'Arial',
        color: accentColor,
        bold: true,
      });
      s.addText(slide.rightColumn.points.map((p) => `• ${p}`).join('\n'), {
        x: 5.35,
        y: contentTop + 0.54,
        w: 3.8,
        h: 2.1,
        fontSize: 10.5,
        fontFace: 'Arial',
        color: bodyColor,
        valign: 'top',
      });
    } else if (slide.metrics && slide.metrics.length > 0) {
      slide.metrics.slice(0, 3).forEach((m, mIdx) => {
        const xPos = 0.65 + mIdx * 2.95;
        s.addShape(pres.ShapeType.roundRect, {
          x: xPos,
          y: contentTop,
          w: 2.75,
          h: 1.75,
          fill: { color: cardBg },
        });
        s.addText(m.value, {
          x: xPos + 0.15,
          y: contentTop + 0.18,
          w: 2.45,
          h: 0.6,
          fontSize: 24,
          fontFace: 'Arial',
          color: accentColor,
          bold: true,
          align: 'center',
        });
        s.addText(m.label, {
          x: xPos + 0.15,
          y: contentTop + 0.82,
          w: 2.45,
          h: 0.35,
          fontSize: 11,
          fontFace: 'Arial',
          color: titleColor,
          bold: true,
          align: 'center',
        });
        if (m.subtext) {
          s.addText(m.subtext, {
            x: xPos + 0.15,
            y: contentTop + 1.18,
            w: 2.45,
            h: 0.45,
            fontSize: 9.5,
            fontFace: 'Arial',
            color: mutedColor,
            align: 'center',
          });
        }
      });

      if (slide.bullets && slide.bullets.length > 0) {
        s.addText(slide.bullets.map((b) => `• ${b}`).join('\n'), {
          x: 0.65,
          y: contentTop + 1.9,
          w: 8.7,
          h: 0.95,
          fontSize: 10.5,
          fontFace: 'Arial',
          color: bodyColor,
        });
      }
    } else if (slide.quoteText) {
      s.addShape(pres.ShapeType.roundRect, {
        x: 0.85,
        y: contentTop + 0.1,
        w: 8.3,
        h: 1.85,
        fill: { color: cardBg },
      });
      s.addText(`"${slide.quoteText}"`, {
        x: 1.1,
        y: contentTop + 0.25,
        w: 7.8,
        h: 1.2,
        fontSize: 16,
        fontFace: 'Arial',
        color: accentColor,
        italic: true,
        align: 'center',
      });
      if (slide.quoteAuthor) {
        s.addText(`— ${slide.quoteAuthor}`, {
          x: 1.1,
          y: contentTop + 1.48,
          w: 7.8,
          h: 0.35,
          fontSize: 11,
          fontFace: 'Arial',
          color: titleColor,
          bold: true,
          align: 'center',
        });
      }
      if (slide.bullets && slide.bullets.length > 0) {
        s.addText(slide.bullets.map((b) => `• ${b}`).join('\n'), {
          x: 0.85,
          y: contentTop + 2.1,
          w: 8.3,
          h: 0.85,
          fontSize: 10.5,
          fontFace: 'Arial',
          color: bodyColor,
        });
      }
    } else if (slide.bullets && slide.bullets.length > 0) {
      const richRuns: any[] = [];
      slide.bullets.forEach((b, idx) => {
        const colonIdx = b.indexOf(':');
        if (colonIdx > 0 && colonIdx < 48) {
          richRuns.push({
            text: `• ${b.slice(0, colonIdx + 1)}`,
            options: { bold: true, color: titleColor, fontSize: 11.5, fontFace: 'Arial' },
          });
          richRuns.push({
            text: `${b.slice(colonIdx + 1)}${idx < slide.bullets!.length - 1 ? '\n\n' : ''}`,
            options: { bold: false, color: bodyColor, fontSize: 11.5, fontFace: 'Arial' },
          });
        } else {
          richRuns.push({
            text: `• ${b}${idx < slide.bullets!.length - 1 ? '\n\n' : ''}`,
            options: { bold: false, color: bodyColor, fontSize: 11.5, fontFace: 'Arial' },
          });
        }
      });
      s.addText(richRuns, {
        x: 0.65,
        y: contentTop,
        w: 8.7,
        h: 2.75,
        valign: 'top',
      });
    }

    // Bottom Key Takeaway Banner
    if (slide.customSentences && slide.customSentences.length > 0) {
      s.addShape(pres.ShapeType.roundRect, {
        x: 0.65,
        y: 4.86,
        w: 8.7,
        h: 0.52,
        fill: { color: cardBg },
      });
      s.addText(slide.customSentences[0], {
        x: 0.85,
        y: 4.92,
        w: 8.3,
        h: 0.4,
        fontSize: 10,
        fontFace: 'Arial',
        color: accentColor,
        bold: true,
      });
    }

    // Speaker Notes
    if (slide.presenterNotes) {
      s.addNotes(slide.presenterNotes);
    }
  });

  const cleanFileName = (deck.title || 'presentation').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32);
  await pres.writeFile({ fileName: `${cleanFileName}_slides.pptx` });
}

/**
 * Creates an interactive SVG GeneratedLogoItem with modern geometry and vector typography
 */
export function generateVectorLogo(
  rawBrandName: string,
  rawPrompt?: string,
  primaryColor = '#6366F1',
  secondaryColor = '#06B6D4'
): GeneratedLogoItem {
  const cleanBrand = rawBrandName
    .replace(/^(design|create|make|generate)\s+(a\s+)?(modern\s+)?(vector\s+)?logo\s*(and\s+brand\s+identity\s+concept\s*)?(for|of)?\s*/i, '')
    .replace(/["']/g, '')
    .trim() || 'ACME';
  const displayBrand = cleanBrand.toUpperCase();

  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 320" width="100%" height="100%">
  <defs>
    <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${primaryColor}" />
      <stop offset="100%" stop-color="${secondaryColor}" />
    </linearGradient>
    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="8" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
  </defs>
  <rect width="400" height="320" rx="36" fill="#0A0D18" />
  <g transform="translate(200, 110)">
    <!-- Apex Outer Ring -->
    <circle cx="0" cy="0" r="54" stroke="url(#logoGrad)" stroke-width="8" fill="none" opacity="0.8" />
    <!-- Glowing Core Facets -->
    <path d="M0 -34 L30 18 L-30 18 Z" fill="url(#logoGrad)" filter="url(#glow)" opacity="0.9" />
    <path d="M0 34 L-30 -18 L30 -18 Z" fill="url(#logoGrad)" opacity="0.4" />
    <!-- Center Spark -->
    <circle cx="0" cy="0" r="8" fill="#FFFFFF" />
  </g>
  <!-- Wordmark -->
  <text x="200" y="215" font-family="system-ui, -apple-system, sans-serif" font-size="28" font-weight="800" letter-spacing="4" fill="#FFFFFF" text-anchor="middle">${displayBrand}</text>
  <text x="200" y="245" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="600" letter-spacing="6" fill="#818CF8" text-anchor="middle">INNOVATE THE FUTURE</text>
</svg>`;

  const dataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svgMarkup)}`;

  return {
    id: 'logo_' + Date.now(),
    url: dataUrl,
    brandName: displayBrand,
    tagline: 'INNOVATE THE FUTURE',
    prompt: rawPrompt || `${displayBrand} modern geometric vector emblem`,
    style: 'Modern Neo-Geometric',
    palette: 'electric-indigo-cyan',
    containerShape: 'rounded-box',
    layoutForm: 'stacked',
    fontFamily: 'sans',
    primaryColor,
    secondaryColor,
    timestamp: Date.now(),
    model: 'le-flou-vector-svg-v3',
  };
}
