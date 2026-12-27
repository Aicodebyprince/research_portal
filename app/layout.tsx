import type { Metadata, Viewport } from "next";
import { Inter, Fraunces, Caveat } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap" });
const serif = Fraunces({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-serif",
  weight: ["400", "500", "600", "700"],
});
// Real handwriting on every device (self-hosted by Next at build time) —
// used only for the pen-writing moment on the Founders Wall. Caveat at
// 700 is sharp and legible, like premium ink on paper.
const handwriting = Caveat({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-handwriting",
  weight: ["600", "700"],
});

export const metadata: Metadata = {
  title: "RegTrust — MSc Registration Research",
  description:
    "Participate in MSc Computer Science research on registration security. Register in under a minute and watch the pen write your name onto the RegTrust Founders Wall. Emails are never shown publicly.",
  openGraph: {
    title: "RegTrust — MSc Registration Research",
    description:
      "Register in under a minute, help protect real users from fake registrations, and watch the pen write your name onto the Founders Wall.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#f7f6f3",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} ${serif.variable} ${handwriting.variable} paper-bg min-h-screen`}>
        {children}
      </body>
    </html>
  );
}
