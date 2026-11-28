"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { FreeNextCard } from "@/components/FreeNextCard";
import { speak } from "@/components/ReadAloud";
import { Stem } from "@/components/Stem";
import { vocabCopy } from "@/content/vocabulary";
import { pick } from "@/lib/gender";
import { postVocabAnswer } from "@/lib/postVocabAnswer";
import { useGender } from "@/lib/useGender";
import type { VocabCard } from "@/lib/vocab";

const OFFSET = 3; // a missed word comes back three cards later, once per round
const DONT_KNOW = -1;
const RECALL_MS = 2000; // a meaning card hides its options this long, so there is a moment to recall first

export function VocabClient({
  words,
  total,
  known,
  paid,
  header,
}: {
  words: VocabCard[];
  total: number;
  known: number;
  paid: boolean;
  header: ReactNode;
}) {
  const gender = useGender();
  const [queue, setQueue] = useState(words);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), RECALL_MS);
    return () => clearTimeout(t);
  }, [index]);

  if (total === 0) {
    return (
      <main className="mx-auto w-full max-w-xl px-4 pb-16 pt-4 sm:px-6">
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{vocabCopy.title}</h1>
        {header}
        <p className="mt-6 leading-relaxed opacity-80">{vocabCopy.empty}</p>
      </main>
    );
  }

  const done = index >= queue.length;
  const current = queue[index];
  const sentence = current?.kind === "sentence";
  const answered = picked !== null;

  function choose(i: number) {
    if (answered) return;
    setPicked(i);
    const knew = i === current.answer;
    postVocabAnswer(current.id, knew);
    // Missed: one more try later in this round (the copy in the queue is the marker that it already came back)
    if (!knew && queue.filter((c) => c.id === current.id).length === 1) {
      setQueue((q) => {
        const at = Math.min(index + 1 + OFFSET, q.length);
        return [...q.slice(0, at), current, ...q.slice(at)];
      });
    }
  }

  function next() {
    setIndex((i) => i + 1);
    setPicked(null);
    setReady(false);
  }

  function pronounce() {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    speak(current.word, () => {});
  }

  const progress = Math.round((known / total) * 100);

  return (
    <main className="mx-auto w-full max-w-xl px-4 pb-16 pt-4 sm:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{vocabCopy.title}</h1>
      <p className="mt-3 leading-relaxed opacity-80">{vocabCopy.intro}</p>

      {!paid && (
        <p className="mt-3 text-sm leading-relaxed opacity-70">
          זו טעימה חינמית, {total} מילים מהמאגר. כל אוצר המילים נפתח עם התשלום על הסמינר.
        </p>
      )}

      {header}

      <div className="mt-8">
        <div className="flex items-center justify-between text-sm">
          <span className="tabular-nums opacity-80">
            {known} מתוך {total} {vocabCopy.knownLabel}
          </span>
          {!done && (
            <span className="tabular-nums opacity-70">
              {vocabCopy.progress} {queue.length - index}
            </span>
          )}
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-fg/12">
          <span
            className="block h-full origin-right rounded-full bg-fg transition-transform duration-500 ease-enter"
            style={{ transform: `scaleX(${progress / 100})` }}
          />
        </div>
      </div>

      {done ? (
        <div className="mt-10 border border-line bg-white p-8 text-center shadow-card">
          <p className="font-hand text-3xl">{pick(gender, vocabCopy.roundDone)}</p>
          <p className="mt-3 leading-relaxed opacity-80">{pick(gender, vocabCopy.roundDoneText)}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 bg-fg px-7 py-3.5 font-semibold text-bg"
          >
            {vocabCopy.nextRound}
          </button>
          {!paid && (
            <Link href="/pricing" className="mt-4 block text-sm underline opacity-70">
              לפתיחת כל אוצר המילים
            </Link>
          )}
          {!paid && <FreeNextCard current="vocab" />}
        </div>
      ) : (
        <div key={index} className="rise mt-10 flex flex-col gap-5">
          <div className="relative flex min-h-56 flex-col items-center justify-center gap-4 border border-line bg-white p-8 text-center shadow-card">
            {/* In a sentence card, hearing the word would give the answer away */}
            {(!sentence || answered) && (
              <button
                type="button"
                onClick={pronounce}
                aria-label="השמעת המילה"
                className="absolute left-3 top-3 grid size-11 place-items-center rounded-full border border-line bg-white hover:bg-fg/5"
              >
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                  <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
                </svg>
              </button>
            )}
            <span className="text-sm opacity-70">{sentence ? vocabCopy.sentencePrompt : vocabCopy.meaningPrompt}</span>
            {sentence && current.blanked ? (
              <p dir="ltr" className="text-balance text-xl font-medium leading-relaxed sm:text-2xl">
                <Stem text={current.blanked.text} revealed={answered} fill={current.blanked.fill} />
              </p>
            ) : (
              <span dir="ltr" className="text-5xl font-bold tracking-tight sm:text-6xl">
                {current.word}
              </span>
            )}
          </div>

          <div className="grid gap-3">
            <div className="relative">
              {!sentence && !ready && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3" role="status">
                  <p className="font-semibold">{vocabCopy.recallWait}</p>
                  <span className="block h-1.5 w-40 overflow-hidden rounded-full bg-fg/12">
                    <span
                      className="block h-full origin-right rounded-full bg-fg"
                      style={{ animation: `drain ${RECALL_MS}ms linear forwards` }}
                    />
                  </span>
                </div>
              )}
              <div
                inert={!sentence && !ready}
                className={`grid gap-3 transition-opacity duration-300 ${sentence || ready ? "" : "opacity-0"}`}
              >
                {current.options.map((option, i) => {
                  const isAnswer = i === current.answer;
                  let style = "border-line bg-white hover:border-fg/30";
                  if (answered && isAnswer) style = "border-ok bg-ok/15";
                  else if (answered && i === picked) style = "border-coral bg-coral/15";
                  else if (answered) style = "border-line bg-white opacity-50";
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => choose(i)}
                      disabled={answered}
                      className={`flex min-h-14 items-center rounded-2xl border-2 px-5 py-3 text-start text-lg font-semibold transition-colors active:scale-[0.98] ${style}`}
                    >
                      <span dir={sentence ? "ltr" : undefined}>{option}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            {!answered && (
              <button
                type="button"
                onClick={() => choose(DONT_KNOW)}
                className="mt-2 min-h-14 border-2 border-fg px-6 py-3 text-lg font-semibold transition-transform hover:bg-fg/5 active:scale-[0.98]"
              >
                {vocabCopy.didntKnow}
              </button>
            )}
          </div>

          {answered && (
            <div className="rise flex flex-col gap-4">
              <div className="rounded-3xl bg-fg/5 p-5">
                <p className="font-semibold">
                  {picked === current.answer ? vocabCopy.correct : vocabCopy.wrong}{" "}
                  <bdi dir="ltr">{current.word}</bdi> = {current.translation}
                </p>
                {!sentence && (
                  <p dir="ltr" className="mt-3 text-left leading-relaxed opacity-90">
                    {current.blanked ? (
                      <Stem text={current.blanked.text} revealed fill={current.blanked.fill} />
                    ) : (
                      current.example
                    )}
                  </p>
                )}
              </div>
              <button type="button" onClick={next} className="bg-fg px-6 py-4 font-semibold text-bg">
                {index === queue.length - 1 ? vocabCopy.finish : vocabCopy.next}
              </button>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
