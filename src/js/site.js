(() => {
  const still = matchMedia("(prefers-reduced-motion:reduce)");
  document.documentElement.classList.add("js");

  // The hero's last sentence: each phrase rolls up and out as the next rises. Waits while it is pointed at, focused or off screen; stays on the first phrase when motion is off.
  const go = document.querySelector(".go"), HOLD = 4200, hold = document.querySelector(".hold"); let shown = true, held = false;
  const next = () => {
    if (held || still.matches || !shown || document.hidden || go.matches(":hover,:focus-visible")) { setTimeout(next, 800); return; }
    const now = go.querySelector(".on"), to = now.nextElementSibling || go.firstElementChild;
    go.querySelectorAll(".off").forEach((s) => s.classList.remove("off"));
    now.classList.replace("on", "off"); to.classList.add("on"); setTimeout(next, HOLD);
  };
  if (go) { new IntersectionObserver(([e]) => { shown = e.isIntersecting; }).observe(go); setTimeout(next, HOLD); }

  // Pause button beside it (WCAG 2.2.2); not needed, so not shown, when motion is off.
  if (hold) {
    const show = () => { hold.hidden = still.matches; }; show(); still.addEventListener("change", show);
    hold.addEventListener("click", () => { held = !held; hold.classList.toggle("held", held); hold.setAttribute("aria-label", held ? "Play the changing sentence" : "Pause the changing sentence"); });
  }

  // Lines that draw themselves the first time they come into view.
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("seen"); io.unobserve(e.target); } }), { threshold: 0.25 });
  document.querySelectorAll(".services li,.ways>div").forEach((e) => io.observe(e));
})();
