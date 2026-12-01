// Scroll behaviour. Normal scrolling throughout: nothing here intercepts or changes
// the scroll, it only reacts to it. At most two depth layers per screen (the
// headline and the marked answer on the first screen, the heading against its picture in
// each chapter).

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Calls onStep(n) when a different step crosses the trigger line. A plain scroll
// listener rather than IntersectionObserver: it is deterministic, cheap for a dozen
// boxes, and keeps working where observers are throttled.
const isPhone = () => matchMedia("(max-width: 820px)").matches;

export function observeSteps(scrolly, onStep) {
  const steps = [...scrolly.querySelectorAll(".stp")];
  let current = 0;
  const check = () => {
    // On a phone the graphic pins to the top half, so the line sits lower, where the
    // step text is visible below the graphic.
    const line = innerHeight * (isPhone() ? 0.7 : 0.55);
    let n = 1;
    for (const st of steps) if (st.getBoundingClientRect().top <= line) n = Number(st.dataset.step);
    if (n === current) return;
    current = n;
    steps.forEach((st) => st.classList.toggle("on", Number(st.dataset.step) === n));
    onStep(n);
  };
  addEventListener("scroll", check, { passive: true });
  addEventListener("resize", check);
  check();
}

export function parallax() {
  if (reducedMotion()) return;
  const title = document.querySelector(".hero h1"), odd = document.querySelector(".answers .odd b");
  const heads = [...document.querySelectorAll(".chead h2")];
  let queued = false;
  const frame = () => {
    queued = false;
    const y = scrollY, vh = innerHeight;
    if (y < vh * 1.2) { title.style.translate = `0 ${y * 0.1}px`; odd.style.translate = `0 ${y * 0.07}px`; }
    for (const el of heads) {
      const top = el.parentElement.getBoundingClientRect().top;
      if (top < vh * 1.2 && top > -vh * 0.4) el.style.translate = `0 ${Math.max(-26, Math.min(26, (top - vh / 2) * 0.07))}px`;
    }
  };
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(frame); } }, { passive: true });
  frame();
}

// The bar under the first screen: it starts all red, then the caught part fills in as it
// scrolls into view. Without this script, or with reduced motion, it is simply drawn.
export function revealResult() {
  const el = document.querySelector(".result");
  if (reducedMotion() || el.getBoundingClientRect().top < innerHeight * 0.75) return;
  el.classList.add("wait");
  const check = () => {
    if (el.getBoundingClientRect().top > innerHeight * 0.75) return;
    el.classList.remove("wait");
    removeEventListener("scroll", check);
  };
  addEventListener("scroll", check, { passive: true });
}
