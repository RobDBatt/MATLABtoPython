import type { Metadata } from "next";
import Link from "next/link";
import {
  ClerkProvider,
  SignInButton,
  SignUpButton,
  Show,
  UserButton,
} from "@clerk/nextjs";
import { DM_Sans, JetBrains_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import Script from "next/script";
import { EmailCapture } from "@/components/email-capture";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://mtopython.com"),
  title: {
    default: "MATLAB to Python Converter — Deterministic, No AI Guessing",
    template: "%s | MATLABtoPython",
  },
  description:
    "Convert MATLAB to Python instantly with a deterministic, toolbox-aware converter — not generic AI. Same input, same output, with honest flags. Free for 50 lines.",
  keywords: [
    "matlab to python",
    "matlab python converter",
    "matlab to numpy",
    "matlab to scipy",
    "convert matlab code",
    "matlab migration",
    "python migration tool",
  ],
  authors: [{ name: "Rob Batt", url: "https://mtopython.com" }],
  openGraph: {
    type: "website",
    siteName: "MATLABtoPython",
    title: "MATLABtoPython — Deterministic MATLAB to Python Converter",
    description:
      "Paste MATLAB, get Python. Deterministic rule-based engine. No AI. 8 toolboxes auto-converted, 3 migration guides. Honest flags instead of silent wrong answers. Free for 50 lines.",
    url: "https://mtopython.com",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "MATLABtoPython — Deterministic MATLAB to Python Converter",
    description:
      "Paste MATLAB, get Python. Deterministic rule-based engine. No AI. 8 toolboxes auto-converted, 3 migration guides. Honest flags instead of silent wrong answers.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
    },
  },
  alternates: {
    types: {
      "application/rss+xml": "/feed.xml",
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="relative min-h-full flex flex-col font-sans">
        <ClerkProvider
          appearance={{
            variables: {
              colorPrimary: "var(--color-accent)",
              colorForeground: "var(--color-ink)",
              colorMutedForeground: "var(--color-muted)",
              colorBackground: "var(--color-paper)",
              colorInput: "var(--color-editor)",
              colorInputForeground: "var(--color-ink)",
              colorBorder: "var(--color-rule)",
              colorRing: "var(--color-accent)",
              colorDanger: "var(--color-danger)",
              borderRadius: "0.25rem",
            },
          }}
        >
          <Nav />
          <main className="flex-1">{children}</main>
          <Footer />
        </ClerkProvider>
        <Analytics />
        <Script src="https://www.googletagmanager.com/gtag/js?id=G-5JFH7H7ZNW" strategy="afterInteractive" />
        <Script id="ga-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-5JFH7H7ZNW');
          `}
        </Script>
      </body>
    </html>
  );
}

function Footer() {
  return (
    <footer className="site-footer mt-8 border-t border-rule bg-panel">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 grid md:grid-cols-3 gap-8">
        <div>
          <div className="tracking-tight font-bold text-ink text-lg mb-2">
            <Wordmark />
          </div>
          <p className="text-muted text-sm">
            Deterministic MATLAB-to-Python conversion with flagged items for review.
          </p>
        </div>
        <div className="text-sm">
          <div className="text-ink font-medium mb-3">Product</div>
          <ul className="space-y-1.5 text-muted">
            <li><Link href="/convert" className="hover:text-ink transition-colors">Converter</Link></li>
            <li><Link href="/pricing" className="hover:text-ink transition-colors">Pricing</Link></li>
            <li><Link href="/examples" className="hover:text-ink transition-colors">Examples</Link></li>
            <li><Link href="/toolboxes" className="hover:text-ink transition-colors">Toolbox coverage</Link></li>
            <li><Link href="/learn" className="hover:text-ink transition-colors">Migration guides</Link></li>
            <li><Link href="/debug" className="hover:text-ink transition-colors">Debug view</Link></li>
            <li>
              <a
                href="https://pypi.org/project/matlabtopython-compat/"
                target="_blank"
                rel="noopener"
                className="hover:text-ink transition-colors"
              >
                matlabtopython-compat (PyPI)
              </a>
            </li>
          </ul>
        </div>
        <div>
          <div className="text-ink font-medium text-sm mb-3">Stay in touch</div>
          <p className="text-muted text-xs mb-3">
            One email per week. New toolbox mappings and release notes.
          </p>
          <EmailCapture
            source="footer"
            variant="inline"
            cta="Join"
          />
        </div>
      </div>
      <div className="border-t border-rule text-center text-xs text-muted py-4">
        © {new Date().getFullYear()} MATLABtoPython.com
      </div>
    </footer>
  )
}

function Nav() {
  return (
    <nav className="site-nav sticky top-0 z-50 border-b border-rule bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 sm:px-6 py-2 min-h-14">
        <Link
          href="/"
          aria-label="MATLAB to Python home"
          className="text-ink"
        >
          <Wordmark />
        </Link>
        <div className="flex flex-wrap items-center gap-x-4 sm:gap-x-6 gap-y-1 text-sm">
          <Link href="/convert" className="text-muted hover:text-ink transition-colors">
            Converter
          </Link>
          <Link href="/examples" className="text-muted hover:text-ink transition-colors">
            Examples
          </Link>
          <Link href="/toolboxes" className="text-muted hover:text-ink transition-colors">
            Toolboxes
          </Link>
          <Link href="/learn" className="text-muted hover:text-ink transition-colors">
            Learn
          </Link>
          <Link href="/pricing" className="text-muted hover:text-ink transition-colors">
            Pricing
          </Link>
          <Show when="signed-out">
            <SignInButton>
              <button className="text-accent hover:text-accent-hover transition-colors">
                Sign in
              </button>
            </SignInButton>
            <SignUpButton>
              <button className="text-accent hover:text-accent-hover transition-colors">
                Sign up
              </button>
            </SignUpButton>
          </Show>
          <Show when="signed-in">
            <UserButton />
          </Show>
        </div>
      </div>
    </nav>
  );
}

function Wordmark() {
  return (
    <span className="text-xl font-extrabold tracking-tight" aria-label="MATLAB to Python">
      m <span className="text-accent">→</span> python
    </span>
  )
}
