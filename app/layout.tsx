import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "RegTrust — Registration Behavior Research Portal",
  description:
    "MSc Computer Science research portal by Prince Sherathiya, collecting behavioral, device, and contextual data during user registration to study registration security and user behavior.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} regtrust-bg min-h-screen`}>
        <div className="regtrust-grid pointer-events-none fixed inset-0" aria-hidden="true" />
        <div className="relative">{children}</div>
      </body>
    </html>
  );
}
