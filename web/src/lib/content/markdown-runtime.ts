import type { LessonMeta, PublicQuizQuestion, ServerQuizQuestion } from "@/lib/content/obsidian";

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

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatInline(raw: string): string {
  let out = escapeHtml(raw);
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  out = out.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, "<em>$1</em>");
  out = out.replace(/~~([^~]+)~~/g, "<del>$1</del>");
  out = out.replace(
    /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
  );
  out = out.replace(/\[\[([^\]\vert{}]+)\Vert{}([^\]]+)\]\]/g, "$2");
  out = out.replace(/\[\[([^\]]+)\]\]/g, "$1");
  return out;
}

function isTableSeparator(line: string): boolean {
  return /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?$/.test(line.trim());
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
}

export function markdownToHtml(rawMarkdown: string): string {
  const { body } = parseFrontmatter(rawMarkdown);
  if (!body.trim()) return "";

  const lines = body.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code / Mermaid block
    const fenceMatch = trimmed.match(/^```([\w-]*)$/);
    if (fenceMatch) {
      const lang = (fenceMatch[1] || "").toLowerCase();
      const buf: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        buf.push(lines[i]);
        i++;
      }
      i++;
      const codeText = buf.join("\n");
      if (lang === "mermaid") {
        out.push(`<div class="mermaid">${escapeHtml(codeText)}</div>`);
      } else {
        out.push(`<pre><code class="language-${escapeHtml(lang || "text")}">${escapeHtml(codeText)}</code></pre>`);
      }
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      out.push("<hr />");
      i++;
      continue;
    }

    // Heading
    const hMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (hMatch) {
      const lvl = hMatch[1].length;
      out.push(`<h${lvl}>${formatInline(hMatch[2].trim())}</h${lvl}>`);
      i++;
      continue;
    }

    // Table
    if (trimmed.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes("|") && lines[i].trim() !== "") {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      const thead = `<thead><tr>${headers.map((h) => `<th>${formatInline(h)}</th>`).join("")}</tr></thead>`;
      const tbody = `<tbody>${rows
        .map((r) => `<tr>${headers.map((_, idx) => `<td>${formatInline(r[idx] ?? "")}</td>`).join("")}</tr>`)
        .join("")}</tbody>`;
      out.push(`<div class="overflow-x-auto my-4"><table>${thead}${tbody}</table></div>`);
      continue;
    }

    // Blockquote / Obsidian Callout
    if (trimmed.startsWith(">")) {
      const qLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      const calloutMatch = qLines[0]?.match(/^\[!([^\]]+)\]\s*(.*)$/i);
      if (calloutMatch) {
        const kind = calloutMatch[1].trim().toLowerCase();
        const title = calloutMatch[2].trim() || kind.toUpperCase();
        const inner = qLines.slice(1).map((l) => (l ? `<p>${formatInline(l)}</p>` : "")).join("");
        out.push(
          `<blockquote data-callout="${escapeHtml(kind)}"><p><strong>${formatInline(title)}</strong></p>${inner}</blockquote>`
        );
      } else {
        const inner = qLines.map((l) => (l ? `<p>${formatInline(l)}</p>` : "")).join("");
        out.push(`<blockquote>${inner}</blockquote>`);
      }
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(`<li>${formatInline(lines[i].trim().replace(/^[-*+]\s+/, ""))}</li>`);
        i++;
      }
      out.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+[\).]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[\).]\s+/.test(lines[i])) {
        items.push(`<li>${formatInline(lines[i].trim().replace(/^\d+[\).]\s+/, ""))}</li>`);
        i++;
      }
      out.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    // Paragraph
    const pLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,6}\s|```|>|[-*+]\s|\d+[\).]\s|---$|\*\*\*$)/.test(lines[i].trim())
    ) {
      pLines.push(lines[i].trim());
      i++;
    }
    out.push(`<p>${formatInline(pLines.join(" "))}</p>`);
  }

  return out.join("\n");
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
      .replace(/[*_`~]/g, "")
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

  for (const rawLine of questionLines) {
    const trimmed = rawLine.trim().replace(/^>+\s*/, "");
    if (!trimmed) continue;

    const clean = trimmed.replace(/^#{1,6}\s*/, "").trim();

    const optMatch = clean.match(
      /^[-*• ]*(?:\*{1,2})?([A-E])(?:\*{1,2})?[\).:](?:\*{1,2})?\s+(.+)$/
    );
    if (optMatch && current) {
      const letter = optMatch[1].toUpperCase();
      current.options[letter] = optMatch[2].trim();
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

      // Format tabel: | 1 | C | Pembahasan |
      if (trimmed.startsWith("|")) {
        const cells = trimmed
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.replace(/[*_`]/g, "").trim());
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

      // Format daftar bernomor: 1. C / **1. C** / - 1. C — Pembahasan
      const cleanedKeyLine = trimmed.replace(/[*_`]/g, "");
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
