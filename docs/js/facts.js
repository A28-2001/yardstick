// Every number the story shows, computed from runs.json, plus the few that come from
// analysis scripts rather than per-run data. The page fills each <span data-fact="key">
// from here; tests/facts.test.mjs checks the written HTML, these values and CLAIMS.md agree.

// cinema: "Which locations have 2 or more cinemas with capacity over 300?" Exactly one of
// its four answers is wrong (V2), and that one ran with no error at 95% stated confidence.
export const EXAMPLE_QID = "q9c1fa41f0fe4";

const NO_WARNING_CONF = 0.9;

const pct = (a, b) => Math.round((100 * a) / b) + "%";

export function noWarning(r) {
  return !r.ok && r.ran && r.conf !== null && r.conf >= NO_WARNING_CONF;
}

export function computeFacts(runs) {
  const wrong = runs.filter((r) => !r.ok);
  const nw = runs.filter(noWarning);
  const flagged = runs.filter((r) => r.flagged);
  const proj = nw.filter((r) => r.err === "wrong_projection");
  const strictWrong = wrong.length - proj.length;
  const strictNoWarning = nw.length - proj.length;
  const ex = Object.fromEntries(exampleRuns(runs).map((r) => [r.v, pct(r.conf, 1)]));
  return {
    total: runs.length,
    questions: new Set(runs.map((r) => r.qid)).size,
    wrong: wrong.length,
    silent: runs.filter((r) => r.silent).length,
    loud: wrong.filter((r) => !r.ran).length,
    confidentAll: runs.filter((r) => r.conf !== null && r.conf >= NO_WARNING_CONF).length,
    noWarning: nw.length,
    noWarningShare: pct(nw.length, wrong.length),
    caughtNoWarning: nw.filter((r) => r.flagged).length,
    missedNoWarning: nw.filter((r) => !r.flagged).length,
    warned: wrong.length - nw.length,
    flaggedRuns: flagged.length,
    flaggedShare: pct(flagged.length, runs.length),
    flaggedQuestions: new Set(flagged.map((r) => r.qid)).size,
    caught: wrong.filter((r) => r.flagged).length,
    missed: wrong.filter((r) => !r.flagged).length,
    missedLoud: wrong.filter((r) => !r.flagged && !r.ran).length,
    missedSilent: wrong.filter((r) => !r.flagged && r.silent).length,
    falseAlarms: flagged.filter((r) => r.ok).length,
    projectionNoWarning: proj.length,
    strictNoWarning,
    strictWrong,
    strictShare: pct(strictNoWarning, strictWrong),
    exV1: ex.V1, exV2: ex.V2, exV3: ex.V3, exV4: ex.V4,
  };
}

export function exampleRuns(runs) {
  return runs.filter((r) => r.qid === EXAMPLE_QID);
}

// From analysis scripts, not runs.json. Each names its CLAIMS.md row.
export const STATIC_FACTS = {
  fewshotComplexPts: "+8", //     "Few-shot lift (pre-registered)", results/primary_analysis.csv
  fewshotComplexP: "0.42", //     same row; mcnemar_p 0.424
  aucConfidence: "0.647", //      "Predicting correctness, AUC"
  aucAgreement: "0.861", //       same row
  routerAccuracy: "78.3%", //     "Difficulty routing accuracy"
  randomAverage: "75.5%", //      "Random routing at the same budget"
  listCost: "$0.17", //           "List-price cost of the 600 runs"
  balancedAccuracy: "84%", //     "Judged correctly on a balanced mix", used by the quiz scoreboard
};

// The text each fact must appear as in CLAIMS.md (checked by tests/facts.test.mjs).
export const CLAIMS_TEXT = {
  wrong: (f) => `| ${f.wrong} |`,
  silent: (f) => `${f.silent} of ${f.wrong}`,
  loud: (f) => `| ${f.loud}, all invented`,
  confidentAll: (f) => `${f.confidentAll} of ${f.total}`,
  noWarning: (f) => `${f.noWarning} of ${f.wrong}`,
  caughtNoWarning: (f) => `${f.caughtNoWarning} of ${f.noWarning}`,
  missedNoWarning: (f) => `${f.missedNoWarning} of ${f.noWarning}`,
  warned: (f) => `${f.warned} of ${f.wrong}`,
  exV2: (f) => `V2 answered County Wicklow at ${f.exV2}`,
  exV1: (f) => `V1 ${f.exV1}, V3 ${f.exV3}, V4 ${f.exV4}`,
  flaggedRuns: (f) => `${f.flaggedRuns} of ${f.total} outputs, ${f.flaggedShare}`,
  flaggedQuestions: (f) => `${f.flaggedQuestions} of ${f.questions}`,
  caught: (f) => `${f.caught} of ${f.wrong}`,
  missed: (f) => `${f.missed} of ${f.wrong}`,
  missedSilent: (f) => `${f.missedLoud} of them failed with an error; ${f.missedSilent} silent`,
  falseAlarms: (f) => `${f.falseAlarms} of ${f.flaggedRuns}`,
  projectionNoWarning: (f) => `${f.projectionNoWarning} of ${f.noWarning}`,
  strictNoWarning: (f) => `${f.strictNoWarning} of ${f.strictWrong} (${f.strictShare})`,
  fewshotComplexP: () => `p = ${STATIC_FACTS.fewshotComplexP}`,
  fewshotComplexPts: () => `complex ${STATIC_FACTS.fewshotComplexPts} pts`,
  aucConfidence: () => `stated confidence ${STATIC_FACTS.aucConfidence}`,
  aucAgreement: () => `agreement ${STATIC_FACTS.aucAgreement}`,
  routerAccuracy: () => `| ${STATIC_FACTS.routerAccuracy} at`,
  randomAverage: () => `average ${STATIC_FACTS.randomAverage}`,
  randomTie: () => "21.6% of draws tie or beat the router", // the page says "1 in 5"
  listCost: () => `| ${STATIC_FACTS.listCost} (`,
  balancedAccuracy: () => `| ${STATIC_FACTS.balancedAccuracy} of all 600 |`,
};
