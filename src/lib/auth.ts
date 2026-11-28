import { betterAuth } from "better-auth";
import { emailOTP } from "better-auth/plugins";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";
import { contactLines, notify } from "@/lib/ntfy";
import { normalizePhone } from "@/lib/phoneAuth";
import { sendLoginCode } from "@/lib/whatsapp";

// Login is a one-time WhatsApp code to the phone number (or Google). Better Auth still wants an email,
// so the phone number is normalized into a synthetic "<digits>@phone.local" address (src/lib/phoneAuth.ts).
// `phone` is stored as its own real field too. `birthDate` is kept only for old accounts; it was never a password.
export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg" }),
  // No password sign-in or sign-up: an account is created and signed in only by a verified WhatsApp code (emailOTP below).
  emailAndPassword: { enabled: false },
  plugins: [
    // The sign-in code goes out on WhatsApp. The "email" is the synthetic phone address, so the number comes from it.
    // The same call signs in an existing user and creates a new one (with name and the other sign-up fields).
    emailOTP({
      otpLength: 4,
      expiresIn: 120,
      allowedAttempts: 5,
      storeOTP: "hashed",
      async sendVerificationOTP({ email, otp }) {
        if (!email.endsWith("@phone.local")) throw new Error("not a phone address");
        await sendLoginCode(email.slice(0, -"@phone.local".length), otp);
      },
    }),
  ],
  // Google users arrive without phone/birth date; /complete-profile collects them
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },
  // Five sign-in attempts per 15 minutes, stored in the database so the count is shared
  // by all serverless instances (the default in-memory counter is per instance)
  rateLimit: {
    enabled: true,
    window: 15 * 60,
    max: 100,
    storage: "database",
    customRules: {
      "/sign-in/email": { window: 15 * 60, max: 5 },
      // A code costs a WhatsApp message and each one can be guessed 5 times: keep both slow
      "/email-otp/send-verification-otp": { window: 10 * 60, max: 5 },
      "/sign-in/email-otp": { window: 15 * 60, max: 10 },
      // Same window as sign-in, looser cap — stops phone-number enumeration
      // and spam account creation without blocking a real signup burst.
      "/sign-up/email": { window: 15 * 60, max: 10 },
    },
  },
  // The browser cookie keeps the expiry it got at sign-in: server pages refresh the DB row first, and a
  // server component cannot write cookies, so the sliding refresh never reached the browser and everyone
  // was signed out exactly 7 days after logging in. A long fixed window avoids that.
  session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 * 30 },
  // Vercel sets this header itself (a visitor cannot forge it). Without a readable IP every visitor shared ONE
  // rate-limit bucket, so five code requests from anyone in ten minutes blocked everybody.
  advanced: { ipAddress: { ipAddressHeaders: ["x-vercel-forwarded-for", "x-forwarded-for"] } },
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  user: {
    additionalFields: {
      phone: { type: "string", required: false, unique: true },
      birthDate: { type: "string", required: false },
      termsAccepted: { type: "boolean", required: false, defaultValue: false, input: true },
      marketingConsent: { type: "boolean", required: false, defaultValue: false, input: true },
      // Asked in /onboarding before sign-up, so follow-up WhatsApp messages can
      // reference a real date/score instead of being generic. Both optional — most people
      // signing up haven't taken the exam yet or don't know a date.
      examDate: { type: "string", required: false, input: true },
      priorScore: { type: "number", required: false, input: true },
      // The score the student is aiming for, asked in /onboarding before sign-up
      targetScore: { type: "number", required: false, input: true },
      // "f" or "m": the wording of the logged-in site follows it (lib/gender.ts)
      gender: { type: "string", required: false, input: true },
    },
  },
  databaseHooks: {
    user: {
      // The phone number decides the staff role and paid access, so for a phone account it always comes from the
      // verified address, never from a field the browser sent along.
      create: {
        before: async (data) => {
          if (!data.email.endsWith("@phone.local")) return { data };
          return { data: { ...data, phone: normalizePhone(data.email.slice(0, -"@phone.local".length)) } };
        },
        // Speed to lead: whoever signs up and then stalls at checkout can be called within minutes
        after: async (u) => {
          await notify("New signup - Anglit", contactLines(u.name, (u as { phone?: string }).phone), "bust_in_silhouette");
        },
      },
      update: {
        // The phone number decides the login and the staff role, and the birth date is the password.
        // A signed-in user must not be able to change either one through the update endpoint.
        before: async (data) => {
          if ("phone" in data || "birthDate" in data) return false;
          return { data };
        },
      },
    },
  },
});
