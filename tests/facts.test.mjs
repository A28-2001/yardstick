import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { computeFacts, STATIC_FACTS, CLAIMS_TEXT, exampleRuns } from "../docs/js/facts.js";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const runs = JSON.parse(read("docs/data/runs.json")).runs;
const facts = computeFacts(runs);
const all = { ...facts, ...STATIC_FACTS };

test("facts computed from runs.json equal the verified values", () => {
  assert.deepEqual(facts, {
    total: 600, questions: 150, wrong: 104, silent: 93, loud: 11, confidentAll: 581,
    noWarning: 84, noWarningShare: "81%", caughtNoWarning: 77, missedNoWarning: 7, warned: 20,
    flaggedRuns: 168, flaggedShare: "28%", flaggedQuestions: 42,
    caught: 87, missed: 17, missedLoud: 9, missedSilent: 8, falseAlarms: 81,
    projectionNoWarning: 11, strictNoWarning: 73, strictWrong: 93, strictShare: "78%",
    exV1: "100%", exV2: "95%", exV3: "100%", exV4: "90%",
  });
});

test("first-screen example: exactly one wrong answer, with no error and 90% or more", () => {
  const ex = Object.fromEntries(exampleRuns(runs).map((r) => [r.v, r]));
  assert.deepEqual(Object.values(ex).filter((r) => !r.ok).map((r) => r.v), ["V2"]);
  assert.ok(ex.V2.silent && ex.V2.conf >= 0.9 && ex.V2.err !== "wrong_projection");
  assert.ok(Object.values(ex).every((r) => r.flagged));
  // the line "A right answer said 90%" and the marked part of the query
  assert.ok(ex.V4.ok && ex.V4.conf < ex.V2.conf);
  assert.ok(ex.V2.sql.includes("JOIN schedule AS T2 ON T1.cinema_id = T2.cinema_id"));
});

test('"about half" of flagged answers were right', () => {
  const share = facts.falseAlarms / facts.flaggedRuns;
  assert.ok(share > 0.45 && share < 0.55, String(share));
});

test("the bars are drawn to the data", () => {
  const html = read("docs/index.html");
  const bars = [...html.matchAll(/<span class="rule[^"]*">([\s\S]*?)<\/span>\s*(?=<span class="(?:bl|axis)")/g)].map((m) => m[1]);
  assert.equal(bars.length, 2);
  for (const bar of bars) {
    const widths = [...bar.matchAll(/--n:(\d+)/g)].map((m) => Number(m[1]));
    assert.equal(widths.reduce((x, y) => x + y, 0), facts.wrong, "each bar adds up to every wrong answer");
  }
  const labelled = [...html.matchAll(/style="--n:(\d+)"><em><span data-fact="(\w+)">/g)];
  assert.equal(labelled.length, 4);
  for (const [, n, key] of labelled) assert.equal(Number(n), facts[key], key);
});

test('"caught 9 in 10 of those" in the headline', () => {
  const share = facts.caughtNoWarning / facts.noWarning;
  assert.ok(share >= 0.9 && share < 0.95, String(share));
});

test("every fact appears in CLAIMS.md", () => {
  const claims = read("CLAIMS.md");
  for (const [key, text] of Object.entries(CLAIMS_TEXT)) {
    assert.ok(claims.includes(text(facts)), `${key}: "${text(facts)}" not found in CLAIMS.md`);
  }
});

test("every data-fact value written in the pages equals the computed value", () => {
  const pages = readdirSync(new URL("docs/", root)).filter((f) => f.endsWith(".html"));
  for (const page of pages) {
    const html = read("docs/" + page);
    for (const m of html.matchAll(/data-fact="([A-Za-z]+)"[^>]*>([^<]*)</g)) {
      assert.ok(m[1] in all, `${page}: unknown fact "${m[1]}"`);
      assert.equal(m[2], String(all[m[1]]), `${page}: ${m[1]} written as "${m[2]}"`);
    }
  }
});
