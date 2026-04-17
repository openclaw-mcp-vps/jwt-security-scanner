import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://jwt-security-scanner.com"),
  title: "JWT Security Scanner | Continuous JWT Vulnerability Detection",
  description:
    "Automated JWT scanner that crawls your web app, detects implementation flaws, and ships actionable fixes for engineering teams.",
  keywords: [
    "JWT security",
    "token vulnerability scanner",
    "algorithm confusion",
    "web app security",
    "CI/CD security checks"
  ],
  openGraph: {
    title: "JWT Security Scanner",
    description:
      "Find weak JWT secrets, algorithm confusion bugs, and broken validation flows before attackers do.",
    url: "https://jwt-security-scanner.com",
    siteName: "JWT Security Scanner",
    images: [
      {
        url: "/og-image.svg",
        width: 1200,
        height: 630,
        alt: "JWT Security Scanner dashboard preview"
      }
    ],
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: "JWT Security Scanner",
    description:
      "Continuous JWT vulnerability checks with developer-ready remediation guidance.",
    images: ["/og-image.svg"]
  },
  alternates: {
    canonical: "/"
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
