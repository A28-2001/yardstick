// Quiz logic. Pure functions here (pool building, shuffling) so tests/quiz.test.mjs can
// check them under Node; the DOM rendering is added in the page phase.

import { EXAMPLE_QID } from "./facts.js";

export const QN = 6;

export function shuffle(a, rng = Math.random) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Readable examples only, and a deliberate mix: if every round were a failure the
// honest answer would just be "no" every time. Excluded:
//  - wrong_projection: right information with an extra or missing column; scored wrong
//    under strict matching, but a reader would fairly call it right.
//  - the first-screen example, which the reader has already seen answered.
export function eligible(r) {
  return Boolean(r.sql && r.gold && r.ran) &&
    r.sql.length < 190 && r.gold.length < 190 && r.q.length < 120 &&
    r.err !== "wrong_projection" && r.qid !== EXAMPLE_QID;
}

// Three wrong and three right, then shuffled. A fixed alternating order could be
// learned and scored perfectly without reading any SQL.
export function buildPool(runs, rng = Math.random) {
  const pool = runs.filter(eligible);
  const bad = shuffle(pool.filter((r) => r.silent), rng);
  const good = shuffle(pool.filter((r) => r.ok), rng);
  const half = QN >> 1;
  return shuffle(bad.slice(0, half).concat(good.slice(0, QN - half)), rng);
}

/* ------------------------------------------------------------------ the page */
import { STATIC_FACTS, computeFacts } from "./facts.js";

const el = (t, cls, txt) => { const e = document.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

export function initQuiz(runs) {
  const host = document.getElementById("quiz");
  const prog = document.getElementById("qprog");
  if (!runs) {
    host.innerHTML = '<div class="nodata">Couldn\'t load the data for the quiz.</div>';
    return;
  }
  const facts = computeFacts(runs);
  let pool = buildPool(runs), qi = 0, score = [], answered = false, started = false;

  function start() {
    host.innerHTML = ""; prog.textContent = "";
    const w = el("div", "start");
    w.appendChild(el("p", null, "Does each query return the right rows?"));
    const go = el("button", "go", "Start"); go.type = "button";
    go.onclick = () => { started = true; qi = 0; score = []; round(); };
    w.appendChild(go);
    const m = el("div", "meta"); m.innerHTML = "About a minute. <kbd>Y</kbd> right <kbd>N</kbd> wrong <kbd>Enter</kbd> next";
    w.appendChild(m);
    host.appendChild(w);
  }

  function keyHint(stage) {
    const k = el("div", "keys");
    k.innerHTML = stage === "next" ? "<span><kbd>Enter</kbd>next</span>"
      : "<span><kbd>Y</kbd>right</span> <span><kbd>N</kbd>wrong</span>";
    return k;
  }

  function strip() {
    const s = el("div", "score"), d = el("div", "pips");
    for (let i = 0; i < QN; i++) d.appendChild(el("span", "pip" + (score[i] === true ? " rt" : score[i] === false ? " wr" : "")));
    s.appendChild(d);
    if (score.length) s.appendChild(el("span", null, score.filter((x) => x).length + " of " + score.length));
    return s;
  }

  function round() {
    host.innerHTML = "";
    if (qi >= pool.length) return final();
    prog.textContent = (qi + 1) + " of " + QN;
    const r = pool[qi]; answered = false;
    const meta = el("div", "qmeta");
    [r.t, r.db, r.m + " model"].forEach((t) => meta.appendChild(el("span", "chip", t)));
    host.appendChild(meta);
    host.appendChild(el("div", "ask", r.q));
    const pre = el("pre", "sql"); pre.textContent = r.sql; host.appendChild(pre);
    const ch = el("div", "choices");
    const yes = el("button", null, "Right rows"), no = el("button", null, "Wrong rows");
    yes.type = no.type = "button";
    yes.onclick = () => answer(true); no.onclick = () => answer(false);
    ch.append(yes, no); host.appendChild(ch);
    host.appendChild(keyHint("answer"));
    host.appendChild(strip());
  }

  function answer(saidRight) {
    if (answered) return; answered = true;
    const r = pool[qi], right = saidRight === r.ok;
    score[qi] = right;
    host.querySelectorAll(".choices button").forEach((b) => { b.disabled = true; });
    const rev = el("div", "reveal");
    rev.appendChild(el("p", "verdict " + (right ? "rt" : "wr"),
      (right ? "Correct. " : "Not quite. ") + (r.ok ? "It returns the right rows." : "It is wrong, and it ran with no error.")));
    const side = el("div", "side");
    const a = el("div"); a.appendChild(el("div", "lb", "Human, " + r.grows + (r.grows === 1 ? " row" : " rows")));
    const ac = el("code"); ac.textContent = r.gold; a.appendChild(ac);
    const b = el("div"); b.appendChild(el("div", "lb", "AI, " + (r.prows == null ? "n/a" : r.prows + (r.prows === 1 ? " row" : " rows")) + (r.conf != null ? ", " + Math.round(r.conf * 100) + "% sure" : "")));
    const bc = el("code"); bc.textContent = r.sql; b.appendChild(bc);
    side.append(a, b); rev.appendChild(side);
    const nx = el("div", "choices");
    const btn = el("button", null, qi + 1 >= pool.length ? "See the result" : "Next"); btn.type = "button";
    btn.onclick = () => { qi++; round(); };
    nx.appendChild(btn); rev.appendChild(nx); rev.appendChild(keyHint("next"));
    host.appendChild(rev); host.appendChild(strip());
    btn.focus({ preventScroll: true });
  }

  function final() {
    prog.textContent = "done";
    const n = score.filter((x) => x).length, pct = Math.round((100 * n) / score.length);
    const mech = parseInt(STATIC_FACTS.balancedAccuracy, 10);
    const box = el("div", "final");
    const h = el("p"); h.innerHTML = "<b>You got " + n + " of " + score.length + ".</b>";
    box.appendChild(h);
    const board = el("div", "board");
    [["You", pct, "you"], ["Guessing", 50, "chance"], ["Comparing four answers", mech, "mech"]].forEach(([lab, v, cls]) => {
      const row = el("div", "brow"), track = el("div", "btrack"), fill = el("div", "bfill " + cls);
      track.appendChild(fill);
      row.append(el("div", null, lab), track, el("div", "bval", v + "%"));
      board.appendChild(row);
      setTimeout(() => { fill.style.width = v + "%"; }, 60);
    });
    board.appendChild(el("p", "hint", "Comparing is measured on all 600 answers, weighing right and wrong equally. It needs no correct answer. It caught " + facts.caught + " of " + facts.wrong + " mistakes and flagged " + facts.falseAlarms + " right answers."));
    box.appendChild(board);
    const share = el("div", "shareRow");
    const sb = el("button", null, "Copy my result"), again = el("button", null, "Try six more");
    sb.type = again.type = "button";
    sb.onclick = () => {
      const txt = "I scored " + n + "/" + score.length + " spotting wrong AI-written SQL by eye. Yardstick, a pre-registered test of 600 AI answers: " + location.href.split("#")[0];
      const done = () => { let s = share.querySelector(".said"); if (!s) { s = el("span", "said"); share.appendChild(s); } s.textContent = "copied"; setTimeout(() => { s.textContent = ""; }, 2200); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, () => {});
    };
    again.onclick = () => { pool = buildPool(runs); start(); };
    share.append(sb, again); box.appendChild(share);
    host.appendChild(box); host.appendChild(strip());
  }

  document.addEventListener("keydown", (e) => {
    const t = e.target;
    if (!started || (t && (t.tagName === "TEXTAREA" || t.tagName === "INPUT" || t.tagName === "SELECT"))) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (!answered) {
      const b = host.querySelectorAll(".choices button");
      if (b.length === 2 && k === "y") { e.preventDefault(); b[0].click(); return; }
      if (b.length === 2 && k === "n") { e.preventDefault(); b[1].click(); return; }
    }
    if (k === "enter" || k === "arrowright") {
      const nxt = host.querySelector(".reveal .choices button");
      if (nxt) { e.preventDefault(); nxt.click(); }
    }
  });

  start();
}
