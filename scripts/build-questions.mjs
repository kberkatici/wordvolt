import { readFileSync, writeFileSync, existsSync } from "node:fs";

const FILES = [
  { file: "content/a1.csv", level: "A1" },
  { file: "content/a2.csv", level: "A2" },
  { file: "content/b1.csv", level: "B1" },
];

function parseCsv(text) {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "");
  const semicolons = (lines[0].match(/;/g) ?? []).length;
  const commas = (lines[0].match(/,/g) ?? []).length;
  const delimiter = semicolons > commas ? ";" : ",";
  const clean = (value) => value.trim().replace(/^"(.*)"$/, "$1").trim();
  const header = lines[0].split(delimiter).map(clean);
  return lines.slice(1).map((line) => {
    const cells = line.split(delimiter).map(clean);
    return Object.fromEntries(header.map((h, i) => [h, cells[i] ?? ""]));
  });
}

function slug(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const questions = [];

for (const { file, level } of FILES) {
  if (!existsSync(file)) {
    console.log("Skipping missing file:", file);
    continue;
  }
  const rows = parseCsv(readFileSync(file, "utf8"));
  for (const row of rows) {
    questions.push({
      id: `${level.toLowerCase()}-${slug(row.word)}`,
      type: "choice",
      word: row.word,
      tr: row.tr,
      level,
      skill: "vocabulary",
      topic: slug(row.topic),
      media: { emoji: row.emoji || null, image: null, audio: null },
      distractors: [row.d1, row.d2, row.d3],
      source: row.source || "draft",
    });
  }
}

writeFileSync(
  "src/data/questions.json",
  JSON.stringify(questions, null, 2) + "\n",
  "utf8"
);
console.log("Wrote", questions.length, "questions to src/data/questions.json");