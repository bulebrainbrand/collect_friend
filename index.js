import { chromium } from "playwright";
import fs from "fs";
// ログイン済みブラウザの document.cookie から取った「値そのまま」
// const m = document.cookie.match(/___Secure-3PSIDMC=([^;]+)/); m[1]
const TOKEN = process.env.BLOXD_TOKEN;
if (!TOKEN) throw new Error("BLOXD_TOKEN が未設定");

const browser = await chromium.launch({ headless: false });
const context = await browser.newContext();

await context.addCookies([
  {
    name: "___Secure-3PSIDMC", // ★ここが本質
    value: TOKEN,
    domain: "bloxd.io",
    path: "/",
    secure: true,
    sameSite: "None",
  },
]);

// 控え（localStorage バックアップ）も埋めておくと堅い

await context.addInitScript((t) => {
  try {
    localStorage.setItem("bloxd-guestTokenBackup", t);
  } catch {}
}, TOKEN);

const page = await context.newPage();

const promise = page.waitForResponse((res) =>
  res.url().endsWith("bloxd.io/social/get-social-information"),
);
await page.goto("https://bloxd.io", { waitUntil: "domcontentloaded" });

const response = await promise;
const data = await response.json();
console.log("fetch ok");
const now = Date.now();
const fileName = `${now}.json`;
let indexJSON = fs.existsSync("data/index.json")
  ? JSON.parse(fs.readFileSync("data/index.json"))
  : { data: [] };
indexJSON.data.push(fileName);
fs.writeFileSync(`data/${fileName}`, JSON.stringify(data));
fs.writeFileSync(`data/index.json`, JSON.stringify(indexJSON));
console.info("success");
await page.close();
await browser.close();
