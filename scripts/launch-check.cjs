// NODE_PATH=$(npm root -g) node scripts/launch-check.cjs <local | https://preview-address> <outdir>
// Every page at five widths: overflow, one-row menu, headings, images, fonts, console errors; head tags; the contact form with
// a stand-in for the spam check (nothing is really sent); every internal link. Screenshots at 1440 and 390, tags in meta.json.
const { chromium } = require("playwright"), fs = require("fs"), { spawn } = require("child_process");
const port = String(20000 + process.pid % 20000);   // its own port, so two checks at once never read each other's site
const local = process.argv[2] === "local", base = local ? `http://localhost:${port}` : process.argv[2], out = process.argv[3];
fs.mkdirSync(out, { recursive: true });
const srv = local ? spawn("python3", ["-m", "http.server", port, "-d", "_site"], { stdio: "ignore" }) : null;
process.on("exit", () => srv?.kill());
const pages = { home: "/", notfound: "/404.html" };                       // the rest come from the sitemap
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
  const get = async (u) => { const r = await fetch(base + u, { headers: { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) Chrome/140.0" } }); return { status: r.status, text: await r.text() }; };
  for (const [, u] of (await get("/sitemap.xml")).text.matchAll(/<loc>https:\/\/j2wtalent\.com(\/[^<]+)<\/loc>/g)) if (u !== "/") pages[u.replace(/^\/|\/$/g, "").replace(/\//g, "-")] = u;
  console.log("pages:", Object.keys(pages).join(", "));
  for (const w of [1440, 1024, 768, 390, 320]) for (const [n, u] of Object.entries(pages)) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } }), errs = [];
    p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && !/status of 404/.test(m.text()) && !/cloudflareinsights/.test(m.location().url) && errs.push(m.text()));
    await p.goto(base + u); await p.evaluate(() => document.fonts.ready);
    const jump = (y) => p.evaluate((v) => scrollTo({ top: v, behavior: "instant" }), y);
    for (let y = 0, H = await p.evaluate(() => document.body.scrollHeight); y < H; y += 500) { await jump(y); await wait(50); }
    await jump(0); await wait(w === 1440 || w === 390 ? 1500 : 80);
    const { links, text, meta: m, ...o } = await p.evaluate(read);
    links.forEach((h) => hrefs.add(h)); if (w === 1440) meta[n] = m;
    if (o.wide || o.over.length || o.rows > 1 || o.tight || o.footRows > 1 || o.h1 !== 1 || o.skips || o.noAlt || o.broken || !o.font || errs.length || (!n.startsWith("articles-") && /preview only|client names stay private|hear & act/i.test(text))) fail(w, n, JSON.stringify(o), errs.join(" | "));
    if (w === 1440 || w === 390) await p.screenshot({ path: `${out}/${n}-${w}.png`, fullPage: true });
    await p.close();
  }
  fs.writeFileSync(`${out}/meta.json`, JSON.stringify(meta, null, 1));
  for (const [n, m] of Object.entries(meta)) {
    console.log(`${n}: title ${m.titlePx}px, description ${m.descPx}px / ${m.desc.length} characters, robots "${m.robots}"`);
    // An article's length is its author's choice: the publisher tells him, and never holds the article back for it.
    const long = m.descPx > 900 || m.titlePx > 580, article = n.startsWith("articles-");
    if (long && article) console.log(`note ${n}: search results will cut the title or description`);
    if (n !== "notfound" && ((long && !article) || m.canonical !== m.ogUrl || m.img !== m.tw || !m.canonical.startsWith("https://j2wtalent.com/"))) fail("tags", n, JSON.stringify(m));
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
    const s = await p.evaluate(() => ({ sent: !document.getElementById("form-sent").hidden, msg: document.querySelector(".contact-form .form-status").textContent }));
    if (JSON.stringify(posted) !== want || (status === 200 ? !s.sent : s.sent || !/didn’t go through/.test(s.msg))) fail("form", n, status, JSON.stringify({ posted, s, asked }));
    await p.close();
  }
  console.log("form tried on", Object.keys(pages).length, "pages, accepted and refused");
  // The hero sentence: the button holds it and lets it go again; absent when motion is off.
  { const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); await p.goto(base); const on = () => p.textContent(".go .on"), first = await on();
    await p.click(".hold"); await p.mouse.move(5, 5); await wait(9500); if ((await on()) !== first) fail("pause did not hold the sentence");
    await p.click(".hold"); await p.mouse.move(5, 5); await wait(6500); if ((await on()) === first) fail("play did not resume the sentence"); await p.close();
    const q = await b.newPage({ reducedMotion: "reduce" }); await q.goto(base); if (await q.isVisible(".hold")) fail("pause button shown with motion off"); await q.close(); console.log("pause button tried"); }
  // Self-check: unanswered questions are pointed out, a "No" shows what to try, all "Yes" doesn't, and nothing leaves the page.
  if (pages["self-check"]) { const p = await b.newPage({ viewport: { width: 390, height: 844 } }), sent = []; await p.goto(base + "/self-check/"); await wait(300); p.on("request", (r) => sent.push(r.url()));
    const seen = () => p.evaluate(() => [...document.querySelectorAll("#result [data-for]")].map((d) => d.querySelector(".clear").hidden ? "gap" : "clear").join()), hidden = () => p.evaluate(() => document.getElementById("result").hidden);
    await p.click("#check .btn"); if (!(await hidden()) || !/8 questions left/.test(await p.textContent("#check .form-status"))) fail("self-check: empty answers accepted");
    for (let i = 1; i <= 8; i++) await p.click(`label:has(input[name=q${i}][value=Yes])`); await p.click("#check .btn"); if ((await hidden()) || (await seen()) !== "clear,clear,clear") fail("self-check: all yes", await seen());
    await p.click("label:has(input[name=q6][value='Not sure'])"); await p.click("label:has(input[name=q8][value=No])"); if ((await seen()) !== "clear,gap,gap") fail("self-check: gaps", await seen());
    const out2 = sent.filter((u) => !/cloudflareinsights/.test(u)); if (out2.length) fail("self-check sent something", out2.join(" ")); await p.screenshot({ path: `${out}/self-check-result-390.png`, fullPage: true }); await p.close(); console.log("self-check tried"); }
  // Articles: feed, Markdown copy and structured data say the same thing as the page.
  { const arts = Object.values(pages).filter((u) => /^\/articles\/.+/.test(u)), feed = (await get("/feed.xml")).text, p = await b.newPage();
    for (const u of arts) { await p.goto(base + u); const md = await get(u + "index.md"), h1 = await p.textContent("h1");
      const ld = await p.evaluate(() => JSON.parse(document.querySelector("[type='application/ld+json']").textContent)["@graph"].find((n) => n["@type"] === "BlogPosting"));
      if (md.status !== 200 || !md.text.includes(`url: https://j2wtalent.com${u}`)) fail("markdown copy", u, md.status);
      if (!ld || ld.headline !== h1 || !ld.author || !ld.datePublished) fail("article data", u, JSON.stringify(ld));
      if (!feed.includes(`<guid isPermaLink="true">https://j2wtalent.com${u}</guid>`) && arts.length <= 20) fail("not in the feed", u); }
    const bad2 = await p.evaluate((x) => new DOMParser().parseFromString(x, "text/xml").querySelector("parsererror")?.textContent, feed); if (bad2) fail("feed is not valid XML", bad2); await p.close(); console.log("articles", arts.length); }
  const p = await b.newPage(); let k = 0;
  for (const h of hrefs) { if (!h.startsWith(base)) continue; k++; const [u, f] = h.split("#"), r = await p.goto(u), st = r ? r.status() : 200;
    if (st !== 200 || (f && !(await p.evaluate((i) => !!document.getElementById(i), f)))) fail("link", h, st); }
  console.log("internal links", k, "| external:", [...hrefs].filter((h) => !h.startsWith(base)).join(" "));
  console.log("failures", bad); await b.close(); srv?.kill();
})();
