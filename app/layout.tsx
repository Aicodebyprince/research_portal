import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Registration Behavior Data Collection Portal",
  description:
    "MSc Computer Science research portal collecting behavioral, device, and contextual data during user registration.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
