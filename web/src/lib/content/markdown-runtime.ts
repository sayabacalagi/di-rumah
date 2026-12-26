import rawImageMap from "@/generated/image-map.json";
import type { LessonMeta, PublicQuizQuestion, ServerQuizQuestion } from "@/lib/content/obsidian";

export interface MarkdownRenderContext {
  branchSlug?: string;
  lessonSlug?: string;
  rootSlug?: string;
}

interface ImageManifest {
  byRelPath?: Record<string, string>;
  byName?: Record<string, string[]>;
  dims?: Record<string, number[]>;
}

const IMAGE_MANIFEST = rawImageMap as unknown as ImageManifest;
const CODE_FENCE = "\x60\x60\x60";


function buildNestedListHtml(rawLines: string[], ctx: Parameters<typeof formatInline>[1]): string {
  type ListNode = {
    type: "ul" | "ol";
    indent: number;
    items: Array<{ html: string; children: ListNode[] }>;
  };

  const getIndent = (line: string) => {
    const expanded = line.replace(/\t/g, "  ");
    const m = expanded.match(/^ */);
    return m ? m[0].length : 0;
  };

  const parseItem = (line: string): { type: "ul" | "ol"; indent: number; text: string } | null => {
    const indent = getIndent(line);
    const trimmed = line.trim();
    if (/^[-*+]\s+/.test(trimmed)) {
      return { type: "ul", indent, text: trimmed.replace(/^[-*+]\s+/, "") };
    }
    if (/^\d+[\).]\s+/.test(trimmed)) {
      return { type: "ol", indent, text: trimmed.replace(/^\d+[\).]\s+/, "") };
    }
    return null;
  };

  const rootLists: ListNode[] = [];
  const stack: ListNode[] = [];

  for (const raw of rawLines) {
    const parsed = parseItem(raw);
    if (!parsed) continue;
    const itemHtml = formatInline(parsed.text, ctx);

    while (stack.length > 1 && parsed.indent < stack[stack.length - 1].indent) {
      stack.pop();
    }

    const top = stack[stack.length - 1];
    if (!top) {
      const node: ListNode = { type: parsed.type, indent: parsed.indent, items: [{ html: itemHtml, children: [] }] };
      rootLists.push(node);
      stack.push(node);
    } else if (parsed.indent > top.indent) {
      const child: ListNode = { type: parsed.type, indent: parsed.indent, items: [{ html: itemHtml, children: [] }] };
      const parentItem = top.items[top.items.length - 1];
      if (parentItem) parentItem.children.push(child);
      else rootLists.push(child);
      stack.push(child);
    } else if (parsed.type === top.type) {
      top.items.push({ html: itemHtml, children: [] });
    } else {
      stack.pop();
      const parent = stack[stack.length - 1];
      const sibling: ListNode = { type: parsed.type, indent: parsed.indent, items: [{ html: itemHtml, children: [] }] };
      if (parent && parent.items.length > 0) parent.items[parent.items.length - 1].children.push(sibling);
      else rootLists.push(sibling);
      stack.push(sibling);
    }
  }

  const renderNode = (node: ListNode, depth: number): string => {
    const cls = node.type === "ul"
      ? (depth === 0 ? "dr-list-ul" : "dr-list-ul dr-list-nested")
      : (depth === 0 ? "dr-list-ol" : "dr-list-ol dr-list-nested");
    const inner = node.items
      .map((it) => {
        const sub = it.children.map((c) => renderNode(c, depth + 1)).join("");
        return `<li><div class="dr-li-body">${it.html}</div>${sub}</li>`;
      })
      .join("");
    return `<${node.type} class="${cls}">${inner}</${node.type}>`;
  };

  return rootLists.map((n) => renderNode(n, 0)).join("");
}

export function parseFrontmatter(raw: string): {
  meta: Record<string, string | string[]>;
  body: string;
} {
  const normalized = raw.replace(/\r\n/g, "\n");
  if (!normalized.startsWith("---\n")) {
    return { meta: {}, body: normalized };
  }
  const endIdx = normalized.indexOf("\n---\n", 4);
  if (endIdx === -1) {
    return { meta: {}, body: normalized };
  }

  const fmBlock = normalized.slice(4, endIdx);
  const body = normalized.slice(endIdx + 5).trimStart();
  const meta: Record<string, string | string[]> = {};
  let currentListKey: string | null = null;

  for (const rawLine of fmBlock.split("\n")) {
    const listMatch = rawLine.match(/^\s*-\s+(.+)$/);
    if (listMatch && currentListKey) {
      const val = listMatch[1].trim().replace(/^["']|["']$/g, "");
      const existing = meta[currentListKey];
      if (Array.isArray(existing)) existing.push(val);
      else meta[currentListKey] = [val];
      continue;
    }

    const kvMatch = rawLine.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (kvMatch) {
      const key = kvMatch[1].trim();
      const val = kvMatch[2].trim().replace(/^["']|["']$/g, "");
      if (!val) {
        meta[key] = [];
        currentListKey = key;
      } else {
        meta[key] = val;
        currentListKey = null;
      }
    }
  }

  return { meta, body };
}

export function extractLessonMeta(
  fm: Record<string, string | string[]>,
  fallbackTitle: string
): LessonMeta {
  const asText = (v: string | string[] | undefined): string =>
    Array.isArray(v) ? v.join(", ") : typeof v === "string" ? v : "";

  return {
    title: asText(fm.title) || fallbackTitle,
    authors: asText(fm.authors) || "Tim di-rumah",
    updated: asText(fm.topic_last_updated) || asText(fm.updated) || "",
    quiz: asText(fm.quiz) || undefined,
    sectionEditors: asText(fm.section_editors) || undefined,
  };
}

const SEYA_FALLBACK_EMOS = [
  "explaining",
  "encouraging",
  "thinking",
  "happy",
  "determined",
  "proud",
] as const;

function detectSeyaEmotion(text: string): { emo: string; label: string } {
  const t = text.toLowerCase();
  if (/awas|hati-hati|bahaya|emergensi|red flag|fatal|jangan sampai|jebakan|trap|kaget|waspada/.test(t)) {
    return { emo: "shocked", label: "Seya mengingatkan dengan tegas" };
  }
  if (/osce|ujian|remedial|takut|gugup|sering salah|sering tertukar|lupa|keliru/.test(t)) {
    return { emo: "worried", label: "Seya gugup tapi peduli" };
  }
  if (/pusing|rumit|kompleks|hafal|siklus|jalur|patofisiologi|panjang/.test(t)) {
    return { emo: "dizzy", label: "Seya ikut pusing" };
  }
  if (/jaga malam|begadang|ngantuk|lelah|capek|istirahat/.test(t)) {
    return { emo: "sleepy", label: "Seya mode jaga malam" };
  }
  if (/selamat|keren|mantap|hebat|juara|mudah|bonus/.test(t)) {
    return { emo: "celebrate", label: "Seya ikut senang" };
  }
  if (/fokus|wajib|kunci|inti|ingat|prioritas|target|skdi/.test(t)) {
    return { emo: "determined", label: "Seya fokus penuh" };
  }
  if (/semangat|tenang|pelan-pelan|tips|trik|jembatan keledai|mnemonik|mudah diingat/.test(t)) {
    return { emo: "encouraging", label: "Seya menyemangati" };
  }
  if (/klinis|koas|dokter|stase|pasien|diagnosis|tatalaksana/.test(t)) {
    return { emo: "proud", label: "Seya mode klinis" };
  }
  if (/kenapa|mengapa|bayangkan|perhatikan|bedakan|bandingkan/.test(t)) {
    return { emo: "thinking", label: "Seya sedang berpikir" };
  }
  let hash = 0;
  for (let idx = 0; idx < t.length; idx++) {
    hash = (hash * 31 + t.charCodeAt(idx)) >>> 0;
  }
  const emo = SEYA_FALLBACK_EMOS[hash % SEYA_FALLBACK_EMOS.length];
  return { emo, label: "Seya menjelaskan" };
}

function replaceBrotyKaomoji(html: string): string {
  return html.replace(
    /꒰\s*\(\s*˶•\s*ᴗ\s*•˶\s*\)\s*꒱/g,
    '<span class="dr-broty-inline-emoji" role="img" aria-label="Seya" title="Seya"></span>'
  );
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function safeDecode(v: string): string {
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
}

function resolveImageUrl(rawTarget: string, ctx: MarkdownRenderContext): string | null {
  const cleaned = safeDecode(rawTarget.trim()).replace(/^\/+/, "").replace(/^\.\//, "");
  if (!cleaned) return null;
  if (/^https?:\/\//i.test(cleaned) || cleaned.startsWith("images/")) {
    return cleaned.startsWith("images/") ? `/${cleaned}` : cleaned;
  }

  const byRel = IMAGE_MANIFEST.byRelPath ?? {};
  const byName = IMAGE_MANIFEST.byName ?? {};
  const lower = cleaned.toLowerCase();

  if (byRel[lower]) return byRel[lower];

  const base = (lower.split("/").pop() ?? lower).trim();
  const candidates =
    byName[base] ??
    byName[base.replace(/\s+/g, "_")] ??
    byName[base.replace(/_+/g, " ")] ??
    [];

  if (candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0];

  const hints = [ctx.lessonSlug, ctx.branchSlug, ctx.rootSlug]
    .filter((h): h is string => Boolean(h))
    .map((h) => h.toLowerCase());

  for (const hint of hints) {
    const matched = candidates.find((url) =>
      safeDecode(url).toLowerCase().includes(`/${hint}/`)
    );
    if (matched) return matched;
  }

  return candidates[0];
}

function getImageDims(url: string | null): [number, number] | null {
  if (!url) return null;
  const d = IMAGE_MANIFEST.dims?.[url];
  return d && d.length >= 2 && d[0] > 0 && d[1] > 0 ? [d[0], d[1]] : null;
}

function isPortraitDims(dims: [number, number] | null): boolean {
  return Boolean(dims && dims[1] > dims[0] * 1.05);
}

function buildFigureData(
  rawSpec: string,
  ctx: MarkdownRenderContext,
  explicitAlt?: string
): { html: string; isPortrait: boolean } {
  const parts = rawSpec.split("|").map((p) => p.trim()).filter(Boolean);
  const target = parts[0] ?? "";
  let widthPx: number | null = null;
  let caption = "";
  let focusHint = "";

  for (const seg of parts.slice(1)) {
    if (/^\d{2,4}$/.test(seg) && widthPx === null) {
      widthPx = Number(seg);
    } else if (/^fokus(?:\s+lihat(?:\s+di\s+sini)?)?\s*:/i.test(seg)) {
      focusHint = seg.replace(/^fokus(?:\s+lihat(?:\s+di\s+sini)?)?\s*:/i, "").trim();
    } else if (!caption) {
      caption = seg;
    } else if (!focusHint) {
      focusHint = seg;
    }
  }

  const src = resolveImageUrl(target, ctx);
  const dims = getImageDims(src);
  const isPortrait = isPortraitDims(dims);
  const fallbackAlt =
    explicitAlt ||
    caption ||
    target
      .split("/")
      .pop()
      ?.replace(/\.[^.]+$/, "") ||
    "Ilustrasi materi";

  if (!src) {
    return {
      isPortrait: false,
      html: `<div class="my-4 rounded-xl border border-dashed px-4 py-3 text-xs" style="border-color:var(--dr-border);color:var(--dr-muted)">Gambar belum tersedia: ${escapeHtml(target)}</div>`,
    };
  }

  const dimAttrs = dims ? ` width="${dims[0]}" height="${dims[1]}"` : "";
  const styleAttr = widthPx && !isPortrait ? ` style="max-width:${widthPx}px;"` : "";
  const capParts: string[] = [];
  if (caption) {
    capParts.push(`<span class="dr-figure-caption-main">${escapeHtml(caption)}</span>`);
  }
  if (focusHint) {
    capParts.push(
      `<span class="dr-figure-focus"><span class="dr-figure-focus-label">Fokus lihat di sini</span>${escapeHtml(focusHint)}</span>`
    );
  }
  const capHtml = capParts.length
    ? `<figcaption class="dr-figure-caption">${capParts.join("")}</figcaption>`
    : "";
  const figClass = isPortrait ? "dr-figure dr-figure-portrait" : "dr-figure dr-figure-landscape";

  return {
    isPortrait,
    html: `<figure class="${figClass}"><img src="${escapeHtml(src)}" alt="${escapeHtml(fallbackAlt)}"${dimAttrs} loading="lazy" decoding="async" class="dr-figure-img"${styleAttr} />${capHtml}</figure>`,
  };
}

function readBraceGroup(str: string, openIdx: number): { content: string; nextIdx: number } | null {
  if (str[openIdx] !== "{") return null;
  let depth = 0;
  for (let i = openIdx; i < str.length; i++) {
    if (str[i] === "{" && str[i - 1] !== "\\") depth++;
    else if (str[i] === "}" && str[i - 1] !== "\\") {
      depth--;
      if (depth === 0) {
        return { content: str.slice(openIdx + 1, i), nextIdx: i + 1 };
      }
    }
  }
  return null;
}

function replaceLatexCommand(
  input: string,
  cmdNames: string[],
  argCount: 1 | 2,
  builder: (args: string[]) => string
): string {
  const regex = new RegExp(`\\\\(?:${cmdNames.join("|")})(?![A-Za-z])\\s*`, "g");
  let result = "";
  let cursor = 0;

  while (cursor < input.length) {
    regex.lastIndex = cursor;
    const m = regex.exec(input);
    if (!m) {
      result += input.slice(cursor);
      break;
    }

    result += input.slice(cursor, m.index);
    let pos = m.index + m[0].length;
    const args: string[] = [];
    let ok = true;

    for (let k = 0; k < argCount; k++) {
      while (pos < input.length && /\s/.test(input[pos])) pos++;
      const grp = readBraceGroup(input, pos);
      if (!grp) {
        ok = false;
        break;
      }
      args.push(grp.content);
      pos = grp.nextIdx;
    }

    if (ok) {
      result += builder(args);
      cursor = pos;
    } else {
      result += m[0];
      cursor = m.index + m[0].length;
    }
  }

  return result;
}

function replaceScriptGroup(input: string, marker: "^" | "_", tag: "sup" | "sub"): string {
  let out = "";
  let i = 0;
  while (i < input.length) {
    if (input[i] === marker && input[i + 1] === "{") {
      const grp = readBraceGroup(input, i + 1);
      if (grp) {
        out += `<${tag}>${renderLatexInner(grp.content)}</${tag}>`;
        i = grp.nextIdx;
        continue;
      }
    }
    out += input[i];
    i++;
  }
  return out;
}

function renderLatexInner(rawExpr: string): string {
  let s = rawExpr.trim();
  if (!s) return "";

  const htmlSlots: string[] = [];
  const stash = (html: string) => {
    const idx = htmlSlots.length;
    htmlSlots.push(html);
    return `@@MS${idx}@@`;
  };

  s = replaceLatexCommand(s, ["frac", "dfrac", "tfrac"], 2, ([num, den]) =>
    stash(
      `<span style="display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;margin:0 0.25em;line-height:1.25;text-align:center;"><span style="padding:0 0.35em 0.15em;border-bottom:1px solid currentColor;">${renderLatexInner(num)}</span><span style="padding:0.15em 0.35em 0;">${renderLatexInner(den)}</span></span>`
    )
  );

  s = replaceLatexCommand(s, ["sqrt"], 1, ([rad]) =>
    stash(
      `<span style="display:inline-flex;align-items:baseline;">√<span style="border-top:1px solid currentColor;padding:0 0.15em;margin-left:0.05em;">${renderLatexInner(rad)}</span></span>`
    )
  );

  s = replaceLatexCommand(s, ["text", "mathrm", "operatorname", "rm"], 1, ([txt]) =>
    stash(`<span style="font-style:normal;">${escapeHtml(txt)}</span>`)
  );

  s = replaceLatexCommand(s, ["mathbf", "textbf", "boldsymbol"], 1, ([txt]) =>
    stash(`<strong style="font-style:normal;">${renderLatexInner(txt)}</strong>`)
  );

  s = replaceLatexCommand(s, ["textit", "mathit"], 1, ([txt]) =>
    stash(`<em>${renderLatexInner(txt)}</em>`)
  );

  s = replaceScriptGroup(s, "^", "sup");
  s = replaceScriptGroup(s, "_", "sub");

  s = s.replace(/<(sup|sub)>([\s\S]*?)<\/\1>/g, (full) => stash(full));

  s = escapeHtml(s);

  const symbols: Array<[RegExp, string]> = [
    [/\\rightleftharpoons\b/g, "⇌"],
    [/\\leftrightarrow\b/g, "↔"],
    [/\\Rightarrow\b/g, "⇒"],
    [/\\rightarrow\b|\\to\b/g, "→"],
    [/\\leftarrow\b/g, "←"],
    [/\\times\b/g, "×"],
    [/\\cdot\b/g, "·"],
    [/\\div\b/g, "÷"],
    [/\\pm\b/g, "±"],
    [/\\mp\b/g, "∓"],
    [/\\approx\b/g, "≈"],
    [/\\neq\b|\\ne\b/g, "≠"],
    [/\\leq\b|\\le\b/g, "≤"],
    [/\\geq\b|\\ge\b/g, "≥"],
    [/\\propto\b/g, "∝"],
    [/\\infty\b/g, "∞"],
    [/\\alpha\b/g, "α"],
    [/\\beta\b/g, "β"],
    [/\\gamma\b/g, "γ"],
    [/\\delta\b/g, "δ"],
    [/\\Delta\b/g, "Δ"],
    [/\\mu\b/g, "μ"],
    [/\\lambda\b/g, "λ"],
    [/\\pi\b/g, "π"],
    [/\\sigma\b/g, "σ"],
    [/\\tau\b/g, "τ"],
    [/\\theta\b/g, "θ"],
    [/\\omega\b/g, "ω"],
    [/\\Omega\b/g, "Ω"],
    [/\\(log|ln|exp|max|min|sin|cos|tan)\b/g, "$1"],
    [/\\(?:left|right)(?=[\(\)\[\]\|.]|\s|$)/g, ""],
    [/\\(?:quad|qquad)\b/g, " "],
    [/\\[,;:!]/g, " "],
    [/\\%/g, "%"],
  ];

  for (const [re, rep] of symbols) {
    s = s.replace(re, rep);
  }

  s = s.replace(/\^([A-Za-z0-9+\-])/g, "<sup>$1</sup>");
  s = s.replace(/_([A-Za-z0-9+\-])/g, "<sub>$1</sub>");

  return s.replace(/@@MS(\d+)@@/g, (_, idx) => htmlSlots[Number(idx)] ?? "");
}

function renderDisplayMathBlock(rawExpr: string): string {
  return `<div class="dr-math-block">${renderLatexInner(rawExpr)}</div>`;
}

function renderInlineMathSpan(rawExpr: string): string {
  return `<span class="dr-math-inline">${renderLatexInner(rawExpr)}</span>`;
}

function formatInline(raw: string, ctx: MarkdownRenderContext): string {
  const tokens: string[] = [];
  const hold = (html: string) => {
    const idx = tokens.length;
    tokens.push(html);
    return `@@TOK${idx}@@`;
  };

  let s = raw;

  s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, expr: string) => hold(renderDisplayMathBlock(expr)));

  s = s.replace(/(?<!\\)\$(?!\s)([^$\n]+?)(?<!\s)\$/g, (_, expr: string) =>
    hold(renderInlineMathSpan(expr))
  );

  s = s.replace(/!\[\[([^\]]+)\]\]/g, (_, spec: string) => hold(buildFigureData(spec, ctx).html));

  s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt: string, pathRaw: string) =>
    hold(buildFigureData(pathRaw.split(/\s+/)[0] ?? "", ctx, alt).html)
  );

  s = s.replace(/\x60([^\x60]+)\x60/g, (_, code: string) =>
    hold(
      `<code class="rounded px-1.5 py-0.5 text-[0.88em]" style="background-color:var(--dr-surface-soft);">${escapeHtml(code)}</code>`
    )
  );

  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (_, label: string, url: string) =>
    hold(
      `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2 hover:opacity-80" style="color:var(--dr-forest);">${escapeHtml(label)}</a>`
    )
  );

  s = s.replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2");
  s = s.replace(/\[\[([^\]]+)\]\]/g, "$1");

  s = escapeHtml(s);

  s = s.replace(/\[\^([^\]]+)\]/g, (_, id: string) =>
    `<sup class="dr-fn-ref dr-footnote-ref" data-fn="${escapeHtml(id)}" role="button" tabindex="0" aria-label="Catatan kaki ${escapeHtml(id)}">[${escapeHtml(id)}]</sup>`
  );

  s = s.replace(/(?<!\*)\*\*\*([^*\n]+)\*\*\*(?!\*)/g, "<strong><em>$1</em></strong>");
  s = s.replace(/\*\*([^\n]+?)\*\*(?!\*)/g, "<strong>$1</strong>");
  s = s.replace(/__([^\n]+?)__(?!_)/g, "<strong>$1</strong>");
  s = s.replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "<em>$1</em>");
  s = s.replace(/(?<![A-Za-z0-9_])_([^_\n]+)_(?![A-Za-z0-9_])/g, "<em>$1</em>");
  s = s.replace(/~~([^~]+)~~/g, "<del>$1</del>");

  return replaceBrotyKaomoji(s.replace(/@@TOK(\d+)@@/g, (_, idx) => tokens[Number(idx)] ?? ""));
}

function isTableSeparator(line: string): boolean {
  return /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?$/.test(line.trim());
}

function computeTableColWidths(
  headers: string[],
  rows: string[][]
): { widths: number[]; compactCols: boolean[] } {
  const n = headers.length;
  if (n <= 1) return { widths: [100], compactCols: [false] };

  const stripMd = (s: string) =>
    s
      .replace(/\[\^[^\]]+\]/g, "")
      .replace(/\$\$?([^$]+)\$\$?/g, "$1")
      .replace(/\\(?:text|mathrm|mathbf|textit)\{([^}]*)\}/g, "$1")
      .replace(/\\[a-zA-Z]+/g, " ")
      .replace(/[*_\x60~{}]/g, "")
      .replace(/\s+/g, " ")
      .trim();

  const scores: number[] = [];
  const minPcts: number[] = [];
  const compactCols: boolean[] = [];
  const maxMinCap = Math.min(24, Math.floor(78 / n));

  for (let c = 0; c < n; c++) {
    const hText = stripMd(headers[c] ?? "");
    const hWords = hText.split(/[\s/\-—–]+/).filter(Boolean);
    const maxHWord = hWords.reduce((m, w) => Math.max(m, w.length), 0);

    const cellTexts = rows.map((r) => stripMd(r[c] ?? ""));
    const lens = cellTexts.map((t) => t.length);
    const maxCell = lens.reduce((m, v) => Math.max(m, v), 0);
    const avgCell = lens.length > 0 ? lens.reduce((a, b) => a + b, 0) / lens.length : 0;

    // Kolom dengan teks lebih panjang otomatis mendapat porsi persentase lebih besar
    const effectiveLen = Math.max(hText.length * 0.8, avgCell * 0.65 + maxCell * 0.35, 6);
    scores.push(Math.pow(effectiveLen, 0.78));

    // Lebar minimum agar kata terpanjang pada header tidak terpotong di tengah
    const neededPx = Math.max(maxHWord * 8.2 + 28, 72);
    const minPct = Math.min(maxMinCap, Math.max(11, Math.ceil((neededPx / 680) * 100)));
    minPcts.push(minPct);

    // Hanya kolom benar-benar ringkas (mis. "≈ 14 L", "UGT") yang diberi nowrap
    compactCols.push(maxCell > 0 && maxCell <= 11 && hText.length <= 16);
  }

  const maxPct = n === 2 ? 72 : n === 3 ? 62 : 52;
  const widths = new Array<number>(n).fill(0);
  const fixed = new Array<boolean>(n).fill(false);

  for (let iter = 0; iter < n + 2; iter++) {
    let used = 0;
    let freeWeight = 0;
    for (let c = 0; c < n; c++) {
      if (fixed[c]) used += widths[c];
      else freeWeight += scores[c];
    }
    const remaining = Math.max(0, 100 - used);
    if (freeWeight <= 0) break;

    let changed = false;
    for (let c = 0; c < n; c++) {
      if (fixed[c]) continue;
      const share = (scores[c] / freeWeight) * remaining;
      if (share < minPcts[c]) {
        widths[c] = minPcts[c];
        fixed[c] = true;
        changed = true;
      } else if (share > maxPct) {
        widths[c] = maxPct;
        fixed[c] = true;
        changed = true;
      } else {
        widths[c] = share;
      }
    }
    if (!changed) break;
  }

  const rounded = widths.map((w) => Math.round(w * 10) / 10);
  const sum = rounded.reduce((a, b) => a + b, 0);
  const widestIdx = rounded.reduce((best, v, idx) => (v > rounded[best] ? idx : best), 0);
  rounded[widestIdx] = Math.round((rounded[widestIdx] + (100 - sum)) * 10) / 10;

  return { widths: rounded, compactCols };
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
}

function extractFootnotes(body: string): {
  cleanedBody: string;
  footnotes: Array<{ id: string; text: string }>;
} {
  // Pisahkan header Kunci Jawaban yang menempel di akhir baris opsi (mis. "... 2 cm **Kunci Jawaban:**")
  const normalizedBody = body
    .replace(/\r\n/g, "\n")
    .replace(
      /([^\n])\s+(\*{0,2}(?:kunci(?:\s+jawaban)?|answer\s*key)(?:\s*(?:&|dan|\+|\/)\s*(?:pembahasan|penjelasan|rasional))?(?:\s*\([^)]*\))?\*{0,2}\s*:?\*{0,2})\s*(?=\n|$)/gi,
      "$1\n$2\n"
    );
  const lines = normalizedBody.split("\n");
  const keep: string[] = [];
  const footnotes: Array<{ id: string; text: string }> = [];

  let i = 0;
  while (i < lines.length) {
    const defMatch = lines[i].match(/^\[\^([^\]]+)\]:\s*(.+)$/);
    if (defMatch) {
      const id = defMatch[1].trim();
      const parts = [defMatch[2].trim()];
      i++;
      while (i < lines.length && /^(?:\s{2,}|\t)\S/.test(lines[i])) {
        parts.push(lines[i].trim());
        i++;
      }
      footnotes.push({ id, text: parts.join(" ") });
      continue;
    }
    keep.push(lines[i]);
    i++;
  }

  return { cleanedBody: keep.join("\n"), footnotes };
}

type RenderBlockKind =
  | "heading"
  | "text"
  | "list"
  | "portrait-img"
  | "landscape-img"
  | "math"
  | "seya"
  | "quote"
  | "table"
  | "code"
  | "hr"
  | "flow";

interface RenderBlock {
  kind: RenderBlockKind;
  html: string;
  colCount?: number;
}

const FLOWABLE_KINDS = new Set<RenderBlockKind>(["text", "list"]);

function plainTextLen(html: string): number {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().length;
}

function wrapSoloPortraitStage(figureHtml: string): string {
  const staged = figureHtml.replace("dr-figure-portrait", "dr-figure-stage");
  return staged.replace(
    "</figure>",
    '<div class="dr-figure-stage-bar"><span>Ilustrasi Materi</span><span>Klik gambar untuk perbesar</span></div></figure>'
  );
}

function isCompactTable(block: RenderBlock | undefined): boolean {
  return Boolean(block && block.kind === "table" && (block.colCount ?? 99) <= 2);
}

function composePortraitSideBySide(blocks: RenderBlock[]): string[] {
  const result: RenderBlock[] = [];
  let i = 0;

  while (i < blocks.length) {
    const cur = blocks[i];

    // 0. Dua gambar berurutan -> sejajarkan 2 kolom 50/50 penuh
    const nextBlock = blocks[i + 1];
    if (
      (cur.kind === "portrait-img" || cur.kind === "landscape-img") &&
      nextBlock &&
      (nextBlock.kind === "portrait-img" || nextBlock.kind === "landscape-img")
    ) {
      result.push({
        kind: "flow",
        html: `<div class="dr-figure-pair">${cur.html}${nextBlock.html}</div>`,
      });
      i += 2;
      continue;
    }

    if (cur.kind !== "portrait-img") {
      result.push(cur);
      i++;
      continue;
    }

    // 1. Pasangkan dengan 1-2 blok teks/list tepat SESUDAH gambar (budget karakter seimbang)
    const afterText: RenderBlock[] = [];
    let charBudget = 0;
    let j = i + 1;
    while (j < blocks.length && FLOWABLE_KINDS.has(blocks[j].kind) && afterText.length < 2) {
      const nb = blocks[j];
      const nextLen = plainTextLen(nb.html);
      if (afterText.length > 0 && charBudget + nextLen > 560) break;
      afterText.push(nb);
      charBudget += nextLen;
      j++;
      if (nb.kind === "list" && charBudget >= 140) break;
    }

    if (afterText.length > 0) {
      const leadIn: RenderBlock[] = [];
      const prev = result[result.length - 1];
      if (prev && prev.kind === "text" && /:(?:<\/[^>]+>)*\s*<\/p>$/.test(prev.html)) {
        leadIn.push(result.pop()!);
      }
      const copyHtml = [...leadIn, ...afterText].map((b) => b.html).join("\n");
      result.push({
        kind: "flow",
        html: `<div class="dr-portrait-flow"><div class="dr-portrait-copy">${copyHtml}</div>${cur.html}</div>`,
      });
      i = j;
      continue;
    }

    // 2. Pasangkan dengan kartu Kata Seya tepat SEBELUM gambar (seperti Kata Seya Vd + diagram Total Body Water)
    const prevBlock = result[result.length - 1];
    if (prevBlock && prevBlock.kind === "seya") {
      result.pop();
      result.push({
        kind: "flow",
        html: `<div class="dr-portrait-flow dr-portrait-with-seya"><div class="dr-portrait-copy">${prevBlock.html}</div>${cur.html}</div>`,
      });
      i++;
      continue;
    }

    // 3. Pasangkan dengan kartu Kata Seya tepat SESUDAH gambar
    if (nextBlock && nextBlock.kind === "seya") {
      result.push({
        kind: "flow",
        html: `<div class="dr-portrait-flow dr-portrait-with-seya"><div class="dr-portrait-copy">${nextBlock.html}</div>${cur.html}</div>`,
      });
      i += 2;
      continue;
    }

    // 4. Pasangkan dengan 1-2 blok teks/list SEBELUM gambar
    const beforeText: RenderBlock[] = [];
    let beforeChars = 0;
    while (
      result.length > 0 &&
      FLOWABLE_KINDS.has(result[result.length - 1].kind) &&
      beforeText.length < 2
    ) {
      const candidate = result[result.length - 1];
      const candLen = plainTextLen(candidate.html);
      if (beforeText.length > 0 && beforeChars + candLen > 560) break;
      beforeText.unshift(result.pop()!);
      beforeChars += candLen;
    }

    if (beforeText.length > 0) {
      const copyHtml = beforeText.map((b) => b.html).join("\n");
      result.push({
        kind: "flow",
        html: `<div class="dr-portrait-flow"><div class="dr-portrait-copy">${copyHtml}</div>${cur.html}</div>`,
      });
      i++;
      continue;
    }

    // 5. Pasangkan dengan tabel ringkas (<=2 kolom) jika ada di dekatnya
    if (isCompactTable(nextBlock)) {
      result.push({
        kind: "flow",
        html: `<div class="dr-portrait-flow"><div class="dr-portrait-copy">${nextBlock.html}</div>${cur.html}</div>`,
      });
      i += 2;
      continue;
    }

    // 6. Portrait berdiri sendiri -> Full-Width Editorial Figure Stage (rata 100% kiri-kanan)
    result.push({
      kind: "landscape-img",
      html: wrapSoloPortraitStage(cur.html),
    });
    i++;
  }

  return result.map((b) => b.html);
}

function isBlockStartLine(trimmed: string): boolean {
  return (
    trimmed.startsWith(CODE_FENCE) ||
    /^(#{1,6}\s|\$\$|!\[\[|!\[|>|[-*+]\s|\d+[\).]\s|---$|\*\*\*$)/.test(trimmed)
  );
}

export function markdownToHtml(rawMarkdown: string, ctx: MarkdownRenderContext = {}): string {
  const { body } = parseFrontmatter(rawMarkdown);
  if (!body.trim()) return "";

  const { cleanedBody, footnotes } = extractFootnotes(body);
  const lines = cleanedBody.split("\n");
  const blocks: RenderBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed === "$$") {
      const buf: string[] = [];
      i++;
      while (i < lines.length && lines[i].trim() !== "$$") {
        buf.push(lines[i].trim());
        i++;
      }
      i++;
      blocks.push({ kind: "math", html: renderDisplayMathBlock(buf.join(" ")) });
      continue;
    }

    if (trimmed.startsWith("$$") && trimmed.endsWith("$$") && trimmed.length > 4) {
      blocks.push({ kind: "math", html: renderDisplayMathBlock(trimmed.slice(2, -2)) });
      i++;
      continue;
    }

    const standaloneObsImg = trimmed.match(/^!\[\[([^\]]+)\]\]$/);
    if (standaloneObsImg) {
      const fig = buildFigureData(standaloneObsImg[1], ctx);
      blocks.push({
        kind: fig.isPortrait ? "portrait-img" : "landscape-img",
        html: fig.html,
      });
      i++;
      continue;
    }

    const standaloneMdImg = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (standaloneMdImg) {
      const fig = buildFigureData(standaloneMdImg[2].split(/\s+/)[0] ?? "", ctx, standaloneMdImg[1]);
      blocks.push({
        kind: fig.isPortrait ? "portrait-img" : "landscape-img",
        html: fig.html,
      });
      i++;
      continue;
    }

    if (trimmed.startsWith(CODE_FENCE)) {
      const lang = trimmed.slice(CODE_FENCE.length).trim().toLowerCase();
      const buf: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(CODE_FENCE)) {
        buf.push(lines[i]);
        i++;
      }
      i++;
      const codeText = buf.join("\n");
      if (lang === "mermaid") {
        blocks.push({ kind: "code", html: `<div class="mermaid">${escapeHtml(codeText)}</div>` });
      } else {
        blocks.push({
          kind: "code",
          html: `<pre class="my-4 overflow-x-auto rounded-xl border p-4 text-xs" style="border-color:var(--dr-border);background-color:var(--dr-surface-soft);"><code class="language-${escapeHtml(lang || "text")}">${escapeHtml(codeText)}</code></pre>`,
        });
      }
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({
        kind: "hr",
        html: '<hr class="my-8" style="border-color:var(--dr-divider);" />',
      });
      i++;
      continue;
    }

    const hMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (hMatch) {
      const lvl = hMatch[1].length;
      blocks.push({ kind: "heading", html: `<h${lvl}>${formatInline(hMatch[2].trim(), ctx)}</h${lvl}>` });
      i++;
      continue;
    }

    if (trimmed.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes("|") && lines[i].trim() !== "") {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      const { widths, compactCols } = computeTableColWidths(headers, rows);
      const colgroup = `<colgroup>${widths.map((w) => `<col style="width:${w}%" />`).join("")}</colgroup>`;
      const thead = `<thead><tr>${headers.map((h) => `<th>${formatInline(h, ctx)}</th>`).join("")}</tr></thead>`;
      const tbody = `<tbody>${rows
        .map(
          (r) =>
            `<tr>${headers
              .map(
                (_, idx) =>
                  `<td${compactCols[idx] ? ' class="dr-col-compact"' : ""}>${formatInline(r[idx] ?? "", ctx)}</td>`
              )
              .join("")}</tr>`
        )
        .join("")}</tbody>`;
      blocks.push({
        kind: "table",
        colCount: headers.length,
        html: `<div class="dr-table-wrap"><table data-cols="${headers.length}">${colgroup}${thead}${tbody}</table></div>`,
      });
      continue;
    }

    if (trimmed.startsWith(">")) {
      const qLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      const first = qLines[0] ?? "";
      const isCallout = first.startsWith("[!");
      const isSeya = /\[!tip\]|broty|seya/i.test(first);
      const isTldr = /^\[!(?:tldr|summary)\]/i.test(first);
      const isRecall = /^\[!(?:recall|question)\]/i.test(first);
      const isRedFlag = /^\[!(?:redflag|danger|warning)\]/i.test(first);
      const isRelated = /^\[!(?:related|crosslink|lihat-juga)\]/i.test(first);
      const isPlainSeyaHeader =
        !isCallout && /^[*_\s]*(?:kata|catatan)\s+(?:seya|broty)[*_\s:]*$/i.test(first);

      const bodyLines = (isCallout || isPlainSeyaHeader ? qLines.slice(1) : qLines).filter(
        (l) => l.trim().length > 0
      );
      const rawTitle = isCallout
        ? first.replace(/^\[![^\]]+\]\s*/, "").trim()
        : isPlainSeyaHeader
          ? first.replace(/[*_\x60:]/g, "").trim()
          : "";

      if (isTldr) {
        const tldrTitle = rawTitle || "Ringkasan 30 Detik";
        const tldrItems = bodyLines
          .map((l) => {
            const clean = l.replace(/^[-*+]\s+/, "");
            return `<li>${formatInline(clean, ctx)}</li>`;
          })
          .join("");
        blocks.push({
          kind: "quote",
          html: `<aside class="dr-tldr-box" aria-label="${escapeHtml(tldrTitle)}"><p class="dr-callout-kicker">${escapeHtml(tldrTitle)}</p><ul class="dr-tldr-list">${tldrItems}</ul></aside>`,
        });
      } else if (isRecall) {
        const recallTitle = rawTitle || "Active Recall · Coba Tebak Dulu";
        const promptLine = bodyLines[0] ?? "Apa poin klinis utamanya?";
        const answerLines = bodyLines.slice(1);
        const answerHtml = answerLines
          .map((l) => `<p>${formatInline(l.replace(/^[-*+]\s+/, ""), ctx)}</p>`)
          .join("");
        blocks.push({
          kind: "quote",
          html: `<details class="dr-recall-box"><summary class="dr-recall-summary"><span class="dr-callout-kicker">${escapeHtml(recallTitle)}</span><span class="dr-recall-q">${formatInline(promptLine, ctx)}</span><span class="dr-recall-cta">Tap untuk cek jawaban</span></summary><div class="dr-recall-answer">${answerHtml || "<p>Cek kembali poin pada paragraf di atas.</p>"}</div></details>`,
        });
      } else if (isRedFlag) {
        const rfTitle = rawTitle || "Red Flag Klinis";
        const rfHtml = bodyLines
          .map((l) => `<p>${formatInline(l.replace(/^[-*+]\s+/, ""), ctx)}</p>`)
          .join("");
        blocks.push({
          kind: "quote",
          html: `<aside class="dr-redflag-box" role="note" aria-label="${escapeHtml(rfTitle)}"><p class="dr-callout-kicker">${escapeHtml(rfTitle)}</p><div class="dr-redflag-body">${rfHtml}</div></aside>`,
        });
      } else if (isRelated) {
        const relTitle = rawTitle || "Lanjut & Tautan Terkait";
        const relItems = bodyLines
          .map((l) => `<li>${formatInline(l.replace(/^[-*+]\s+/, ""), ctx)}</li>`)
          .join("");
        blocks.push({
          kind: "quote",
          html: `<aside class="dr-related-box" aria-label="${escapeHtml(relTitle)}"><p class="dr-callout-kicker">${escapeHtml(relTitle)}</p><ul class="dr-related-list">${relItems}</ul></aside>`,
        });
      } else if (isSeya) {
        const cleanTitle =
          (rawTitle || "Kata Seya")
            .replace(/broty/gi, "Seya")
            .replace(/꒰\s*\(\s*˶•\s*ᴗ\s*•˶\s*\)\s*꒱/g, "")
            .trim() || "Kata Seya";
        const combinedText = cleanTitle + " " + bodyLines.join(" ");
        const { emo, label } = detectSeyaEmotion(combinedText);

        const seyaParts: string[] = [];
        let listBuf: string[] = [];
        const flushSeyaList = () => {
          if (listBuf.length > 0) {
            seyaParts.push(`<ul class="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed">${listBuf.join("")}</ul>`);
            listBuf = [];
          }
        };
        for (const l of bodyLines) {
          if (/^[-*+]\s+/.test(l)) {
            listBuf.push(`<li>${replaceBrotyKaomoji(formatInline(l.replace(/^[-*+]\s+/, ""), ctx))}</li>`);
          } else {
            flushSeyaList();
            seyaParts.push(`<p class="dr-seya-callout-text">${replaceBrotyKaomoji(formatInline(l, ctx))}</p>`);
          }
        }
        flushSeyaList();

        blocks.push({
          kind: "seya",
          html: `<aside class="dr-seya-callout" aria-label="${escapeHtml(cleanTitle)}"${/red flag|darurat|igd|kontraindikasi|toksik|overdosis|peringatan/i.test(cleanTitle + " " + seyaParts.join("")) ? ' data-safety="1"' : ""}><div class="dr-seya-portrait dr-seya-emo-${emo}" role="img" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}"></div><div class="dr-seya-callout-body"><p class="dr-seya-callout-title">${escapeHtml(cleanTitle)}</p>${seyaParts.join("")}</div></aside>`,
        });
      } else {
        const bodyHtml = bodyLines
          .map((l) => replaceBrotyKaomoji(formatInline(l, ctx)))
          .join("<br />");
        const titleHtml = rawTitle
          ? `<p class="mb-1 text-xs font-bold tracking-wide uppercase">${replaceBrotyKaomoji(escapeHtml(rawTitle))}</p>`
          : "";
        blocks.push({
          kind: "quote",
          html: `<blockquote class="my-5 rounded-xl border-l-4 border-amber-600 bg-amber-500/5 px-5 py-3.5">${titleHtml}<p class="text-sm leading-relaxed">${bodyHtml}</p></blockquote>`,
        });
      }
      continue;
    }

    if (/^(?:[-*+]|\d+[\).])\s+/.test(trimmed)) {
      const listLines: string[] = [];
      const isListLine = (ln: string) => /^(?:[-*+]|\d+[\).])\s+/.test(ln.trim());
      while (i < lines.length) {
        if (isListLine(lines[i])) {
          listLines.push(lines[i]);
          i++;
          continue;
        }
        if (lines[i].trim() === "" && i + 1 < lines.length && isListLine(lines[i + 1])) {
          i++;
          continue;
        }
        break;
      }
      blocks.push({ kind: "list", html: buildNestedListHtml(listLines, ctx) });
      continue;
    }

    const pLines: string[] = [];
    while (i < lines.length && lines[i].trim() !== "" && !isBlockStartLine(lines[i].trim())) {
      pLines.push(lines[i].trim());
      i++;
    }
    blocks.push({ kind: "text", html: `<p>${formatInline(pLines.join(" "), ctx)}</p>` });
  }

  const composed = composePortraitSideBySide(blocks);

  if (footnotes.length > 0) {
    const items = footnotes
      .map(
        (fn) =>
          `<li><span class="font-semibold" style="color:var(--dr-forest);">[${escapeHtml(fn.id)}]</span> ${formatInline(fn.text, ctx)}</li>`
      )
      .join("");
    composed.push(
      `<section class="dr-footnotes"><p class="mb-2 font-bold tracking-wider uppercase">Catatan Kaki &amp; Sumber</p><ul class="space-y-1.5">${items}</ul></section>`
    );
  }

  return composed.join("\n");
}

export function parseServerQuizMarkdown(rawMarkdown: string): ServerQuizQuestion[] {
  const { body } = parseFrontmatter(rawMarkdown);
  if (!body.trim()) return [];

  const lines = body.replace(/\r\n/g, "\n").split("\n");

  const isKeyHeader = (raw: string): boolean => {
    const cleaned = raw
      .trim()
      .replace(/^>+\s*/, "")
      .replace(/^#{1,6}\s*/, "")
      .replace(/[*_\x60~]/g, "")
      .replace(/[:\-—–\s]+$/, "")
      .trim();
    return /^(?:kunci(?:\s+jawaban)?|jawaban|answer\s*key)(?:\s*(?:&|dan|\+|\/)\s*(?:pembahasan|penjelasan|rasional))?(?:\s*\([^)]*\))?$/i.test(
      cleaned
    );
  };

  const keySectionIdx = lines.findIndex((l) => isKeyHeader(l));
  const questionLines = keySectionIdx === -1 ? lines : lines.slice(0, keySectionIdx);
  const keyLines = keySectionIdx === -1 ? [] : lines.slice(keySectionIdx + 1);

  const questions: Array<{
    num: number;
    question: string;
    options: Record<string, string>;
    answer: string;
    explanation?: string;
  }> = [];

  let current: (typeof questions)[number] | null = null;
  let lastOptionKey: string | null = null;

  const pendingLines = [...questionLines];
  for (let idx = 0; idx < pendingLines.length; idx += 1) {
    const rawLine = pendingLines[idx];
    const trimmed = rawLine.trim().replace(/^>+\s*/, "");
    if (!trimmed) continue;

    const clean = trimmed.replace(/^#{1,6}\s*/, "").trim();

    const optMatch = clean.match(
      /^[-*• ]*(?:\*{1,2})?([A-E])(?:\*{1,2})?[\).:](?:\*{1,2})?\s+(.+)$/
    );
    if (optMatch && current) {
      const letter = optMatch[1].toUpperCase();
      let optText = optMatch[2].trim();
      // Jika nomor soal berikutnya (current.num + 1) menempel di akhir opsi D/E, pecah menjadi baris soal baru
      if (letter === "E" || (letter === "D" && Object.keys(current.options).length >= 3)) {
        const nextNum = current.num + 1;
        const inlineNextRe = new RegExp(`\\s+(\\*{0,2}${nextNum}\\*{0,2}[\\).:]\\s+(?=[A-Z“"'(\\d]))`);
        const splitMatch = optText.match(inlineNextRe);
        if (splitMatch && typeof splitMatch.index === "number" && splitMatch.index > 8) {
          const before = optText.slice(0, splitMatch.index).trim();
          const after = optText.slice(splitMatch.index).trim();
          optText = before;
          pendingLines.splice(idx + 1, 0, after);
        }
      }
      current.options[letter] = optText;
      lastOptionKey = letter;
      continue;
    }

    const ansMatch = clean.match(
      /^(?:\*{1,2})?(?:kunci(?:\s+jawaban)?|jawaban|answer)(?:\*{1,2})?\s*[:=-]\s*(?:\*{1,2})?([A-E])\b(.*)$/i
    );
    if (ansMatch && current) {
      current.answer = ansMatch[1].toUpperCase();
      const tail = ansMatch[2].replace(/^[\s*\-—–.:)]+/, "").trim();
      if (tail && !current.explanation) current.explanation = tail;
      lastOptionKey = null;
      continue;
    }

    const expMatch = clean.match(
      /^(?:\*{1,2})?(?:pembahasan|penjelasan|rasional|explanation)(?:\*{1,2})?\s*[:=-]\s*(.+)$/i
    );
    if (expMatch && current) {
      current.explanation = current.explanation
        ? `${current.explanation} ${expMatch[1].trim()}`
        : expMatch[1].trim();
      lastOptionKey = null;
      continue;
    }

    const qMatch = clean.match(
      /^(?:\*{1,2})?(?:Q|Soal\s*)?(\d+)(?:\*{1,2})?[\).:](?:\*{1,2})?\s+(.+)$/i
    );
    if (qMatch && !/^[A-E][\).:]/i.test(clean)) {
      if (current && Object.keys(current.options).length >= 2) {
        questions.push(current);
      }
      current = {
        num: Number(qMatch[1]),
        question: qMatch[2].replace(/^\*{1,2}|\*{1,2}$/g, "").trim(),
        options: {},
        answer: "",
      };
      lastOptionKey = null;
      continue;
    }

    if (current) {
      if (lastOptionKey && Object.keys(current.options).length > 0) {
        current.options[lastOptionKey] = `${current.options[lastOptionKey]} ${clean}`;
      } else if (Object.keys(current.options).length === 0) {
        current.question = `${current.question} ${clean}`;
      }
    }
  }

  if (current && Object.keys(current.options).length >= 2) {
    questions.push(current);
  }

  if (keyLines.length > 0) {
    const byNum = new Map(questions.map((q) => [q.num, q]));
    let activeKeyNum: number | null = null;

    for (const rawLine of keyLines) {
      const trimmed = rawLine.trim().replace(/^>+\s*/, "");
      if (!trimmed) continue;

      if (trimmed.startsWith("|")) {
        const cells = trimmed
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.replace(/[*_\x60]/g, "").trim());
        const numCell = cells[0]?.match(/^(\d+)$/);
        const ansCell = cells[1]?.match(/^([A-E])(?:$|[\s\).:\-–—,;(])/i);
        if (numCell && ansCell) {
          const num = Number(numCell[1]);
          const target = byNum.get(num);
          if (target) {
            target.answer = ansCell[1].toUpperCase();
            if (cells[2]) target.explanation = cells[2];
          }
          activeKeyNum = num;
          continue;
        }
      }

      const cleanedKeyLine = trimmed.replace(/[*_\x60]/g, "");
      const keyMatch = cleanedKeyLine.match(
        /^(?:[-•]\s*)?(?:no\.?\s*|soal\s*)?(\d+)\s*[\).:\-]\s*([A-E])(?=$|[\s\).:\-–—,;(])(.*)$/i
      );
      if (keyMatch) {
        const num = Number(keyMatch[1]);
        const ans = keyMatch[2].toUpperCase();
        const extra = keyMatch[3].replace(/^[\s\-—–.:)]+/, "").trim();
        const target = byNum.get(num);
        if (target) {
          target.answer = ans;
          if (extra) target.explanation = extra;
        }
        activeKeyNum = num;
        continue;
      }

      if (activeKeyNum !== null) {
        const target = byNum.get(activeKeyNum);
        const expText = cleanedKeyLine
          .replace(/^(?:pembahasan|penjelasan|rasional)\s*[:=-]\s*/i, "")
          .trim();
        if (target && expText) {
          target.explanation = target.explanation ? `${target.explanation} ${expText}` : expText;
        }
      }
    }
  }

  return questions.map((q, idx) => ({
    num: Number.isFinite(q.num) && q.num > 0 ? q.num : idx + 1,
    question: q.question,
    options: q.options,
    answer: q.answer,
    explanation: q.explanation,
  }));
}

export function toPublicQuizQuestions(serverQuiz: ServerQuizQuestion[]): PublicQuizQuestion[] {
  return serverQuiz.map((q) => ({
    num: q.num,
    question: q.question,
    options: q.options,
  }));
}
