import type { CSSProperties } from "react";

export type OTPTheme = "dark" | "light";

const palettes: Record<OTPTheme, Record<string, string>> = {
  dark: {
    "--otp-card": "#0f0f13",
    "--otp-card-border": "rgba(255,255,255,0.08)",
    "--otp-slot": "rgba(255,255,255,0.04)",
    "--otp-slot-border": "rgba(255,255,255,0.12)",
    "--otp-text": "#fafafa",
    "--otp-muted": "rgba(250,250,250,0.55)",
    "--otp-success": "#22c55e",
    "--otp-error": "#f43f5e",
  },
  light: {
    "--otp-card": "#ffffff",
    "--otp-card-border": "rgba(15,15,20,0.08)",
    "--otp-slot": "#f6f6f8",
    "--otp-slot-border": "rgba(15,15,20,0.12)",
    "--otp-text": "#0f0f13",
    "--otp-muted": "rgba(15,15,20,0.55)",
    "--otp-success": "#16a34a",
    "--otp-error": "#e11d48",
  },
};

/** CSS variables that drive every color in the OTP components. */
export function otpThemeVars(theme: OTPTheme, accent: string): CSSProperties {
  return { ...palettes[theme], "--otp-accent": accent } as CSSProperties;
}
