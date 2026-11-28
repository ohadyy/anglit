import type { Metadata } from "next";
import { OtpDemo } from "./OtpDemo";

export const metadata: Metadata = { title: "מעבדה", robots: { index: false, follow: false } };

// A scratch page for trying UI pieces before they go into the site.
export default function LabPage() {
  return <OtpDemo />;
}
