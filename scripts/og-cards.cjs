// NODE_PATH=$(npm root -g) node scripts/og-cards.cjs  (after a build): the 1200x630 share cards in src/img/og/, set in the
// site's own type and colours. The words are the pages' own. Change a card? Give it a NEW file name (/img/* is cached for good).
const { chromium } = require("playwright"); const fs = require("node:fs");
const jts = JSON.parse(fs.readFileSync("src/_globals/jts.json", "utf8")), b64 = (f, t) => `data:${t};base64,${fs.readFileSync(f).toString("base64")}`;
const face = b64("src/img/willie-jackson-2026-face.jpg", "image/jpeg"), list = (xs) => `<ul>${xs.map((x) => `<li>${x}</li>`).join("")}</ul>`;
const cards = {
  "home-2026-12": { h: `I help leaders hear <em>(and act on)</em> what their teams are telling them`, size: 108, foot: `<img src="${face}"><p>Willie Jackson</p>` },
  "services-2026-12": { h: "Services", size: 132, body: list(jts.services.map((s) => s.title)) },
  "self-check-2026-12": { h: "What aren’t you hearing?", size: 132, body: list(["A self-check for leaders"]) },
  "work-2026-12": { h: "Selected Work", size: 132, body: list(jts.cases.map((c) => c.sector)) },
};
const css = `@font-face{font-family:N;src:url(${b64("src/fonts-src/Newsreader-Var.ttf", "font/ttf")});font-weight:200 800}@font-face{font-family:N;src:url(${b64("src/fonts-src/Newsreader-Italic-Var.ttf", "font/ttf")});font-weight:200 800;font-style:italic}
*{box-sizing:border-box;margin:0;padding:0;list-style:none}body{width:1200px;height:630px;background:oklch(.42 .14 290);color:#fff;font-family:N;padding:56px 64px;display:flex;flex-direction:column;justify-content:space-between}
h1{font-weight:500;letter-spacing:-.035em;line-height:1;text-wrap:balance}em{color:oklch(.77 .105 296);font-weight:400;white-space:nowrap}li{font-size:46px;line-height:1.28;letter-spacing:-.02em;color:oklch(.94 .028 296)}
footer{display:flex;align-items:center;gap:22px;font-size:38px}footer img{width:104px;border-radius:50%;border:2px solid oklch(.77 .105 296)}
.mark{margin-left:auto;font-size:40px;line-height:.98;white-space:nowrap;font-weight:300;letter-spacing:-.03em;color:oklch(.77 .105 296)}.mark b{display:block;color:#fff;text-transform:uppercase;font-size:.94em;font-weight:400;letter-spacing:.333em;line-height:.9}`;
// One article: node scripts/og-cards.cjs article <name of the picture> <title>. Only that card is made, and the title shrinks until it fits.
const [mode, name, title] = process.argv.slice(2), text = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
if (mode === "article") { for (const k of Object.keys(cards)) delete cards[k]; cards[name] = { h: text(title), size: 112, fit: true, foot: `<img src="${face}"><p>Willie Jackson</p>` }; }
else if (mode) for (const k of Object.keys(cards)) if (k !== mode) delete cards[k];
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  for (const [n, c] of Object.entries(cards)) {
    await p.setContent(`<style>${css}</style><h1 style="font-size:${c.size}px">${c.h}</h1>${c.body || ""}<footer>${c.foot || ""}<div class="mark"><b>Jackson</b>Talent Strategies</div></footer>`);
    await p.evaluate(() => document.fonts.ready);
    if (c.fit) await p.evaluate(() => { const h = document.querySelector("h1"); for (let s = 112; s > 52 && (h.offsetHeight > 380 || document.body.scrollWidth > 1200); s -= 4) h.style.fontSize = s + "px"; });
    const over = await p.evaluate(() => document.body.scrollHeight > 630 || document.body.scrollWidth > 1200);
    await p.screenshot({ path: `src/img/og/${n}.jpg`, type: "jpeg", quality: 88 }); console.log(n, fs.statSync(`src/img/og/${n}.jpg`).size, over ? (process.exitCode = 1, "OVERFLOWS") : "fits"); }
  await b.close(); })();
