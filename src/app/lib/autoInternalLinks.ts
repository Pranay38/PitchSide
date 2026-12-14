interface LinkTarget {
  pattern: RegExp;
  href: string;
  label: string;
}

// Static link targets — club hubs and topic pages
const LINK_TARGETS: LinkTarget[] = [
  { pattern: /\b(Arsenal)\b/i, href: "/club/arsenal", label: "Arsenal" },
  { pattern: /\b(Barcelona|Barça|Barca)\b/i, href: "/club/barcelona", label: "Barcelona" },
  { pattern: /\b(Real Madrid)\b/i, href: "/club/real-madrid", label: "Real Madrid" },
  { pattern: /\b(Bayern Munich|Bayern)\b/i, href: "/club/bayern-munich", label: "Bayern Munich" },
  { pattern: /\b(PSG|Paris Saint[- ]Germain)\b/i, href: "/club/paris-saint-germain", label: "PSG" },
  { pattern: /\b(Liverpool)\b/i, href: "/club/liverpool", label: "Liverpool" },
  { pattern: /\b(Manchester City|Man City)\b/i, href: "/club/manchester-city", label: "Manchester City" },
  { pattern: /\b(Manchester United|Man United|Man Utd)\b/i, href: "/club/manchester-united", label: "Manchester United" },
  { pattern: /\b(Chelsea)\b/i, href: "/club/chelsea", label: "Chelsea" },
  { pattern: /\b(Inter Milan|Inter)\b/i, href: "/club/inter-milan", label: "Inter Milan" },
  { pattern: /\b(Borussia Dortmund|Dortmund|BVB)\b/i, href: "/club/borussia-dortmund", label: "Borussia Dortmund" },
  { pattern: /\b(Tottenham|Spurs)\b/i, href: "/club/tottenham", label: "Tottenham" },
  { pattern: /\b(Champions League|UCL)\b/i, href: "/topic/champions-league", label: "Champions League" },
  { pattern: /\b(Premier League)\b/i, href: "/topic/premier-league", label: "Premier League" },
  { pattern: /\b(La Liga)\b/i, href: "/topic/la-liga", label: "La Liga" },
  { pattern: /\b(World Cup)\b/i, href: "/topic/world-cup", label: "World Cup" },
  { pattern: /\b(Bundesliga)\b/i, href: "/topic/bundesliga", label: "Bundesliga" },
  { pattern: /\b(Serie A)\b/i, href: "/topic/serie-a", label: "Serie A" },
  { pattern: /\b(Ligue 1)\b/i, href: "/topic/ligue-1", label: "Ligue 1" },
];

const MAX_LINKS = 8; // Don't over-link — max 8 auto-links per article

/**
 * Inject internal links into HTML content.
 * Rules:
 * - Only link the FIRST occurrence of each entity
 * - Never link inside existing <a> tags or headings
 * - Max 8 auto-links per article
 */
/** Shared across calls so an article split into blocks still links each entity once, 8 links at most. */
export interface InternalLinkBudget {
  linked: Set<string>;
  count: number;
}

export function createInternalLinkBudget(): InternalLinkBudget {
  return { linked: new Set(), count: 0 };
}

export function injectInternalLinks(html: string, budget: InternalLinkBudget = createInternalLinkBudget()): string {
  // Split into tags and text so matches can only land in visible text, never
  // inside a tag's attributes (e.g. id="barcelona-2-1-man-city").
  const tokens = html.split(/(<[^>]*>)/);
  // Text inside these elements is never linked.
  const skipped = /^(a|h[1-6]|script|style|code|pre|button|figcaption)$/i;
  let skipDepth = 0;
  const eligible = tokens.map((token) => {
    const tag = /^<(\/?)([a-zA-Z][\w-]*)[^>]*?(\/?)>$/.exec(token);
    if (tag) {
      const [, closing, name, selfClosing] = tag;
      if (skipped.test(name) && !selfClosing) skipDepth = Math.max(0, skipDepth + (closing ? -1 : 1));
      return false;
    }
    return skipDepth === 0 && token.length > 0 && !token.startsWith("<");
  });

  for (const target of LINK_TARGETS) {
    if (budget.count >= MAX_LINKS) break;
    if (budget.linked.has(target.href)) continue;
    const pattern = new RegExp(target.pattern.source, "i");
    const index = tokens.findIndex((token, i) => eligible[i] && pattern.test(token));
    if (index === -1) continue;
    const match = pattern.exec(tokens[index])!;
    const before = tokens[index].slice(0, match.index);
    const after = tokens[index].slice(match.index + match[0].length);
    // Keep the untouched remainder linkable for later targets; the link itself is not.
    tokens.splice(index, 1, before, `<a href="${target.href}" class="auto-internal-link">${match[0]}</a>`, after);
    eligible.splice(index, 1, true, false, true);
    budget.linked.add(target.href);
    budget.count++;
  }

  return tokens.join("");
}
