import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import type { ReactNode } from "react";

import { ServiceWorker } from "@/components/layout/pwa";
import { AppProviders } from "@/providers/app-providers";
import "./globals.css";

// iPhones use their own rounded system font. Everything else gets Nunito.
const rounded = Nunito({ variable: "--font-rounded", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: { default: "My Finances", template: "%s | My Finances" },
  description: "Accounts, cards, investments, loans and net worth in one place.",
  appleWebApp: { capable: true, title: "My Finances", statusBarStyle: "default" },
  // Older iPhones read only this name.
  other: { "apple-mobile-web-app-capable": "yes" },
  formatDetection: { telephone: false },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f1f1f6" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0c0f" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${rounded.variable} antialiased`} suppressHydrationWarning>
      <head>
        {/* Browsers fetch this without cookies unless told to, and a tunnel then answers with its warning page. */}
        <link rel="manifest" href="/manifest.webmanifest" crossOrigin="use-credentials" />
      </head>
      <body>
        <ServiceWorker />
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
