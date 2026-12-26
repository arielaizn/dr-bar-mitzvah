// העלאת שיעורי הקורס ל-Convex (פרודקשן או מקומי, לפי משתני הסביבה של ה-CLI).
// שימוש: node scripts/upload-course.mjs <תיקיית קבצים מקודדים L01.mp4 + L01.jpg + map.txt>
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
const run = (fn, args) => execFileSync("npx", ["convex", "run", fn, JSON.stringify(args)], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trim().replace(/^"|"$/g, "");
const upload = (path, type, tries = 4) => {
  try { return upload1(path, type); } catch (e) { if (tries <= 1) throw e; console.log("retry", path); return upload(path, type, tries - 1); }
};
const upload1 = (path, type) => {
  const url = run("courseImport:uploadUrl", {});
  const out = execFileSync("curl", ["--http1.1", "-sS", "--fail", "--retry", "5", "--retry-all-errors", "--retry-delay", "3", "-X", "POST", "-H", `Content-Type: ${type}`, "--data-binary", `@${path}`, url], { encoding: "utf8" });
  return JSON.parse(out).storageId;
};
const dur = (p) => Math.round(Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p], { encoding: "utf8" })));

const MODS = [
  { slug: "unit-1", title: "יחידה 1: ברוכים הבאים", out: "היכרות עם הקורס ועם תהליך התכנון" },
  { slug: "unit-2", title: "יחידה 2: מה כולל יום בר מצווה", out: "בחירת שירותים ראשונית" },
  { slug: "unit-3", title: "יחידה 3: אפיון ותקציב", out: "אפיון האירוע ותקציב מתוכנן" },
  { slug: "unit-4", title: "יחידה 4: הפקה וספקים", out: "לו״ז ותיק הפקה" },
  { slug: "unit-5", title: "יחידה 5: היום עצמו ואחריו", out: "רשימת ציוד וסיכום האירוע" },
];
const unitOf = (name) => {
  const n = Number(name.match(/שיעור (\d+)/)[1]);
  if (name.includes("בניית תיק הפקה")) return 3;
  if (n <= 4) return 0;
  if (n <= 10) return 1;
  if (n <= 13) return 2;
  if (n <= 19) return 3;
  return 4;
};

const rows = readFileSync(join(dir, "map.txt"), "utf8").trim().split("\n").map((l) => l.split("|"));
const only = process.argv[3];
const items = rows.map(([id, file]) => ({ id, file, title: file.replace(/\.mp4$/, "").replace(/^שיעור \d+ - /, ""), unit: unitOf(file) }));
// סדר בתוך יחידה: לפי הסדר בתיקייה, כשבניית תיק הפקה עוברת לסוף יחידה 4
const sortKey = (it) => it.unit * 1000 + (it.file.includes("בניית תיק הפקה") ? 900 : Number(it.id));
items.sort((a, b) => sortKey(a) - sortKey(b));
let sort = 0;
for (const it of items) {
  if (only && it.id !== only) continue;
  const video = join(dir, `L${it.id}.mp4`);
  const poster = join(dir, `L${it.id}.jpg`);
  const m = MODS[it.unit];
  const videoStorageId = upload(video, "video/mp4");
  const posterStorageId = upload(poster, "image/jpeg");
  const r = run("courseImport:upsert", {
    moduleSlug: m.slug, moduleTitle: m.title, moduleSort: 100 + it.unit, planningOutput: m.out,
    slug: `lesson-${it.id}`, title: it.title, sort: sort++, summary: `שיעור וידאו מתוך ${m.title}.`,
    videoStorageId, posterStorageId, durationSeconds: dur(video),
  });
  console.log(it.id, it.title, r);
}
console.log("done", readdirSync(dir).length);
