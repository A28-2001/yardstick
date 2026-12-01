import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const pages = readdirSync(new URL("docs/", root)).filter((f) => f.endsWith(".html"));
const VOID = new Set("area base br col embed hr img input link meta source track wbr".split(" "));
// Tags HTML lets an author leave open.
const OPTIONAL = new Set("p li dt dd tr td th thead tbody option".split(" "));

// A cut once deleted the opening tag of the table's frame and nothing noticed.
test("every opened tag is closed, in order", () => {
  for (const page of pages) {
    const html = read("docs/" + page)
      .replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, " "))
      .replace(/(<(script|style)\b[^>]*>)([\s\S]*?)(<\/\2>)/g, (m, a, t, b, c) => a + b.replace(/[^\n]/g, " ") + c);
    const stack = [];
    for (const m of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)\b[^>]*?(\/?)>/g)) {
      const tag = m[2].toLowerCase(), line = html.slice(0, m.index).split("\n").length;
      if (VOID.has(tag) || m[3]) continue;
      if (!m[1]) { stack.push([tag, line]); continue; }
      while (stack.length && stack.at(-1)[0] !== tag && OPTIONAL.has(stack.at(-1)[0])) stack.pop();
      assert.equal(stack.at(-1)?.[0], tag, `${page}:${line} </${tag}> closes ${stack.at(-1)}`);
      stack.pop();
    }
    assert.deepEqual(stack.filter(([t]) => !OPTIONAL.has(t)), [], `${page} leaves tags open`);
  }
});

test("links and buttons go somewhere", () => {
  for (const page of pages) {
    const html = read("docs/" + page);
    const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
    for (const m of html.matchAll(/href="#([^"]*)"/g)) assert.ok(ids.has(m[1]), `${page}: #${m[1]} goes nowhere`);
  }
});

// New text with an old cached style or script would look broken, so all carry one stamp.
test("styles and scripts share one version stamp", () => {
  const html = read("docs/index.html");
  const stamps = new Set([...html.matchAll(/\.(?:css|js)\?v=(\d+)"/g)].map((m) => m[1]));
  assert.equal(stamps.size, 1, [...stamps].join());
  assert.ok(!/(?:href|src)="(?:css|js)\/[^"?]+"/.test(html), "a style or script has no stamp");
  const map = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
  const mods = readdirSync(new URL("docs/js/", root)).filter((f) => f.endsWith(".js") && f !== "main.js");
  assert.deepEqual(Object.keys(map).sort(), mods.map((f) => "./js/" + f).sort());
});

// The first screen is meant to be read in seconds. This stops words creeping back.
test("first screen stays within its word budget", () => {
  const html = read("docs/index.html");
  const first = html.slice(html.indexOf('<header class="hero">'), html.indexOf("</header>"))
    .replace(/<svg[\s\S]*?<\/svg>/g, " ").replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ");
  const words = first.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  assert.ok(words <= 60, `first screen has ${words} words`);
});
