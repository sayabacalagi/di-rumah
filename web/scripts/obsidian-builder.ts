/* eslint-disable @typescript-eslint/no-unused-vars */
import fs from "node:fs";
import path from "node:path";

const CONTENT_ROOT = path.resolve(process.cwd(), "..");
const IGNORE_DIRS = new Set([
  ".git",
  ".obsidian",
  ".backup_images_orig",
  ".notebook_bundle",
  "scripts",
  "assets",
  "public",
  "node_modules",
  "__pycache__",
  "MEDIA",
  "web",
  "supabase",
  "docs",
]);
const IMAGE_EXTS = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg"]);

export interface ServerQuizQuestion {
  num: number;
  question: string;
  options: Record<string, string>;
  answer: string;
  explanation?: string;
}

export interface PublicQuizQuestion {
  num: number;
  question: string;
  options: Record<string, string>;
}

export interface LessonMeta {
  title: string;
  authors: string;
  updated: string;
  quiz?: string;
  sectionEditors?: string;
}

export interface LessonItem {
  systemSlug: string;
  systemName: string;
  slug: string;
  fullSlug: string;
  stem: string;
  title: string;
  group: string;
  meta: LessonMeta;
  html: string;
  questionCount: number;
}

export interface OrganSystem {
  slug: string;
  name: string;
  lessons: LessonItem[];
  landingHtml: string | null;
}


function cleanDisplayTitle(rawTitle: string): string {
  return rawTitle
    .replace(/^(?:Pemeriksaan Khusus Sistem|Pemeriksaan Fisik|OSCE|MATERI)\s*\/\s*/i, "")
    .replace(/\bAssesment\b/gi, "Assessment")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function normalizeOsceGroup(rawGroup: string, titleOrStem: string): string {
  const probe = `${rawGroup} ${titleOrStem}`.toLowerCase();
  if (/anamnesis|rps|rpd|rpk|komunikasi|spikes|anc|obstetric|geriatri|pediatri|anak/.test(probe)) {
    return "Anamnesis";
  }
  if (/pemeriksaan fisik|tanda vital|ttv|jantung|paru|abdomen|neurolog|mata|eyes|muskuloskeletal/.test(probe)) {
    return "Pemeriksaan Fisik";
  }
  if (/interpretasi|penunjang|ekg|ecg|x-ray|toraks|cxr|laboratorium|elektrolit|agd|hematologi|lipid|ginjal|hati/.test(probe)) {
    return "Pemeriksaan Penunjang";
  }
  if (/prosedur|keterampilan|resusitasi|bls|acls|rjp|kateter|infus|jahit|suturing|resep|koas|outpatient/.test(probe)) {
    return "Keterampilan Klinis";
  }
  return cleanDisplayTitle(rawGroup || "Keterampilan Klinis");
}

function normalizeFarmakologiLabel(raw: string): string {
  return raw
    .replace(/Antibiotik,\s*Antiviral,\s*Antiviral,\s*Antinematodalm/gi, "Antiinfeksi & Antimikroba")
    .replace(/β-lactams\s*\(Beta-lactams,\s*Bacterial Cell Wall synth\)?/gi, "Beta-Laktam (Penisilin, Sefalosporin, Karbapenem)")
    .replace(/Bacterial Cell Wall synth$/i, "Bacterial Cell Wall Synthesis")
    .replace(/\bAgonis\b/g, "Agonist")
    .replace(/\bAssesment\b/gi, "Assessment")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function normalizePenelitianGroup(rawGroup: string): string {
  const cleaned = rawGroup
    .replace(/^\.\.\/OSCE\/Evidence-based Medicine\/?/i, "Evidence-based Medicine / ")
    .replace(/\/\s*$/, "")
    .replace(/\s*\/\s*$/, "")
    .trim();
  if (cleaned === "Evidence-based Medicine /" || cleaned === "") {
    return "Evidence-based Medicine";
  }
  return cleaned.replace(/\s+\/\s+/g, " / ");
}

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "item"
  );
}

function normImgKey(name: string): string {
  return name.trim().toLowerCase().replace(/[\s_-]+/g, " ").trim();
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildImageMap(): Map<string, string> {
  const map = new Map<string, string>();
  const imgDir = path.join(process.cwd(), "public", "images");
  if (!fs.existsSync(imgDir)) return map;

  for (const file of fs.readdirSync(imgDir)) {
    const ext = path.extname(file).toLowerCase();
    if (!IMAGE_EXTS.has(ext)) continue;
    const stem = path.basename(file, ext);
    const url = `/images/${file}`;
    map.set(file.toLowerCase(), url);
    map.set(stem.toLowerCase(), url);
    map.set(normImgKey(file), url);
    map.set(normImgKey(stem), url);
  }
  return map;
}


function normalizeMarkdownTablesAndMath(md: string): string {
  const lines = md.split(/\r?\n/);
  const out: string[] = [];
  let inFence = false;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      out.push(line);
      i += 1;
      continue;
    }
    if (inFence) {
      out.push(line);
      i += 1;
      continue;
    }

    const trimmed = line.trim();
    const isPipeLine = trimmed.startsWith("|") && trimmed.endsWith("|");
    const cells = isPipeLine ? trimmed.slice(1, -1).split("|") : [];

    // Jika baris pipe hanya punya 1 sel (bukan tabel multi-kolom), ubah menjadi blockquote bersih
    if (isPipeLine && cells.length === 1) {
      const group: string[] = [];
      while (i < lines.length) {
        const cur = lines[i].trim();
        if (!cur.startsWith("|") || !cur.endsWith("|")) break;
        const curCells = cur.slice(1, -1).split("|");
        if (curCells.length !== 1) break;
        if (!/^[:\-\s]+$/.test(curCells[0].trim())) {
          group.push(curCells[0].trim());
        }
        i += 1;
      }
      if (group.length > 0) {
        out.push(group.map((g) => `> ${g}`).join("\n>\n"));
      }
      continue;
    }

    // Rapikan tanda '$' ganjil di satu baris agar tidak bocor ke baris berikutnya
    const unescapedDollars = (line.match(/(?<!\\)\$/g) ?? []).length;
    let fixedLine = line;
    if (unescapedDollars % 2 === 1) {
      fixedLine = `${line}$`;
    }
    // Rapikan spasi/koma aneh sebelum tanda $ penutup atau setelah tanda $ pembuka
    fixedLine = fixedLine.replace(/,\s*\$/g, "$");

    out.push(fixedLine);
    i += 1;
  }

  return out.join("\n");
}

function parseFrontmatter(raw: string): { meta: Record<string, string | string[]>; body: string } {
  const meta: Record<string, string | string[]> = {};
  let body = raw;

  if (raw.startsWith("---\n") || raw.startsWith("---\r\n")) {
    const normalized = raw.replace(/\r\n/g, "\n");
    const splitIdx = normalized.indexOf("\n---\n", 4);
    if (splitIdx !== -1) {
      const fmLines = normalized.slice(4, splitIdx).split("\n");
      body = normalized.slice(splitIdx + 5);
      let currKey: string | null = null;

      for (const line of fmLines) {
        if (/^\s*-\s+/.test(line) && currKey) {
          const val = line.replace(/^\s*-\s+/, "").trim().replace(/^["']|["']$/g, "");
          const existing = meta[currKey];
          if (Array.isArray(existing)) {
            existing.push(val);
          } else {
            meta[currKey] = [val];
          }
        } else if (line.includes(":")) {
          const idx = line.indexOf(":");
          const k = line.slice(0, idx).trim();
          const v = line.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
          currKey = k;
          meta[k] = v ? v : [];
        }
      }
    }
  }
  return { meta, body: normalizeMarkdownTablesAndMath(body) };
}

function resolveImage(rawTarget: string, imgMap: Map<string, string>): string | null {
  const base = path.basename(rawTarget);
  const ext = path.extname(base);
  const stem = ext ? path.basename(base, ext) : base;
  for (const k of [base.toLowerCase(), stem.toLowerCase(), normImgKey(base), normImgKey(stem)]) {
    const found = imgMap.get(k);
    if (found) return found;
  }
  return null;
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

function formatInline(raw: string, imgMap: Map<string, string>): string {
  const imgTokens: string[] = [];
  const linkTokens: string[] = [];

  let text = raw.replace(/!\[\[([^\]]+)\]\]/g, (_, inner: string) => {
    const target = inner.split("|")[0].trim();
    const src = resolveImage(target, imgMap);
    if (!src) return "";
    const alt = escapeHtml(path.basename(target, path.extname(target)));
    const idx = imgTokens.length;
    imgTokens.push(
      `<figure class="my-4"><img src="${src}" alt="${alt}" loading="lazy" decoding="async" class="max-w-full rounded-xl border border-black/10" /></figure>`
    );
    return `@@IMG${idx}@@`;
  });

  text = text.replace(/\[\[([^\]]+)\]\]/g, (_, inner: string) => {
    const target = inner.split("|")[0].trim();
    const src = resolveImage(target, imgMap);
    if (src) {
      const alt = escapeHtml(path.basename(target, path.extname(target)));
      const idx = imgTokens.length;
      imgTokens.push(
        `<figure class="my-4"><img src="${src}" alt="${alt}" loading="lazy" decoding="async" class="max-w-full rounded-xl border border-black/10" /></figure>`
      );
      return `@@IMG${idx}@@`;
    }
    const label = inner.split("|").pop()?.trim() ?? target;
    return `<strong>${escapeHtml(label)}</strong>`;
  });

  // Gambar Markdown standar ![alt](path) dari catatan eks-Notion
  text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, altRaw: string, rawPath: string) => {
    const cleaned = decodeURIComponent(rawPath.split(" ")[0].trim());
    if (/^https?:\/\//i.test(cleaned)) {
      const idx = imgTokens.length;
      imgTokens.push(
        `<figure class="my-4"><img src="${escapeHtml(cleaned)}" alt="${escapeHtml(altRaw || "Ilustrasi")}" loading="lazy" decoding="async" class="max-w-full rounded-xl border border-black/10" /></figure>`
      );
      return `@@IMG${idx}@@`;
    }
    const src = resolveImage(cleaned, imgMap);
    if (!src) return altRaw ? escapeHtml(altRaw) : "";
    const alt = escapeHtml(altRaw || path.basename(cleaned, path.extname(cleaned)));
    const idx = imgTokens.length;
    imgTokens.push(
      `<figure class="my-4"><img src="${src}" alt="${alt}" loading="lazy" decoding="async" class="max-w-full rounded-xl border border-black/10" /></figure>`
    );
    return `@@IMG${idx}@@`;
  });

  // Tautan Markdown standar [label](url)
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, labelRaw: string, urlRaw: string) => {
    const href = urlRaw.trim();
    const label = labelRaw.replace(/\s+[0-9a-f]{32}$/i, "").trim() || labelRaw;
    if (/^https?:\/\//i.test(href)) {
      const idx = linkTokens.length;
      linkTokens.push(
        `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" class="underline decoration-[var(--dr-forest)] underline-offset-2 hover:opacity-80">${escapeHtml(label)}</a>`
      );
      return `@@LNK${idx}@@`;
    }
    return `**${label}**`;
  });

  text = escapeHtml(text);
  text = text.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/\*(.+?)\*/g, "<em>$1</em>");
  text = text.replace(/`([^`]+)`/g, '<code class="rounded bg-black/5 px-1.5 py-0.5 text-[0.88em]">$1</code>');
  text = text.replace(/==(.+?)==/g, '<mark class="rounded bg-amber-200/60 px-1">$1</mark>');
  text = text.replace(/\[\^([^\]]+)\]/g, (_, id: string) => {
    const clean = id.trim();
    const safeId = clean.replace(/[^a-zA-Z0-9_-]/g, "");
    return `<sup class="dr-cite"><a href="#fn-${safeId}">${clean}</a></sup>`;
  });

  imgTokens.forEach((htmlTag, idx) => {
    text = text.replace(`@@IMG${idx}@@`, htmlTag);
  });
  linkTokens.forEach((htmlTag, idx) => {
    text = text.replace(`@@LNK${idx}@@`, htmlTag);
  });

  text = text.replace(/@@BR@@/g, "<br />");
  return replaceBrotyKaomoji(text);
}

function renderMermaidBlock(rawBlock: string): string {
  const cleanLines = rawBlock
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !/^(flowchart|graph)\s+(TD|TB|LR|RL|BT)\b/i.test(l));

  const steps: { from: string; edge?: string; to: string }[] = [];
  const labelMap = new Map<string, string>();

  const extractNode = (token: string): { id: string; label: string } => {
    const t = token.trim();
    const m = t.match(/^([A-Za-z0-9_-]+)\s*(?:\[([^\]]+)\]|\(([^)]+)\)|\{([^}]+)\}|"([^"]+)")$/);
    if (m) {
      const id = m[1];
      const lbl = (m[2] || m[3] || m[4] || m[5] || id).trim();
      labelMap.set(id, lbl);
      return { id, label: lbl };
    }
    const idOnly = t.replace(/[^A-Za-z0-9_-]/g, "");
    return { id: idOnly || t, label: labelMap.get(idOnly) || t };
  };

  for (const line of cleanLines) {
    const edgeMatch = line.match(/^(.+?)\s*(?:--\s*\|([^|]+)\|\s*-->|--+>|-\.->|---+)\s*(.+)$/);
    if (edgeMatch) {
      const a = extractNode(edgeMatch[1]);
      const edge = edgeMatch[2]?.trim();
      const b = extractNode(edgeMatch[3]);
      steps.push({ from: a.label, edge, to: b.label });
    } else {
      extractNode(line);
    }
  }

  if (steps.length > 0) {
    const itemsHtml = steps
      .map(
        (st, idx) =>
          `<li class="flex flex-wrap items-center gap-2 rounded-lg border border-black/10 bg-black/[0.02] px-3 py-2 text-xs"><span class="font-semibold text-[var(--dr-forest)]">${idx + 1}.</span><span class="font-medium">${escapeHtml(st.from)}</span>${st.edge ? `<span class="rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-medium text-amber-900">${escapeHtml(st.edge)}</span>` : ""}<span aria-hidden="true">→</span><span class="font-medium">${escapeHtml(st.to)}</span></li>`
      )
      .join("");
    return `<div class="dr-mermaid-wrap my-5 rounded-xl border border-black/10 bg-black/[0.015] p-4"><p class="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[var(--dr-muted)]">Alur Diagram Klinis</p><ol class="space-y-1.5">${itemsHtml}</ol></div>`;
  }

  return `<div class="dr-mermaid-wrap my-5 rounded-xl border border-black/10 bg-black/[0.015] p-4"><p class="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--dr-muted)]">Diagram</p><pre class="overflow-x-auto text-xs leading-relaxed"><code>${escapeHtml(rawBlock.trim())}</code></pre></div>`;
}

function normalizeBrokenNotionTables(md: string): string {
  // inlineTableSplit: pecah baris tabel Notion yang seluruh barisnya menempel dalam 1 baris
  const preExpanded = md
    .replace(/\r\n/g, "\n")
    .replace(/\|\s*\|\s*(?=(?:[-:]{2,}\s*\|)+)/g, "|\n| ")
    .replace(/((?:\|\s*[-:]{2,}\s*)+\|)\s*\|/g, "$1\n|");
  const rawLines = preExpanded.split("\n");
  const out: string[] = [];
  let i = 0;

  while (i < rawLines.length) {
    const trimmed = rawLines[i].trim();
    // Deteksi baris tabel yang terbuka dengan '|' tetapi belum ditutup '|' (sel multi-baris Notion)
    if (trimmed.startsWith("|") && !trimmed.endsWith("|")) {
      const buf = [trimmed];
      let j = i + 1;
      let closed = false;
      while (j < rawLines.length && j - i <= 50) {
        const nxt = rawLines[j].trim();
        if (/^(#{1,4}\s|```|---+$)/.test(nxt)) break;
        if (!nxt) {
          j++;
          continue;
        }
        buf.push(nxt);
        if (nxt.endsWith("|")) {
          closed = true;
          j++;
          break;
        }
        j++;
      }
      if (closed) {
        out.push(buf.join(" @@BR@@ "));
        i = j;
        continue;
      }
    }
    out.push(rawLines[i]);
    i++;
  }
  return out.join("\n");
}

function renderYoutubeEmbeds(html: string): string {
  return html.replace(
    /<p[^>]*>\s*\[YOUTUBE:([A-Za-z0-9_-]{6,20})(?:\?start=(\d+))?\]\s*<\/p>/g,
    (_m, id: string, start?: string) => {
      const qs = start ? `?start=${start}` : "";
      return `<div class="dr-video-embed"><iframe src="https://www.youtube-nocookie.com/embed/${id}${qs}" title="Video Referensi YouTube" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>`;
    }
  );
}

function mdToHtml(md: string, imgMap: Map<string, string>): string {
  return renderYoutubeEmbeds(mdToHtmlCore(md, imgMap));
}

function mdToHtmlCore(md: string, imgMap: Map<string, string>): string {
  const lines = normalizeBrokenNotionTables(md).split("\n");
  const out: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const stripped = lines[i].trim();
    if (!stripped) {
      i++;
      continue;
    }

    if (/^```mermaid\b/i.test(stripped)) {
      i++;
      const mLines: string[] = [];
      while (i < lines.length && !/^```\s*$/.test(lines[i].trim())) {
        mLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      out.push(renderMermaidBlock(mLines.join("\n")));
      continue;
    }

    if (/^---+$/.test(stripped)) {
      out.push('<hr class="my-6 border-black/10" />');
      i++;
      continue;
    }

    const hm = stripped.match(/^(#{1,4})\s+(.+)$/);
    if (hm) {
      const level = hm[1].length;
      const cls =
        level === 1
          ? "font-editorial text-2xl mt-6 mb-3"
          : level === 2
            ? "font-editorial text-xl mt-6 mb-2 border-b border-black/10 pb-1"
            : "font-semibold text-base mt-4 mb-1.5";
      out.push(`<h${level} class="${cls}">${formatInline(hm[2], imgMap)}</h${level}>`);
      i++;
      continue;
    }

    if (stripped.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      const first = quoteLines[0] ?? "";
      const isBroty = /\[!tip\]|broty|seya/i.test(first);
      const firstTagMatch = first.match(/^\[!([a-z0-9_-]+)\]/i);
      const calloutType = firstTagMatch ? firstTagMatch[1].toLowerCase() : "";
      const rawTitle = first.startsWith("[!") ? first.replace(/^\[![^\]]+\]\s*/, "").trim() : "";
      const bodyLines = first.startsWith("[!") ? quoteLines.slice(1) : quoteLines;
      const title = rawTitle || "Catatan Seya";

      if (calloutType === "tldr" || calloutType === "summary") {
        const tldrTitle = rawTitle || "Ringkasan 30 Detik";
        const items = bodyLines
          .filter((l) => l.trim().length > 0)
          .map((l) => `<li>${formatInline(l.replace(/^[-*+]\s+/, ""), imgMap)}</li>`)
          .join("");
        out.push(
          `<aside class="dr-tldr-box" aria-label="${escapeHtml(tldrTitle)}"><p class="dr-callout-kicker">${escapeHtml(tldrTitle)}</p><ul class="dr-tldr-list">${items}</ul></aside>`
        );
        continue;
      }

      if (calloutType === "recall" || calloutType === "question") {
        const recallTitle = rawTitle || "Active Recall · Coba Tebak Dulu";
        const nonEmpty = bodyLines.filter((l) => l.trim().length > 0);
        const qLine = nonEmpty[0] ?? "Apa poin klinis utamanya?";
        const ansHtml = nonEmpty
          .slice(1)
          .map((l) => `<p>${formatInline(l.replace(/^[-*+]\s+/, ""), imgMap)}</p>`)
          .join("");
        out.push(
          `<details class="dr-recall-box"><summary class="dr-recall-summary"><span class="dr-callout-kicker">${escapeHtml(recallTitle)}</span><span class="dr-recall-q">${formatInline(qLine, imgMap)}</span><span class="dr-recall-cta">Tap untuk cek jawaban</span></summary><div class="dr-recall-answer">${ansHtml || "<p>Cek kembali poin pada paragraf di atas.</p>"}</div></details>`
        );
        continue;
      }

      if (calloutType === "redflag" || calloutType === "danger" || calloutType === "warning") {
        const rfTitle = rawTitle || "Red Flag Klinis";
        const rfHtml = bodyLines
          .filter((l) => l.trim().length > 0)
          .map((l) => `<p>${formatInline(l.replace(/^[-*+]\s+/, ""), imgMap)}</p>`)
          .join("");
        out.push(
          `<aside class="dr-redflag-box" role="note" aria-label="${escapeHtml(rfTitle)}"><p class="dr-callout-kicker">${escapeHtml(rfTitle)}</p><div class="dr-redflag-body">${rfHtml}</div></aside>`
        );
        continue;
      }

      if (calloutType === "related" || calloutType === "crosslink" || calloutType === "lihat-juga") {
        const relTitle = rawTitle || "Lanjut & Tautan Terkait";
        const items = bodyLines
          .filter((l) => l.trim().length > 0)
          .map((l) => `<li>${formatInline(l.replace(/^[-*+]\s+/, ""), imgMap)}</li>`)
          .join("");
        out.push(
          `<aside class="dr-related-box" aria-label="${escapeHtml(relTitle)}"><p class="dr-callout-kicker">${escapeHtml(relTitle)}</p><ul class="dr-related-list">${items}</ul></aside>`
        );
        continue;
      }
      if (isBroty) {
        const cleanTitle = (title || "Kata Seya")
          .replace(/broty/gi, "Seya")
          .replace(/꒰\s*\(\s*˶•\s*ᴗ\s*•˶\s*\)\s*꒱/g, "")
          .trim() || "Kata Seya";
        const combinedText = cleanTitle + " " + bodyLines.join(" ");
        const { emo, label } = detectSeyaEmotion(combinedText);
        out.push(
          `<aside class="dr-seya-callout" aria-label="${escapeHtml(cleanTitle)}"><div class="dr-seya-portrait dr-seya-emo-${emo}" role="img" aria-label="${label}" title="${label}"></div><div class="dr-seya-callout-body"><p class="dr-seya-callout-title">${escapeHtml(cleanTitle)}</p><p class="dr-seya-callout-text">${bodyLines.map((l) => formatInline(l, imgMap)).join("<br />")}</p></div></aside>`
        );
      } else {
        out.push(
          `<blockquote class="my-4 rounded-xl border-l-4 border-amber-600 bg-amber-500/5 px-4 py-3">${title ? `<p class="mb-1 text-xs font-bold uppercase tracking-wide">${replaceBrotyKaomoji(escapeHtml(title))}</p>` : ""}<p class="dr-justify text-sm leading-relaxed">${bodyLines.map((l) => formatInline(l, imgMap)).join("<br />")}</p></blockquote>`
        );
      }
      continue;
    }

    if (
      stripped.includes("|") &&
      i + 1 < lines.length &&
      /^\|(?:\s*:?-{2,}:?\s*\|)+$/.test(lines[i + 1].trim())
    ) {
      const headers = stripped
        .replace(/^\||\|$/g, "")
        .split("|")
        .map((c) => c.trim());
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes("|")) {
        rows.push(
          lines[i]
            .trim()
            .replace(/^\||\|$/g, "")
            .split("|")
            .map((c) => c.trim())
        );
        i++;
      }
      const colTypes = headers.map((h) => {
        const clean = h.replace(/\./g, "").trim().toLowerCase();
        if (clean === "no" || clean === "#") return "no";
        if (/^(skdi|tingkat|level|skor|nilai|kompetensi|jumlah)$/.test(clean)) return "num";
        return "text";
      });
      const thead = headers
        .map((h, idx) => {
          const normalized = h.replace(/\bSKDI\./gi, "SKDI").trim();
          const cls =
            colTypes[idx] === "no"
              ? "dr-col-no"
              : colTypes[idx] === "num"
                ? "dr-col-num"
                : "";
          return `<th scope="col"${cls ? ` class="${cls}"` : ""}>${formatInline(normalized, imgMap)}</th>`;
        })
        .join("");
      const tbody = rows
        .map((r) => {
          const cells = r
            .map((c, idx) => {
              const cls =
                colTypes[idx] === "no"
                  ? "dr-col-no"
                  : colTypes[idx] === "num"
                    ? "dr-col-num"
                    : "";
              return `<td${cls ? ` class="${cls}"` : ""}>${formatInline(c, imgMap)}</td>`;
            })
            .join("");
          return `<tr>${cells}</tr>`;
        })
        .join("");
      out.push(
        `<div class="dr-table-wrap my-6"><table class="dr-skdi-table"><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table></div>`
      );
      continue;
    }

    if (/^[-*]\s+/.test(stripped)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(`<li>${formatInline(lines[i].replace(/^\s*[-*]\s+/, ""), imgMap)}</li>`);
        i++;
      }
      out.push(`<ul class="my-3 list-disc space-y-1 pl-5 text-sm leading-relaxed">${items.join("")}</ul>`);
      continue;
    }

    if (/^\d+\.\s+/.test(stripped)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(`<li>${formatInline(lines[i].replace(/^\s*\d+\.\s+/, ""), imgMap)}</li>`);
        i++;
      }
      out.push(`<ol class="my-3 list-decimal space-y-1 pl-5 text-sm leading-relaxed">${items.join("")}</ol>`);
      continue;
    }

    if (/^\[\^([^\]]+)\]:\s*/.test(stripped)) {
      const fnItems: string[] = [];
      while (i < lines.length && /^\[\^([^\]]+)\]:\s*/.test(lines[i].trim())) {
        const m = lines[i].trim().match(/^\[\^([^\]]+)\]:\s*(.*)$/);
        if (m) {
          const rawId = m[1].trim();
          const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
          fnItems.push(
            `<li id="fn-${safeId}" class="flex gap-2"><span class="dr-fn-label">${escapeHtml(rawId)}.</span><span>${formatInline(m[2], imgMap)}</span></li>`
          );
        }
        i++;
      }
      out.push(`<ol class="dr-footnotes my-4 space-y-1.5 border-t border-black/10 pt-3 text-xs leading-relaxed">${fnItems.join("")}</ol>`);
      continue;
    }

    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s|>|---+|\s*[-*]\s+|\s*\d+\.\s+|\[\^[^\]]+\]:)/.test(lines[i].trim())
    ) {
      para.push(lines[i].trim());
      i++;
    }
    const renderedPara = formatInline(para.join(" "), imgMap).trim();
    if (renderedPara) out.push(`<p class="my-3 text-sm leading-relaxed">${renderedPara}</p>`);
  }

  return out.join("\n");
}

interface ParsedQuizFile {
  stem: string;
  intro: string;
  questions: ServerQuizQuestion[];
}

function extractPlainSummaryPoints(body: string): string[] {
  const cleaned = body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/^#+\s+.*$/gm, " ")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^[-*+]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return [];
  return cleaned
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25 && s.length <= 240);
}

function buildLessonQuizFallback(
  _title: string,
  _systemName: string,
  _body: string
): ServerQuizQuestion[] {
  return [];
}

function parseQuizFile(filePath: string, imgMap: Map<string, string>): ParsedQuizFile {
  const raw = fs.readFileSync(filePath, "utf-8");
  const { body } = parseFrontmatter(raw);
  const normBody = body.replace(/\r\n/g, "\n");
  const lines = normBody.split("\n");

  const introLines: string[] = [];
  for (const l of lines) {
    if (/^\s*1\.\s+/.test(l)) break;
    introLines.push(l);
  }

  // Deteksi format inline: tiap soal diikuti baris "- **Kunci Jawaban: X** — ..."
  const isInlineKey = /(?:^|\n)\s*[-*]?\s*\*\*Kunci Jawaban:\s*[A-Ea-e]\*\*/i.test(normBody);
  const questions: ServerQuizQuestion[] = [];

  if (isInlineKey) {
    let curr: ServerQuizQuestion | null = null;
    for (const rawLine of lines) {
      const s = rawLine.trim();
      if (!s) continue;
      const qm = s.match(/^(\d+)\.\s+(.+)$/);
      if (qm) {
        if (curr && Object.keys(curr.options).length > 0) questions.push(curr);
        curr = {
          num: Number(qm[1]),
          question: formatInline(qm[2], imgMap),
          options: {},
          answer: "A",
        };
        continue;
      }
      if (!curr) continue;
      const km = s.match(/^[-*]?\s*(?:\*\*)?Kunci Jawaban:\s*([A-Ea-e])(?:\*\*)?(?:\s*[—–:-]\s*(.+))?$/i);
      if (km) {
        curr.answer = km[1].toUpperCase();
        if (km[2] && km[2].trim()) curr.explanation = formatInline(km[2].trim(), imgMap);
        continue;
      }
      const cleanedOpt = s.replace(/^[-*]\s+/, "").replace(/^\*\*([A-Ea-e]\.\s+.+?)\*\*$/, "$1");
      const om = cleanedOpt.match(/^([A-Ea-e])\.\s+(.+)$/);
      if (om) {
        const noBoldRaw = om[2].replace(/\*\*([\s\S]+?)\*\*/g, "$1").replace(/__([\s\S]+?)__/g, "$1").replace(/\*\*/g, "");
        curr.options[om[1].toUpperCase()] = formatInline(noBoldRaw, imgMap).replace(/<\/?(?:strong|b)\b[^>]*>/gi, "");
      }
    }
    if (curr && Object.keys(curr.options).length > 0) questions.push(curr);
    return { stem: cleanDisplayTitle(path.basename(filePath, ".md")), intro: introLines.join(" "), questions };
  }

  // Format lama: blok "Kunci Jawaban:" di bawah
  const splitParts = normBody.split(/\*\*Kunci Jawaban:?\*\*|Kunci Jawaban:?/i);
  const qBlock = splitParts[0] ?? "";
  const ansBlock = splitParts[1] ?? "";

  const answers = new Map<number, string>();
  const explMap = new Map<number, string>();
  const ansRegex = /^\s*(\d+)\.\s*([A-Ea-e])\b(?:\s*[—–:-]\s*(.+))?$/gm;
  let m: RegExpExecArray | null;
  while ((m = ansRegex.exec(ansBlock)) !== null) {
    const qn = Number(m[1]);
    answers.set(qn, m[2].toUpperCase());
    if (m[3] && m[3].trim()) explMap.set(qn, formatInline(m[3].trim(), imgMap));
  }

  let curr: ServerQuizQuestion | null = null;
  for (const line of qBlock.split("\n")) {
    const s = line.trim();
    if (!s) continue;
    const qm = s.match(/^(\d+)\.\s+(.+)$/);
    if (qm) {
      if (curr && Object.keys(curr.options).length > 0) questions.push(curr);
      const qnum = Number(qm[1]);
      curr = {
        num: qnum,
        question: formatInline(qm[2], imgMap),
        options: {},
        answer: answers.get(qnum) ?? "A",
        explanation: explMap.get(qnum),
      };
      continue;
    }
    const em = s.match(/^(?:\*\*)?(?:Pembahasan|Penjelasan|Rationale):?(?:\*\*)?\s*(.+)$/i);
    if (em && curr) {
      curr.explanation = formatInline(em[1].trim(), imgMap);
      continue;
    }
    const cleanedOptLine = s.replace(/^[-*]\s+/, "").replace(/^\*\*([A-Ea-e]\.\s+.+?)\*\*$/, "$1").replace(/^__([A-Ea-e]\.\s+.+?)__$/, "$1");
    const om = cleanedOptLine.match(/^([A-Ea-e])\.\s+(.+)$/);
    if (om && curr) {
      const noBoldRaw = om[2].replace(/\*\*([\s\S]+?)\*\*/g, "$1").replace(/__([\s\S]+?)__/g, "$1").replace(/\*\*/g, "");
      curr.options[om[1].toUpperCase()] = formatInline(noBoldRaw, imgMap).replace(/<\/?(?:strong|b)\b[^>]*>/gi, "");
    }
  }
  if (curr && Object.keys(curr.options).length > 0) questions.push(curr);

  return { stem: cleanDisplayTitle(path.basename(filePath, ".md")), intro: introLines.join(" "), questions };
}

function walkMdFiles(dir: string): string[] {
  const res: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      res.push(...walkMdFiles(full));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      res.push(full);
    }
  }
  return res.sort();
}

function matchQuiz(
  meta: Record<string, string | string[]>,
  raw: string,
  title: string,
  quizzes: ParsedQuizFile[]
): ParsedQuizFile | null {
  if (typeof meta.quiz === "string" && meta.quiz.trim()) {
    const target = meta.quiz.toLowerCase().replace(/\.md$/, "");
    const hit = quizzes.find((q) => q.stem.toLowerCase() === target);
    if (hit) return hit;
  }

  const preTag = raw.match(/==NILAI PRETEST\s+([^\n=]+)/i);
  if (preTag) {
    const target = preTag[1].trim().toLowerCase();
    const hit = quizzes.find((q) => q.stem.toLowerCase().includes(target));
    if (hit) return hit;
  }

  const secEd = Array.isArray(meta.section_editors)
    ? meta.section_editors.join(" ")
    : String(meta.section_editors ?? "");
  const chMatch = `${secEd} ${raw.slice(0, 400)}`.match(/Chapter\s+(\d+)/i);
  if (chMatch) {
    const chNum = chMatch[1];
    const re = new RegExp(`\\b(?:Bab|Chapter)\\s+${chNum}\\b`, "i");
    const hit = quizzes.find((q) => re.test(q.intro));
    if (hit) return hit;
  }

  const titleClean = title.split(":").pop()?.trim().toLowerCase() ?? "";
  if (titleClean.length >= 6) {
    const hit = quizzes.find(
      (q) =>
        q.intro.toLowerCase().includes(titleClean) ||
        q.intro.toLowerCase().includes(title.toLowerCase())
    );
    if (hit) return hit;
  }

  // Fallback: skor kemiripan kata kunci antara nama file/judul dengan nama/intro kuis
  const stopWords = new Set(["dan", "yang", "pada", "dari", "untuk", "dengan", "pre", "postest", "pretest", "posttest", "soal", "the", "and", "of"]);
  const tokenize = (str: string) =>
    str
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !stopWords.has(w));

  const lessonTokens = new Set(tokenize(`${title} ${String(meta.slug ?? "")}`));
  let bestQuiz: ParsedQuizFile | null = null;
  let bestScore = 0;

  const quizTokenScore = (q: ParsedQuizFile) => {
    const qTokens = new Set(tokenize(`${q.stem} ${q.intro.slice(0, 260)}`));
    let overlap = 0;
    for (const t of lessonTokens) {
      if (qTokens.has(t)) overlap++;
    }
    return overlap;
  };

  for (const q of quizzes) {
    const score = quizTokenScore(q);
    if (score > bestScore && score >= 2) {
      bestScore = score;
      bestQuiz = q;
    }
  }
  if (bestQuiz) return bestQuiz;

  return null;
}

interface InternalSystem extends OrganSystem {
  quizMap: Map<string, ServerQuizQuestion[]>;
}

const STANDARD_SYSTEM_NAMES: Record<string, string> = {
  endokrin: "Endokrinologi",
  forensik: "Forensik & Medikolegal",
  gastrointestinal: "Gastrointestinal",
  hematoimmuno: "Hematoimunologi",
  indera: "Indera (Mata & THT-KL)",
  intergumen: "Integumen",
  kardiovaskular: "Kardiovaskular",
  muskuloskeletal: "Muskuloskeletal",
  nefro: "Nefrologi & Urologi",
  neuro: "Neurologi",
  obsgyn: "Obstetri dan Ginekologi",
  farmakologi: "Farmakologi",
  osce: "OSCE & Keterampilan Klinis",
  pediatri: "Pediatri & Neonatal",
  psikiatri: "Psikiatri",
  emergency: "Gawat Darurat & Resusitasi",
  pulmo: "Pulmonologi",
  skn: "Sistem Kesehatan Nasional",
};

let cachedSystems: InternalSystem[] | null = null;

function collectSystemRoots(): { name: string; slug: string; folderPath: string }[] {
  const roots: { name: string; slug: string; folderPath: string }[] = [];
  const basicScience = path.join(CONTENT_ROOT, "MATERI", "Konsep", "Basic Science");
  if (fs.existsSync(basicScience)) {
    roots.push({ name: "Konsep — Basic Science", slug: "basic-science", folderPath: basicScience });
  }
  const skdiDir = path.join(CONTENT_ROOT, "MATERI", "SKDI");
  if (fs.existsSync(skdiDir)) {
    for (const e of fs.readdirSync(skdiDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (e.isDirectory() && !e.name.startsWith(".")) {
        roots.push({ name: e.name, slug: slugify(e.name), folderPath: path.join(skdiDir, e.name) });
      }
    }
  }
  const penDir = path.join(CONTENT_ROOT, "PENELITIAN");
  if (fs.existsSync(penDir)) {
    roots.push({ name: "Penelitian & EBM", slug: "penelitian", folderPath: penDir });
  }
  const medDir = path.join(CONTENT_ROOT, "OSCE", "Medications");
  if (fs.existsSync(medDir)) {
    roots.push({ name: "Farmakologi", slug: "farmakologi", folderPath: medDir });
  }
  const interpDir = path.join(CONTENT_ROOT, "OSCE", "Interpretasi Penunjang");
  if (fs.existsSync(interpDir)) {
    roots.push({ name: "Interpretasi Penunjang", slug: "interpretasi-penunjang", folderPath: interpDir });
  }
  const osceDir = path.join(CONTENT_ROOT, "OSCE");
  if (fs.existsSync(osceDir)) {
    roots.push({ name: "OSCE & Keterampilan Klinis", slug: "osce", folderPath: osceDir });
  }
  return roots;
}

function loadAllSystemsInternal(): InternalSystem[] {
  if (cachedSystems) return cachedSystems;
  if (!fs.existsSync(CONTENT_ROOT)) return [];
  const imgMap = buildImageMap();
  const systems: InternalSystem[] = [];

  for (const rootEntry of collectSystemRoots()) {
    const { folderPath, slug: sysSlug, name: sysName } = rootEntry;
    const baseMdFiles = walkMdFiles(folderPath);
    const osceEbmDir = path.join(CONTENT_ROOT, "OSCE", "Evidence-based Medicine");
    const extraEbmFiles =
      sysSlug === "penelitian" && fs.existsSync(osceEbmDir)
        ? walkMdFiles(osceEbmDir)
        : [];
    const mdFiles = Array.from(
      new Set([
        ...baseMdFiles.filter((fp) => {
          if (sysSlug !== "osce") return true;
          const rel = path.relative(folderPath, fp).replace(/\\/g, "/").toLowerCase();
          return (
            !rel.startsWith("medications/") &&
            !rel.startsWith("interpretasi penunjang/") &&
            !rel.startsWith("evidence-based medicine/")
          );
        }),
        ...extraEbmFiles,
      ])
    );
    const quizzes: ParsedQuizFile[] = [];
    let landingHtml: string | null = null;
    const rawLessons: {
      filePath: string;
      stem: string;
      slug: string;
      title: string;
      group: string;
      meta: Record<string, string | string[]>;
      raw: string;
      body: string;
    }[] = [];

    for (const f of mdFiles) {
      const stem = path.basename(f, ".md");
      const stemLower = stem.toLowerCase();
      if (stemLower.includes("landing") || stemLower.includes("clinical reference hub")) {
        const { body } = parseFrontmatter(fs.readFileSync(f, "utf-8"));
        landingHtml = mdToHtml(body, imgMap);
      } else if (stemLower.includes("pre-postest") || stemLower.includes("pretest")) {
        const parsed = parseQuizFile(f, imgMap);
        if (parsed.questions.length > 0) quizzes.push(parsed);
      } else {
        const raw = fs.readFileSync(f, "utf-8");
        const { meta, body } = parseFrontmatter(raw);
        if (String(meta.draft ?? "").toLowerCase() === "true") continue;
        const title = typeof meta.title === "string" && meta.title ? meta.title : stem;
        const relDir = path.relative(folderPath, path.dirname(f));
        rawLessons.push({
          filePath: f,
          stem,
          slug: slugify(stem),
          title,
          group: !relDir || relDir === "." ? "Materi Utama" : relDir,
          meta,
          raw,
          body,
        });
      }
    }

    const quizMap = new Map<string, ServerQuizQuestion[]>();
    const seenSlugs = new Set<string>();
    const lessons: LessonItem[] = [];
    for (const rl of rawLessons) {
      let finalSlug = rl.slug;
      let suffix = 2;
      while (seenSlugs.has(finalSlug)) {
        finalSlug = `${rl.slug}-${suffix++}`;
      }
      seenSlugs.add(finalSlug);

      const matched = matchQuiz(rl.meta, rl.raw, rl.title, quizzes);
      const strippedBody = rl.body.replace(/^#+\s+.*$/gm, "").trim();
      const isStubEmpty = strippedBody.length < 40;
      const qList =
        matched && matched.questions.length > 0
          ? matched.questions
          : isStubEmpty
            ? []
            : buildLessonQuizFallback(rl.title, sysName, rl.body);
      if (qList.length > 0) quizMap.set(finalSlug, qList);

      const authors = Array.isArray(rl.meta.authors)
        ? rl.meta.authors.join(", ")
        : String(rl.meta.authors || "Tim di-rumah");
const group =
        sysSlug === "farmakologi"
          ? normalizeFarmakologiLabel(rl.group)
          : sysSlug === "osce"
            ? normalizeOsceGroup(rl.group, cleanDisplayTitle(rl.stem))
            : sysSlug === "penelitian"
              ? normalizePenelitianGroup(cleanDisplayTitle(rl.group))
              : cleanDisplayTitle(rl.group);
      lessons.push({
        systemSlug: sysSlug,
        systemName: sysName,
        slug: finalSlug,
        fullSlug: `${sysSlug}/${finalSlug}`,
        stem: cleanDisplayTitle(rl.stem),
        title: cleanDisplayTitle(rl.title),
        group,
        meta: {
          title: rl.title,
          authors,
          updated: String(rl.meta.topic_last_updated || rl.meta.updated || "2026-12"),
        },
        html: mdToHtml(rl.body, imgMap),
        questionCount: qList.length,
      });
    }

    if (lessons.length > 0 || landingHtml) {
      systems.push({ slug: sysSlug, name: sysName, lessons, landingHtml, quizMap });
    }
  }

  systems.sort((a, b) => a.name.localeCompare(b.name, "id"));
  cachedSystems = systems;
  return systems;
}

export function getAllOrganSystems(): OrganSystem[] {
  return loadAllSystemsInternal().map(({ slug, name, lessons, landingHtml }) => ({
    slug,
    name,
    lessons,
    landingHtml,
  }));
}

export function getOrganSystem(systemSlug: string): OrganSystem | null {
  return getAllOrganSystems().find((s) => s.slug === systemSlug) ?? null;
}

export function getLessonWithPublicQuiz(
  systemSlug: string,
  lessonSlug: string
): { lesson: LessonItem; publicQuiz: PublicQuizQuestion[] } | null {
  const sys = loadAllSystemsInternal().find((s) => s.slug === systemSlug);
  if (!sys) return null;
  const lesson = sys.lessons.find((l) => l.slug === lessonSlug);
  if (!lesson) return null;

  const serverQuiz = sys.quizMap.get(lessonSlug) ?? [];
  const publicQuiz: PublicQuizQuestion[] = serverQuiz.map(({ num, question, options }) => ({
    num,
    question,
    options,
  }));
  return { lesson, publicQuiz };
}

export function getServerQuizAnswers(
  systemSlug: string,
  lessonSlug: string
): ServerQuizQuestion[] | null {
  const sys = loadAllSystemsInternal().find((s) => s.slug === systemSlug);
  if (!sys) return null;
  return sys.quizMap.get(lessonSlug) ?? null;
}


export function buildSerializedSystems() {
  return loadAllSystemsInternal().map(({ slug, name, lessons, landingHtml, quizMap }) => ({
    slug,
    name,
    lessons,
    landingHtml,
    quizzes: Object.fromEntries(quizMap.entries()),
  }));
}
