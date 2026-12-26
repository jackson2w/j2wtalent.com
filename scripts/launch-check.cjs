// NODE_PATH=$(npm root -g) node scripts/launch-check.cjs <local | https://preview-address> <outdir>
// Every page at five widths: overflow, one-row menu, headings, images, fonts, console errors; head tags; the contact form with
// a stand-in for the spam check (nothing is really sent); every internal link. Screenshots at 1440 and 390, tags in meta.json.
const { chromium } = require("playwright"), fs = require("fs"), { spawn } = require("child_process");
const local = process.argv[2] === "local", base = local ? "http://localhost:8126" : process.argv[2], out = process.argv[3];
fs.mkdirSync(out, { recursive: true });
const srv = local ? spawn("python3", ["-m", "http.server", "8126", "-d", "_site"], { stdio: "ignore" }) : null;
const pages = { home: "/", services: "/services/", work: "/work/", about: "/about/", contact: "/contact/", notfound: "/404.html" };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function read() {
  const W = document.documentElement.clientWidth, g = (s, a = "content") => document.querySelector(s)?.getAttribute(a);
  const c = document.createElement("canvas").getContext("2d"), px = (t, f) => { c.font = f; return Math.round(c.measureText(t).width); };
  const levels = [...document.querySelectorAll("h1,h2,h3")].map((h) => +h.tagName[1]), imgs = [...document.images];
  return {
    wide: document.documentElement.scrollWidth > W,
    over: [...document.querySelectorAll("main *,header *,footer *")].filter((e) => { const x = e.getBoundingClientRect(); return x.width && x.right > W + 1; }).map((e) => e.tagName + e.textContent.trim().slice(0, 20)).slice(0, 3),
    rows: new Set([...document.querySelectorAll(".top nav a")].map((a) => Math.round(a.getBoundingClientRect().top))).size,
    footRows: new Set([...document.querySelectorAll(".foot nav a")].map((a) => Math.round(a.getBoundingClientRect().top))).size,
    tight: [...document.querySelectorAll("nav a + a")].filter((a) => { const x = a.getBoundingClientRect(), y = a.previousElementSibling.getBoundingClientRect(); return x.top === y.top && x.left - y.right < 12; }).length,
    h1: document.querySelectorAll("h1").length, skips: levels.some((l, i) => i && l > levels[i - 1] + 1),
    noAlt: imgs.filter((i) => !i.alt || !i.getAttribute("width")).length, broken: imgs.filter((i) => !i.naturalWidth).length,
    font: document.fonts.check("500 20px Newsreader"), links: [...document.querySelectorAll("a")].map((a) => a.href), text: document.body.innerText,
    meta: { title: document.title, titlePx: px(document.title, "20px Arial"), desc: g("[name=description]"), descPx: px(g("[name=description]"), "14px Arial"),
      canonical: g("[rel=canonical]", "href"), ogTitle: g("[property='og:title']"), ogUrl: g("[property='og:url']"), img: g("[property='og:image']"),
      alt: g("[property='og:image:alt']"), tw: g("[name='twitter:image']"), robots: g("[name=robots]"), ld: document.querySelector("[type='application/ld+json']")?.textContent },
  };
}

(async () => {
  await wait(1000);
  const b = await chromium.launch(), hrefs = new Set(), meta = {}; let bad = 0;
  const fail = (...a) => { bad++; console.log("FAIL", ...a); };
  for (const w of [1440, 1024, 768, 390, 320]) for (const [n, u] of Object.entries(pages)) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } }), errs = [];
    p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && !/status of 404/.test(m.text()) && !/cloudflareinsights/.test(m.location().url) && errs.push(m.text()));
    await p.goto(base + u); await p.evaluate(() => document.fonts.ready);
    const jump = (y) => p.evaluate((v) => scrollTo({ top: v, behavior: "instant" }), y);
    for (let y = 0, H = await p.evaluate(() => document.body.scrollHeight); y < H; y += 500) { await jump(y); await wait(50); }
    await jump(0); await wait(w === 1440 || w === 390 ? 1500 : 80);
    const { links, text, meta: m, ...o } = await p.evaluate(read);
    links.forEach((h) => hrefs.add(h)); if (w === 1440) meta[n] = m;
    if (o.wide || o.over.length || o.rows > 1 || o.tight || o.footRows > 1 || o.h1 !== 1 || o.skips || o.noAlt || o.broken || !o.font || errs.length || /preview only|client names stay private|hear & act/i.test(text)) fail(w, n, JSON.stringify(o), errs.join(" | "));
    if (w === 1440 || w === 390) await p.screenshot({ path: `${out}/${n}-${w}.png`, fullPage: true });
    await p.close();
  }
  fs.writeFileSync(`${out}/meta.json`, JSON.stringify(meta, null, 1));
  for (const [n, m] of Object.entries(meta)) {
    console.log(`${n}: title ${m.titlePx}px, description ${m.descPx}px / ${m.desc.length} characters, robots "${m.robots}"`);
    if (n !== "notfound" && (m.descPx > 900 || m.titlePx > 580 || m.canonical !== m.ogUrl || m.img !== m.tw || !m.canonical.startsWith("https://j2wtalent.com/"))) fail("tags", n, JSON.stringify(m));
  }
  // The form on every page: an empty one is held, a filled one sends exactly the fields the Function reads, a refusal is reported.
  const want = JSON.stringify({ name: "Test", org: "Org", email: "t@example.com", message: "Hello", website: "", token: "tok" });
  for (const [n, u] of Object.entries(pages)) for (const status of [200, 403]) {
    const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); let posted = null, asked = 0;
    await p.route("https://challenges.cloudflare.com/**", (r) => { asked++; r.fulfill({ contentType: "text/javascript", body: `document.querySelector(".cf-turnstile").innerHTML='<input type="hidden" name="cf-turnstile-response" value="tok">';window.turnstile={reset(){}}` }); });
    await p.route("**/contact", (r) => { if (r.request().method() !== "POST") return r.continue(); posted = r.request().postDataJSON(); r.fulfill({ status, contentType: "application/json", body: "{}" }); });
    await p.goto(base + u); await wait(200); if (asked) fail("spam check loaded before anyone used the form", n);
    await p.click(".contact-form .btn"); if (posted) fail("empty form was sent", n);
    await p.fill("#name", "Test"); await p.fill("#org", "Org"); await p.fill("#email", "t@example.com"); await p.fill("#message", "Hello"); await wait(400);
    await p.click(".contact-form .btn"); await wait(400);
    const s = await p.evaluate(() => ({ sent: !document.getElementById("form-sent").hidden, msg: document.querySelector(".form-status").textContent }));
    if (JSON.stringify(posted) !== want || (status === 200 ? !s.sent : s.sent || !/didn’t go through/.test(s.msg))) fail("form", n, status, JSON.stringify({ posted, s, asked }));
    await p.close();
  }
  console.log("form tried on", Object.keys(pages).length, "pages, accepted and refused");
  // The hero sentence: the button holds it and lets it go again; absent when motion is off.
  { const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); await p.goto(base); const on = () => p.textContent(".go .on"), first = await on();
    await p.click(".hold"); await p.mouse.move(5, 5); await wait(9500); if ((await on()) !== first) fail("pause did not hold the sentence");
    await p.click(".hold"); await p.mouse.move(5, 5); await wait(6500); if ((await on()) === first) fail("play did not resume the sentence"); await p.close();
    const q = await b.newPage({ reducedMotion: "reduce" }); await q.goto(base); if (await q.isVisible(".hold")) fail("pause button shown with motion off"); await q.close(); console.log("pause button tried"); }
  const p = await b.newPage(); let k = 0;
  for (const h of hrefs) { if (!h.startsWith(base)) continue; k++; const [u, f] = h.split("#"), r = await p.goto(u), st = r ? r.status() : 200;
    if (st !== 200 || (f && !(await p.evaluate((i) => !!document.getElementById(i), f)))) fail("link", h, st); }
  console.log("internal links", k, "| external:", [...hrefs].filter((h) => !h.startsWith(base)).join(" "));
  console.log("failures", bad); await b.close(); srv?.kill();
})();
