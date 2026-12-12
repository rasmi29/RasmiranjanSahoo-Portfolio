import type { Metadata, Viewport } from "next";
import { Geist_Mono, Mona_Sans } from "next/font/google";
import "./globals.css";
import CursorEffect from "@/components/CursorEffect";
import SmoothScroll from "@/components/SmoothScroll";
import ScrollProgress from "@/components/ui/ScrollProgress";
import ResumeViewer from "@/components/resume/ResumeViewer";
import Analytics from "@/components/Analytics";
import CommandMenu from "@/components/command/CommandMenu";
import PageTransitions from "@/components/PageTransitions";
import { MOTION_SCRIPT } from "@/lib/motionScript";
import {
  AUTHOR,
  SAME_AS,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_URL,
  VERIFICATION,
} from "@/lib/site";
import {
  jsonLdScript,
  organizationSchema,
  personSchema,
  photoSchema,
  serviceSchema,
  studioSchema,
  websiteSchema,
} from "@/lib/seo";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — ${SITE_TAGLINE}`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: AUTHOR.name, url: SITE_URL }],
  creator: AUTHOR.name,
  publisher: AUTHOR.name,
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/og.jpg",
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} — ${SITE_TAGLINE}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    images: ["/og.jpg"],
    creator: AUTHOR.twitter,
  },
  manifest: "/manifest.webmanifest",
  /* Tokens come from the build env, so they are never committed. An empty
     string makes Next omit the tag rather than emit a broken one. */
  verification: {
    ...(VERIFICATION.google ? { google: VERIFICATION.google } : {}),
    ...(VERIFICATION.bing ? { other: { "msvalidate.01": VERIFICATION.bing } } : {}),
  },
};

/*
 * Self-hosted at build time by next/font: no request to Google at runtime,
 * and a size-matched fallback so the swap doesn't shift the layout.
 * Mona Sans is variable in weight, so one 40 KB file covers body text and
 * the black display name. Its width axis is left out: it more than doubles
 * the file and nothing uses it yet. Before these, `font-sans` and `font-mono`
 * pointed at Geist variables that were never defined, so the site rendered
 * in each OS's system font and every "mono" label fell back to sans.
 */
const monaSans = Mona_Sans({
  subsets: ["latin"],
  variable: "--font-mona-sans",
  display: "swap",
});
const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

/**
 * The identity graph — emitted on every page, because these statements are
 * true everywhere on the site.
 *
 * The @id cross-references are what let a crawler (and an LLM) understand
 * these as one entity rather than several unrelated documents. Every node is
 * built from `lib/seo.ts`, so /about and the case studies point at the same
 * person object instead of describing a near-duplicate of it.
 *
 * Page-level nodes (ProfilePage, FAQPage, BreadcrumbList, CreativeWork) belong
 * to individual pages and live there — a FAQPage in particular is only
 * eligible where its answers are visibly rendered, which is /about alone.
 */
const jsonLd = jsonLdScript([
  personSchema(),
  photoSchema(),
  organizationSchema(),
  studioSchema(),
  websiteSchema(),
  serviceSchema(),
]);

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${monaSans.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        {/* A refresh starts at the top: moving there as the page unloads leaves the browser
            nothing to restore. In-site links never unload the page, so Back and Forward still
            return you to where you were, and pageshow puts you back after a real page change.
            history.scrollRestoration can't do this: it must be set before the refresh, which
            would also stop Back restoring your place. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var n=performance.getEntriesByType("navigation")[0];if(n&&n.type==="reload"&&location.hash)history.replaceState(history.state,"",location.pathname+location.search);var y=0;addEventListener("pagehide",function(){y=scrollY;scrollTo({top:0,left:0,behavior:"instant"})});addEventListener("pageshow",function(e){if(e.persisted)scrollTo({top:y,left:0,behavior:"instant"})})}catch(e){}})();`,
          }}
        />
        {/* The visitor's "Reduce motion" switch, applied before the first paint so the CSS
            entrances never start (lib/motionScript.ts). */}
        <script dangerouslySetInnerHTML={{ __html: MOTION_SCRIPT }} />
        {/* rel="me" is the machine-readable half of identity verification.
            It only pays off once each profile links back here — see
            SEO-PLAYBOOK.md, step 3. */}
        {SAME_AS.map((url) => (
          <link key={url} rel="me" href={url} />
        ))}
      </head>
      <body className="antialiased bg-black text-white" suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd }}
        />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-10000 focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-black"
        >
          Skip to content
        </a>
        <SmoothScroll />
        <ScrollProgress />
        <CursorEffect />
        <CommandMenu />
        <PageTransitions />
        {/* PageLoader is deliberately NOT here any more.
            In the App Router the root layout mounts fresh on every *direct*
            hit, so a loader at this level ran its 2.5s boot sequence over
            /about and /works too — i.e. precisely the pages a search visitor
            lands on, who then stares at a black overlay before seeing a word.
            It now lives in app/page.tsx, where the brand moment belongs. */}
        {children}
        {/* One overlay for the whole site; every Resume button opens it. */}
        <ResumeViewer />
        {/* Cookieless Umami; renders nothing until a website ID is set. */}
        <Analytics />
      </body>
    </html>
  );
}
