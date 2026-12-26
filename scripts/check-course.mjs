// בדיקת עמודי הקורס באתר החי. שימוש: node scripts/check-course.mjs [בסיס]
import puppeteer from "puppeteer-core";
const B = process.argv[2] || "https://dr-bar-mitzvah-seven.vercel.app";
const b = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--no-sandbox"], headless: "new" });
const p = await b.newPage();
await p.setViewport({ width: 1280, height: 900 });
await p.goto(B + "/academy", { waitUntil: "networkidle2", timeout: 90000 });
await p.waitForSelector("li.card", { timeout: 60000 });
console.log("cards", (await p.$$("li.card")).length, "imgs", (await p.$$("li.card img")).length);
await p.goto(B + "/academy/lesson-01", { waitUntil: "networkidle2", timeout: 90000 });
await p.waitForSelector("video", { timeout: 60000 });
await new Promise((r) => setTimeout(r, 4000));
console.log(await p.evaluate(() => { const v = document.querySelector("video"); return { src: v.currentSrc.slice(0, 60), dur: v.duration, ready: v.readyState, err: v.error && v.error.code }; }));
await p.screenshot({ path: process.argv[3] || "course-check.png" });
await b.close();
