import fs from "node:fs";
import path from "node:path";
import { buildSerializedSystems } from "./obsidian-builder";

const outDir = path.join(process.cwd(), "src", "generated");
fs.mkdirSync(outDir, { recursive: true });

const data = buildSerializedSystems();
const outPath = path.join(outDir, "content-index.json");
fs.writeFileSync(outPath, JSON.stringify(data));

const totalLessons = data.reduce((sum, s) => sum + s.lessons.length, 0);
console.log(`[build-content-index] OK: ${data.length} sistem, ${totalLessons} submateri -> src/generated/content-index.json`);
