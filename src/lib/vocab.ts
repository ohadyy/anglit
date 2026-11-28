import { vocabulary, type VocabWord } from "@/content/vocabulary";
import { FREE_WORD_LIMIT } from "@/content/practiceFacts";
import { randomOrder } from "@/lib/random";

const SESSION_SIZE = 10;
export const MAX_BOX = 3;
// Days until a word comes back, by box. Box 0 = missed last time, so it is due at once.
const INTERVAL_DAYS = [0, 1, 3, 7];
// A word practiced at 21:00 is due again the next evening, not only after 21:00
const SLACK_HOURS = 4;
const HOUR = 3_600_000;

export type Progress = { box: number; updatedAt: Date };

/** One card of a round. A sentence card blanks the word inside its example, like sentence completion. */
export type VocabCard = {
  id: string;
  word: string;
  translation: string;
  example: string;
  kind: "meaning" | "sentence";
  /** The example with the word as "_____" and the word's form there ("contributed"), when it can be found */
  blanked?: { text: string; fill: string };
  /** Hebrew meanings (meaning card) or English words (sentence card); the answer is options[answer] */
  options: string[];
  answer: number;
};

export function approvedWords(): VocabWord[] {
  return vocabulary.filter((w) => w.status === "approved");
}

/** The first words of the bank: all that visitors without payment get, everywhere it's used */
export function freeWords(): VocabWord[] {
  return approvedWords().slice(0, FREE_WORD_LIMIT);
}

export function dueAt(p: Progress): number {
  return p.updatedAt.getTime() + (INTERVAL_DAYS[Math.min(p.box, MAX_BOX)] * 24 - SLACK_HOURS) * HOUR;
}

// Due words first (longest overdue first), then words never practiced, then the rest by
// how soon they are due, so a narrow filter still has something to practice.
export function buildSession(progress: Map<string, Progress>, words: VocabWord[], now = Date.now()): VocabWord[] {
  const key = (w: VocabWord): [number, number] => {
    const p = progress.get(w.id);
    if (!p) return [1, 0];
    const due = dueAt(p);
    return [due <= now ? 0 : 2, due];
  };
  // Shuffle first: the sort is stable, so new words would otherwise stay in file (A-B-C) order.
  return randomOrder(words)
    .map((w) => ({ w, k: key(w) }))
    .sort((a, b) => a.k[0] - b.k[0] || a.k[1] - b.k[1])
    .slice(0, SESSION_SIZE)
    .map(({ w }) => w);
}

/** Known: one box up. Missed: back to box 0, which is due in the next round. */
export function nextBox(current: number | undefined, knew: boolean): number {
  return knew ? Math.min((current ?? 0) + 1, MAX_BOX) : 0;
}

// Regular forms only (contributes, contributed, studies, admitted). Irregular ones ("sought")
// are not found, so that word gets a meaning card instead.
function forms(word: string): string[] {
  const w = word.toLowerCase();
  const out = [w, `${w}s`, `${w}es`, `${w}d`, `${w}ed`, `${w}ing`];
  if (w.endsWith("e")) out.push(`${w.slice(0, -1)}ing`);
  if (/[^aeiou]y$/.test(w)) out.push(`${w.slice(0, -1)}ies`, `${w.slice(0, -1)}ied`);
  if (/[^aeiou][aeiou][bdgklmnprt]$/.test(w)) out.push(`${w}${w.at(-1)}ed`, `${w}${w.at(-1)}ing`);
  return out;
}

/** The example with the word blanked out, or null when the word is not there exactly once in a form we can spot */
export function blankExample(word: string, example: string): { text: string; fill: string } | null {
  // Words in the bank are letters only (checked in scripts/check-vocab-session.ts), so no escaping is needed
  const matches = [...example.matchAll(new RegExp(`\\b(?:${forms(word).join("|")})\\b`, "gi"))];
  if (matches.length !== 1) return null;
  const m = matches[0];
  // "an _____ day" would give away a word that starts with a vowel, so both articles become "a(n)"
  const before = example.slice(0, m.index).replace(/\b(a)n? $/i, "$1(n) ");
  return { text: before + "_____" + example.slice(m.index + m[0].length), fill: m[0] };
}

const meaningParts = (translation: string) => translation.split(/[,;]/).map((s) => s.trim()).filter(Boolean);

// Three wrong options, same part of speech when possible. A word that shares a Hebrew meaning with
// the answer (achieve / obtain, both "להשיג") is never one of them, since it would also be right.
function distractors(target: VocabWord, pool: VocabWord[], label: (w: VocabWord) => string): VocabWord[] {
  const mine = new Set(meaningParts(target.translation));
  const fits = pool.filter((o) => o.word !== target.word && !meaningParts(o.translation).some((p) => mine.has(p)));
  const ordered = [
    ...randomOrder(fits.filter((o) => o.category === target.category)),
    ...randomOrder(fits.filter((o) => o.category !== target.category)),
  ];
  const picked: VocabWord[] = [];
  const labels = new Set([label(target)]);
  for (const o of ordered) {
    if (picked.length === 3) break;
    if (labels.has(label(o))) continue;
    labels.add(label(o));
    picked.push(o);
  }
  return picked;
}

/** A word that was already answered right once gets a sentence card; a new or missed one learns its meaning first */
export function toCard(w: VocabWord, box: number | undefined, pool: VocabWord[]): VocabCard {
  const blanked = blankExample(w.word, w.example);
  const kind = box && blanked ? "sentence" : "meaning";
  const label = (o: VocabWord) => (kind === "sentence" ? o.word : o.translation);
  const options = randomOrder([w, ...distractors(w, pool, label)]);
  const { id, word, translation, example } = w;
  return {
    id,
    word,
    translation,
    example,
    kind,
    ...(blanked && { blanked }),
    options: options.map(label),
    answer: options.indexOf(w),
  };
}
