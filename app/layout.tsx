import type { Metadata } from "next";
import type { ReactNode } from "react";

import "@/app/globals.css";

const siteName = "jwt-security-scanner";
const siteDescription =
  "Automated JWT vulnerability scanner that crawls web apps for weak secrets, algorithm confusion, and improper token validation before attackers do.";

export const metadata: Metadata = {
  title: {
    default: "JWT Security Scanner | Continuous JWT Auth Vulnerability Detection",
    template: "%s | JWT Security Scanner"
  },
  description: siteDescription,
  keywords: [
    "JWT scanner",
    "JWT security",
    "auth vulnerability scanner",
    "algorithm confusion",
    "weak JWT secret detection",
    "CI security"
  ],
  openGraph: {
    type: "website",
    siteName,
    title: "JWT Security Scanner | Continuous JWT Auth Vulnerability Detection",
    description: siteDescription,
    url: "https://jwt-security-scanner.dev"
  },
  twitter: {
    card: "summary_large_image",
    title: "JWT Security Scanner",
    description: siteDescription
  },
  robots: {
    index: true,
    follow: true
  }
};

export default function RootLayout({ children }: { children: ReactNode }): ReactNode {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
