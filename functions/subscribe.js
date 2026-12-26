// POST /subscribe: the signup box under each article, sent on to Will's Kit form. No JavaScript needed: every answer is a page.
// KIT_FORM is the number in the Kit form's address; empty means signup isn't connected yet (keep src/_globals/site.js the same).
const KIT_FORM = "";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function onRequestPost({ request }) {
  const url = new URL(request.url);
  const go = (path) => new Response(null, { status: 303, headers: { Location: path, "Cache-Control": "no-store" } });
  if (request.headers.get("Origin") !== url.origin) return go("/not-subscribed/");
  let form;
  try { form = await request.formData(); } catch { return go("/not-subscribed/"); }
  if (String(form.get("website") || "").trim()) return go("/subscribed/");          // a bot filled the hidden field: nothing is sent
  const email = String(form.get("email_address") || "").trim();
  if (!KIT_FORM || email.length > 200 || !EMAIL.test(email)) return go("/not-subscribed/");
  try {
    const r = await fetch(`https://app.kit.com/forms/${KIT_FORM}/subscriptions`, {
      method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" },
      signal: AbortSignal.timeout(10000), body: JSON.stringify({ email_address: email }),
    });
    const out = await r.json();
    if (out.status === "success") return go("/subscribed/");
    if (typeof out.url === "string" && out.url.startsWith("https://app.kit.com/")) return go(out.url);   // Kit wants to check it's a person
  } catch (err) { console.error("Kit signup failed:", err.message); }
  return go("/not-subscribed/");
}
export const onRequestGet = () => new Response(null, { status: 303, headers: { Location: "/articles/#subscribe" } });
