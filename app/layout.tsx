import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClientPulse — Freelancer CRM",
  description: "Track clients, projects, and revenue. Never miss a follow-up.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
