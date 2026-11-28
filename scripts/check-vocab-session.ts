// Run from anglit/: npm run check:vocab
// The word-card schedule and cards (lib/vocab.ts): due order, boxes, blanks and wrong options.
import assert from "node:assert/strict";
import { approvedWords, blankExample, buildSession, freeWords, nextBox, toCard, type Progress } from "@/lib/vocab";

const words = approvedWords();
const DAY = 86_400_000;
const now = Date.now();

// blankExample builds a regex from the word without escaping
for (const w of words) assert.match(w.word, /^[a-z]+$/i, `${w.id} "${w.word}" is not letters only`);

assert.equal(nextBox(undefined, true), 1);
assert.equal(nextBox(undefined, false), 0);
assert.equal(nextBox(3, true), 3);
assert.equal(nextBox(2, false), 0);

// Due first (most overdue first), then new, then not yet due
const [a, b, c, d] = words;
const progress = new Map<string, Progress>([
  [a.id, { box: 3, updatedAt: new Date(now - DAY) }], // due in 6 days
  [b.id, { box: 1, updatedAt: new Date(now - 2 * DAY) }], // due a day ago
  [c.id, { box: 0, updatedAt: new Date(now - 60_000) }], // missed a minute ago: due
]);
const order = buildSession(progress, [a, b, c, d], now).map((w) => w.id);
assert.deepEqual(order, [b.id, c.id, d.id, a.id]);

assert.deepEqual(blankExample("contribute", "Every member of the team contributed to the project."), {
  text: "Every member of the team _____ to the project.",
  fill: "contributed",
});
assert.equal(blankExample("ordinary", "It was an ordinary day.")?.text, "It was a(n) _____ day.");
assert.equal(blankExample("ordinary", "An ordinary day.")?.text, "A(n) _____ day.");
assert.equal(blankExample("use","It is unusual."), null, "must not match inside another word");
assert.equal(blankExample("seek", "She sought help."), null, "irregular forms fall back to a meaning card");

let sentenceCards = 0;
for (const pool of [words, freeWords()]) {
  for (const w of pool) {
    for (const box of [undefined, 0, 1]) {
      const card = toCard(w, box, pool);
      assert.equal(card.options.length, 4, `${w.word}: ${card.options.length} options`);
      assert.equal(new Set(card.options).size, 4, `${w.word}: repeated option`);
      assert.equal(card.options[card.answer], card.kind === "sentence" ? w.word : w.translation);
      if (!box) assert.equal(card.kind, "meaning", `${w.word}: a new or missed word must start with its meaning`);
      if (card.kind === "sentence" && pool === words) sentenceCards++;
    }
  }
}
console.log(`vocab session ok: ${sentenceCards} of ${words.length} words can be asked in a sentence`);
