// First screen. "Ask once" shows one AI answer, which looks fine. "Ask four ways" shows all
// four, the one that disagrees, and how many mistakes that comparison catches. The page is
// complete without this script; it only reveals the toggle, so it loads on its own.

const hero = document.querySelector(".hero");
const tgl = hero.querySelector(".tgl");
const btns = [...tgl.querySelectorAll("button")];
const others = [...hero.querySelectorAll(".answers li:not(.odd)")];

btns.forEach((b) => b.addEventListener("click", () => {
  const once = b.dataset.ask === "once";
  hero.classList.add("used"); // the opening animation does not replay after this
  hero.classList.toggle("once", once);
  others.forEach((li) => li.setAttribute("aria-hidden", String(once)));
  btns.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
}));
tgl.classList.add("ready");
