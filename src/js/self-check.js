// The self-check on /self-check/. Everything happens on this page: no answer is stored or sent.
(() => {
  const form = document.getElementById("check"), result = document.getElementById("result"); if (!form) return;
  const status = form.querySelector(".form-status"), sets = [...form.querySelectorAll("fieldset")];
  const picked = (f) => f.querySelector("input:checked")?.value;
  const show = () => {
    form.querySelectorAll("[data-area]").forEach((a) => {
      const gap = [...a.querySelectorAll("fieldset")].some((f) => picked(f) !== "Yes"), row = result.querySelector(`[data-for="${a.dataset.area}"]`);
      row.querySelectorAll(".gap").forEach((p) => { p.hidden = !gap; }); row.querySelector(".clear").hidden = gap;
    });
    result.hidden = false; document.getElementById("asks").classList.add("on");
  };
  form.addEventListener("submit", (e) => {
    e.preventDefault(); const left = sets.filter((f) => !picked(f));
    if (left.length) { status.textContent = left.length === 1 ? "One question left." : `${left.length} questions left.`; left[0].querySelector("input").focus(); return; }
    status.textContent = ""; show(); result.focus({ preventScroll: true }); result.scrollIntoView();
  });
  form.addEventListener("change", () => { status.textContent = ""; if (!result.hidden) { if (sets.every(picked)) show(); } });
})();
