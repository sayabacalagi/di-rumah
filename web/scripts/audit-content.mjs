#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const catalogPath = path.resolve(process.cwd(), "src/generated/catalog-index.json");
const data = JSON.parse(fs.readFileSync(catalogPath, "utf8"));

let totalLessons = 0;
let withQuiz = 0;
let noQuiz = 0;
let totalQuestions = 0;
const missingQuiz = [];

for (const sys of data) {
  let sysLessons = 0;
  let sysQuestions = 0;
  for (const l of sys.lessons || []) {
    totalLessons += 1;
    sysLessons += 1;
    const q = l.questionCount || 0;
    totalQuestions += q;
    sysQuestions += q;
    if (q > 0) withQuiz += 1;
    else {
      noQuiz += 1;
      missingQuiz.push(`${sys.slug}/${l.slug || l.fullSlug}`);
    }
  }
  console.log(`[${sys.slug}] ${sysLessons} submateri · ${sysQuestions} soal`);
}

console.log("---");
console.log(
  `TOTAL: ${data.length} sistem · ${totalLessons} submateri (${withQuiz} dengan kuis, ${noQuiz} tanpa kuis) · ${totalQuestions} soal`
);
if (missingQuiz.length > 0) {
  console.log("Tanpa kuis:", missingQuiz.join(", "));
}
