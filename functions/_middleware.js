// The project's production pages.dev address 301s to the custom domain (Will, 2026-11-20): Google indexed
// j2wstrategies-com.pages.dev and ranked it for Will's name, and noindex (since 2026-11-03) passes no credit across.
// www.j2wtalent.com gets the same 301 (Will, 2026-11-26: no dashboard Redirect Rule needed).
// Only those exact hosts: branch and hash previews (<x>.j2wstrategies-com.pages.dev) and j2wtalent.com pass through.
// public/_routes.json keeps static files out of Functions, so only page and /contact requests run this.
const PAGES_DEV = "j2wstrategies-com.pages.dev";
const WWW = "www.j2wtalent.com";       // a Pages custom domain since 2026-11-26, redirected here rather than in a zone rule
const CANONICAL = "j2wtalent.com";

// An AI tool that asks for text/markdown gets an article's Markdown copy (index.md, built beside each page).
const wantsMarkdown = (accept) => {
  const q = (type) => { const p = accept.split(",").map((s) => s.trim().split(";")).find(([t]) => t.trim() === type); if (!p) return 0; const v = p.slice(1).map((s) => s.trim()).find((s) => s.startsWith("q=")); return v ? Number(v.slice(2)) || 0 : 1; };
  const md = q("text/markdown"); return md > 0 && md >= q("text/html");
};

export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  if (url.hostname === PAGES_DEV || url.hostname === WWW) {
    url.protocol = "https:"; url.hostname = CANONICAL; url.port = "";
    // HSTS on the redirect too (Cloudflare Security Insights 12-03: www.j2wtalent.com had none); same value as _headers
    return new Response(null, { status: 301, headers: { Location: url.toString(),
      "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload" } });
  }
  if (/^\/articles\/[^/]+\/$/.test(url.pathname) && (request.method === "GET" || request.method === "HEAD")) {
    if (wantsMarkdown((request.headers.get("Accept") || "").toLowerCase())) {
      const md = await env.ASSETS.fetch(new Request(new URL("index.md", url), { method: request.method }));
      if (md.status === 200) { const h = new Headers(md.headers); h.set("Content-Type", "text/markdown; charset=utf-8"); h.set("Vary", "Accept"); return new Response(md.body, { status: 200, headers: h }); }
    }
    const page = await next(), h = new Headers(page.headers); h.append("Vary", "Accept");
    return new Response(page.body, { status: page.status, headers: h });
  }
  return next();
}
