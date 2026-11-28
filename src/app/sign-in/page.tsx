"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { emailOtp, signIn } from "@/lib/auth-client";
import { isValidIlPhone, phoneToSyntheticEmail } from "@/lib/phoneAuth";
import { OtpStep } from "@/components/OtpStep";
import { AuthShell, authInput as input } from "@/components/AuthShell";
import { GoogleButton } from "@/components/GoogleButton";
import { authCopy } from "@/content/copy";
import { safeNext } from "@/lib/safeNext";

function SignInForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [phone, setPhone] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const email = phoneToSyntheticEmail(phone);

  const SEND_FAILED = "לא הצלחנו לשלוח את הקוד. כדאי לבדוק את המספר ולנסות שוב עוד רגע.";
  async function sendCode() {
    const { error } = await emailOtp.sendVerificationOtp({ email, type: "sign-in" });
    return error ? SEND_FAILED : null;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!isValidIlPhone(phone)) {
      setError("בדקו את מספר הטלפון.");
      return;
    }
    setLoading(true);
    const err = await sendCode();
    setLoading(false);
    if (err) setError(err);
    else setSent(true);
  }

  async function verify(code: string) {
    const { error } = await signIn.emailOtp({ email, otp: code });
    return error ? "הקוד שגוי או שפג תוקפו. אפשר לבקש קוד חדש." : null;
  }

  return (
    <AuthShell>
      {error && !sent && <Image src="/login-fail.svg" alt="" width={2825} height={1910} className="mx-auto mb-4 h-auto w-56 sm:w-64" />}
      <div
        className="account-enter rounded-3xl border border-line bg-white p-7 shadow-[0_24px_48px_-20px_rgb(14_8_82/0.35)] sm:p-9"
        style={{ "--delay": "0ms" } as React.CSSProperties}
      >
        <h1 className="font-display text-center text-3xl font-bold">
          <mark className="pink">{authCopy.signInTitle}</mark>
        </h1>
        <p className="mt-4 text-center text-sm leading-relaxed opacity-70">{authCopy.signInSub}</p>

        <GoogleButton next={next} />

        {sent ? (
          <OtpStep phone={phone} onVerify={verify} onDone={() => router.push(next)} onResend={sendCode} onBack={() => setSent(false)} />
        ) : (
          <form onSubmit={onSubmit} className="mt-3 flex flex-col gap-3">
            <input
              type="tel"
              name="tel"
              autoComplete="tel"
              inputMode="tel"
              placeholder="מספר טלפון"
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              className={`${input} text-right`}
            />
            {error && <p role="alert" className="text-sm text-warn">{error}</p>}
            <button type="submit" disabled={loading} className="mt-3 rounded-full bg-fg px-6 py-3.5 font-semibold text-bg disabled:opacity-50">
              {loading ? "שולח קוד..." : "שלחו לי קוד בוואטסאפ"}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm opacity-70">
          עדיין אין לכם חשבון?{" "}
          <Link href={`/sign-up?next=${encodeURIComponent(next)}`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
            הרשמה
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

export default function SignInPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}
