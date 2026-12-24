import fs from "node:fs";
import path from "node:path";

const publicImagesDir = path.join(process.cwd(), "public", "images");
const outFile = path.join(process.cwd(), "src", "generated", "image-map.json");
const IMAGE_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"]);

function readImageDimensions(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  try {
    const buf = fs.readFileSync(filePath);
    if (ext === ".png" && buf.length >= 24 && buf.toString("ascii", 1, 4) === "PNG") {
      return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
    }
    if (ext === ".gif" && buf.length >= 10 && buf.toString("ascii", 0, 3) === "GIF") {
      return [buf.readUInt16LE(6), buf.readUInt16LE(8)];
    }
    if ((ext === ".jpg" || ext === ".jpeg") && buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
      let i = 2;
      while (i + 8 < buf.length) {
        if (buf[i] !== 0xff) { i++; continue; }
        while (i < buf.length && buf[i] === 0xff) i++;
        const marker = buf[i++];
        if (marker === 0xd9 || marker === 0xda) break;
        const size = buf.readUInt16BE(i);
        if (
          (marker >= 0xc0 && marker <= 0xc3) ||
          (marker >= 0xc5 && marker <= 0xc7) ||
          (marker >= 0xc9 && marker <= 0xcb) ||
          (marker >= 0xcd && marker <= 0xcf)
        ) {
          return [buf.readUInt16BE(i + 5), buf.readUInt16BE(i + 3)];
        }
        i += size;
      }
    }
    if (ext === ".webp" && buf.length >= 30 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
      const chunk = buf.toString("ascii", 12, 16);
      if (chunk === "VP8 ") {
        return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
      }
      if (chunk === "VP8L") {
        const bits = buf.readUInt32LE(21);
        return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
      }
      if (chunk === "VP8X") {
        const w = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
        const h = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
        return [w, h];
      }
    }
    if (ext === ".svg") {
      const head = buf.toString("utf8", 0, Math.min(buf.length, 2048));
      const vb = head.match(/viewBox=["'][\d.\-]+\s+[\d.\-]+\s+([\d.]+)\s+([\d.]+)["']/i);
      if (vb) return [Math.round(Number(vb[1])), Math.round(Number(vb[2]))];
    }
  } catch {
    // Abaikan jika file korup
  }
  return null;
}

const byRelPath = {};
const byName = {};
const dims = {};

function addName(key, webPath) {
  if (!key) return;
  if (!byName[key]) byName[key] = [];
  if (!byName[key].includes(webPath)) byName[key].push(webPath);
}

function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
      continue;
    }
    const ext = path.extname(entry.name).toLowerCase();
    if (!IMAGE_EXTS.has(ext)) continue;

    const relPosix = path.relative(publicImagesDir, full).split(path.sep).join("/");
    const webPath =
      "/images/" +
      relPosix
        .split("/")
        .map((seg) => encodeURIComponent(seg))
        .join("/");

    byRelPath[relPosix.toLowerCase()] = webPath;

    const size = readImageDimensions(full);
    if (size && size[0] > 0 && size[1] > 0) {
      dims[webPath] = size;
    }

    const baseLower = entry.name.toLowerCase();
    addName(baseLower, webPath);
    addName(baseLower.replace(/\s+/g, "_"), webPath);
    addName(baseLower.replace(/_+/g, " "), webPath);
    if (ext === ".jpg") {
      const pngAliasRel = relPosix.toLowerCase().replace(/\.jpg$/, ".png");
      if (!byRelPath[pngAliasRel]) byRelPath[pngAliasRel] = webPath;
      const pngAliasBase = baseLower.replace(/\.jpg$/, ".png");
      addName(pngAliasBase, webPath);
      addName(pngAliasBase.replace(/\s+/g, "_"), webPath);
      addName(pngAliasBase.replace(/_+/g, " "), webPath);
    }
  }
}

walk(publicImagesDir);
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(
  outFile,
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      total: Object.keys(byRelPath).length,
      byRelPath,
      byName,
      dims,
    },
    null,
    2
  ) + "\n",
  "utf8"
);

console.log("WROTE image-map.json | total:", Object.keys(byRelPath).length, "| with dims:", Object.keys(dims).length);
const farmakoEntries = Object.entries(dims).filter(([k]) => k.includes("/farmakologi/"));
for (const [url, [w, h]] of farmakoEntries.slice(0, 20)) {
  const orient = h > w * 1.05 ? "PORTRAIT " : "LANDSCAPE";
  console.log(`  ${orient} (${w}x${h}) -> ${url}`);
}
