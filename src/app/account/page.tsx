import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { desc, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { examAttempts } from "@/db/schema";
import { scoreLevel } from "@/lib/scoreLevels";
import { FREE_QUESTION_COUNT } from "@/content/practiceFacts";
import { isStaffPhone, paidProducts } from "@/lib/access";
import { cohortOptionsFor } from "@/lib/cohorts";
import { MiniTile, PREVIEWS } from "@/components/MiniPreviews";
import { copy, accountVoice as v } from "@/content/copy";
import { pick } from "@/lib/gender";
import { UserAvatar } from "./UserAvatar";
import { SignOutButton } from "./SignOutButton";
import { CohortPicker } from "./CohortPicker";
import { StartChecklist } from "./StartChecklist";
import { ProgressCard } from "./ProgressCard";
import { SyncExamDate } from "./SyncExamDate";
import { daysUntil } from "@/lib/urgency";
import { WebinarTicket } from "@/components/WebinarTicket";

export default async function AccountPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in?next=/account");

  const [attempts, owned] = await Promise.all([
    db
      .select()
      .from(examAttempts)
      .where(eq(examAttempts.userId, session.user.id))
      .orderBy(desc(examAttempts.completedAt)),
    paidProducts(session.user.id),
  ]);
  // Staff phones see everything, like a paying member (same rule as hasPaidAccess)
  const paid = isStaffPhone(session.user.phone) || owned.some((p) => p !== "webinar");
  const course = owned.includes("course");

  // attempts are newest first, so the last open test is the first one taken: the baseline
  const openTest = attempts.findLast((a) => a.kind === "open");
  // The student's highest score after the first test: a later 125 never hides an earlier 130
  const bestTest = attempts.filter((a) => a.id !== openTest?.id).reduce<(typeof attempts)[number] | undefined>((best, a) => (!best || a.estimatedScore > best.estimatedScore ? a : best), undefined);
  const closeTest = bestTest;
  const latestTest = bestTest;
  const cohort = course ? await cohortOptionsFor(session.user.id) : null;
  const g = session.user.gender;

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4 py-12 sm:px-6">
      <header className="account-enter" style={delayStyle(0)}>
        <div className="flex items-center gap-4">
          <h1 className="font-display text-4xl font-bold leading-tight sm:text-5xl">
            שלום, <span>{session.user.name}</span>
          </h1>
          {/* Seeded by user id: same user always gets the same avatar, and no personal data leaves the page */}
          <UserAvatar seed={session.user.id} />
        </div>
        <p className="mt-3 text-lg opacity-70">איזה תרגול נעשה היום?</p>
      </header>

      {owned.includes("webinar") && <WebinarTicket />}

      {!paid && (
        <div className="account-enter mt-8 rounded-3xl border border-line bg-white shadow-card p-5" style={delayStyle(60)}>
          <p className="font-semibold">{pick(g, v.unpaidTitle)}</p>
          <p className="mt-1 text-sm opacity-70">{copy.accountUnpaidBannerText}</p>
          <Link
            href="/pricing"
            className="mt-4 flex w-full items-center justify-center rounded-full bg-fg px-5 py-3 font-semibold text-bg"
          >
            {copy.accountUnpaidBannerCta}
          </Link>
        </div>
      )}

      {paid && (
        <div className="account-enter" style={delayStyle(60)}>
          <ProgressCard
            open={openTest?.estimatedScore ?? null}
            latest={latestTest?.estimatedScore ?? null}
            prior={session.user.priorScore ?? null}
            target={session.user.targetScore ?? null}
            daysLeft={daysUntil(session.user.examDate, new Date().getTime())}
            gender={g ?? null}
          />
          <SyncExamDate date={session.user.examDate ?? null} />
        </div>
      )}

      <nav className="mt-8 grid grid-cols-2 gap-3" aria-label="אזורי הלימוד">
        <Tile delay={120} href={paid ? "/exam" : "/pricing"} title="מבחנים" text={paid ? "מבחן חדש בכל פעם" : copy.accountLockedLabel} badge={paid && attempts.length > 0 ? `${attempts.length} ניסיונות` : undefined} locked={!paid} preview={PREVIEWS.exams} />
        <Tile delay={180} href="/practice" title="תרגול חופשי" text={paid ? "כל סוגי השאלות, עם הסבר" : `${FREE_QUESTION_COUNT} שאלות חינם לדוגמה`} badge={paid ? undefined : "חינם"} locked={false} preview={PREVIEWS.sentence} />
        <Tile delay={240} href={paid ? "/vocabulary" : "/pricing"} title="אוצר מילים" text={paid ? "לפי רמת השליטה שלכם" : copy.accountLockedLabel} locked={!paid} preview={PREVIEWS.vocab} />
        <Tile
          delay={300}
          href={course ? "#cohort" : "/pricing"}
          title="המחזור שלי"
          text={!course ? "לתלמידי \"7 ימים לאמירנט\" בלבד" : cohort?.joinedLabel ? `${pick(g, v.joined)}${cohort.joinedLabel}` : pick(g, v.cohortPick)}
          locked={!course}
          preview={PREVIEWS.cohort}
        />
      </nav>

      <StartChecklist
        steps={[
          { label: pick(g, v.stepPay), done: paid, href: "/pricing" },
          // Only course students pick a cohort; practice-only members skip this step
          ...(course ? [{ label: pick(g, v.stepCohort), done: !!cohort?.joinedLabel, href: "#cohort" }] : []),
          ...(paid ? [{ label: pick(g, v.stepOpen), done: !!openTest, href: "/exam" }] : []),
        ]}
      />

      {cohort && (
        <section id="cohort" className="account-enter mt-10 scroll-mt-8" style={delayStyle(360)}>
          <CohortPicker options={cohort.options} joinedLabel={cohort.joinedLabel} />
        </section>
      )}

      {(openTest || closeTest) && (
        <section className="account-enter mt-10" style={delayStyle(420)}>
          <h2 className="font-display text-xl font-bold">{pick(g, v.results)}</h2>
          <div className="mt-4 flex flex-col gap-3">
            {openTest && <ResultCard title="מבחן פתיחה" attempt={openTest} g={g} />}
            {closeTest && <ResultCard title="הגבוה ביותר" attempt={closeTest} g={g} />}
          </div>
        </section>
      )}

      {/* Empty state: a paid member with no results yet gets a clear next step, not a blank space */}
      {paid && !openTest && !closeTest && (
        <section className="account-enter mt-10" style={delayStyle(420)}>
          <h2 className="font-display text-xl font-bold">{pick(g, v.results)}</h2>
          <div className="mt-4 rounded-3xl border border-dashed border-line p-6 text-center">
            <Image src="/studying-with-clock.svg" alt="" width={2775} height={1860} className="mx-auto mb-4 h-auto w-48 sm:w-56" />
            <p className="font-semibold">עוד אין תוצאות מבחן</p>
            <p className="mt-1 text-sm leading-relaxed opacity-70">כשתסיימו מבחן, התוצאה והרמה שלכם יופיעו כאן.</p>
            <Link href="/exam" className="mt-5 inline-flex rounded-full border border-fg/25 px-5 py-2.5 text-sm font-semibold hover:bg-fg/5">
              למבחנים
            </Link>
          </div>
        </section>
      )}

      <SignOutButton className="mt-12 self-start rounded-full border border-fg/25 px-6 py-3 font-semibold hover:bg-fg/5" />
    </div>
  );
}

function Tile({
  href,
  title,
  text,
  badge,
  locked,
  delay,
  preview,
}: {
  href: string;
  title: string;
  text: string;
  badge?: string;
  locked: boolean;
  delay: number;
  preview: ReactNode;
}) {
  return (
    <div className="account-enter account-tile flex" style={delayStyle(delay)}>
      <MiniTile href={href} title={title} text={text} aside={badge ?? ""} locked={locked}>
        {preview}
      </MiniTile>
    </div>
  );
}

function delayStyle(ms: number): CSSProperties {
  return { "--delay": `${ms}ms` } as CSSProperties;
}

function ResultCard({ title, attempt, g }: { title: string; attempt: typeof examAttempts.$inferSelect; g: string | null | undefined }) {
  const level = scoreLevel(attempt.estimatedScore);
  return (
    <div className="rounded-3xl border border-line bg-white shadow-card p-5">
      <div className="flex items-center justify-between">
        <p className="font-semibold">{title}</p>
        <p className="text-2xl font-bold tabular-nums">{attempt.estimatedScore}</p>
      </div>
      <p className="mt-1 text-sm opacity-70">
        {level.label} · {attempt.rawCorrect}/{attempt.totalQuestions} נכונות
      </p>
      <Link href={`/exam/review/${attempt.id}`} className="mt-1 flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">
        {pick(g, v.seeMistakes)}
      </Link>
    </div>
  );
}
