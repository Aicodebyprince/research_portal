import type { Metadata } from "next";
import { Inter, Fraunces } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap" });
const serif = Fraunces({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-serif",
  weight: ["400", "500", "600", "700"],
});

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
      <body className={`${inter.className} ${serif.variable} paper-bg min-h-screen`}>
        {children}
      </body>
    </html>
  );
}
