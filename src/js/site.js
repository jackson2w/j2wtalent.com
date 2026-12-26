(() => {
  const still = matchMedia("(prefers-reduced-motion:reduce)");
  document.documentElement.classList.add("js");

  // The hero's last sentence: each phrase rolls up and out as the next rises. Waits while it is pointed at, focused or off screen; stays on the first phrase when motion is off.
  const go = document.querySelector(".go"), HOLD = 4200; let shown = true;
  const next = () => {
    if (still.matches || !shown || document.hidden || go.matches(":hover,:focus-visible")) { setTimeout(next, 800); return; }
    const now = go.querySelector(".on"), to = now.nextElementSibling || go.firstElementChild;
    go.querySelectorAll(".off").forEach((s) => s.classList.remove("off"));
    now.classList.replace("on", "off"); to.classList.add("on"); setTimeout(next, HOLD);
  };
  if (go) { new IntersectionObserver(([e]) => { shown = e.isIntersecting; }).observe(go); setTimeout(next, HOLD); }

  // Lines that draw themselves the first time they come into view.
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("seen"); io.unobserve(e.target); } }), { threshold: 0.25 });
  document.querySelectorAll(".services li,.ways>div").forEach((e) => io.observe(e));
})();
