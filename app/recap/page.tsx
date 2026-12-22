import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import RecapStory from "@/components/recap/RecapStory";
import { AUTHOR, SITE_URL } from "@/lib/site";
import { fmt, recap } from "@/lib/recap";

const t = recap.totals;
const shareAlt = `2026, in commits: ${fmt(t.commits)} commits, ${t.projects} products, ${t.activeDays} active days, drawn as a galaxy of commits`;
const description = `2026 in commits: ${fmt(t.commits)} commits, ${t.activeDays} active days and ${t.projects} products built at Gravitones — websites, React Native apps and the APIs behind them, told from git history.`;

export const metadata: Metadata = {
  title: "2026 Recap — A Year of Shipping, in Commits",
  description,
  alternates: { canonical: "/recap" },
  // Without its own images, a page's openGraph replaces the site's and the
  // preview loses its picture. public/og/recap.jpg: npm run og:recap.
  openGraph: {
    type: "article",
    url: `${SITE_URL}/recap`,
    title: "2026 Recap — Rasmiranjan Sahoo",
    description,
    images: [{ url: "/og/recap.jpg", width: 1200, height: 630, alt: shareAlt }],
  },
  twitter: { card: "summary_large_image", title: "2026 Recap — Rasmiranjan Sahoo", description, images: ["/og/recap.jpg"], creator: AUTHOR.twitter },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/recap#page`,
      name: "2026 Recap",
      url: `${SITE_URL}/recap`,
      description,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": `${SITE_URL}/#person` },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "2026 Recap", item: `${SITE_URL}/recap` },
      ],
    },
  ],
};

export default function RecapPage() {
  return (
    <>
      <main id="main" className="min-h-screen bg-black text-white">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <nav
          aria-label="Breadcrumb"
          className="fixed top-0 left-0 right-0 z-50 h-20 border-b border-white/5 bg-black/90 md:bg-black/60 md:backdrop-blur-md"
        >
          <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-6">
            <Link href="/" className="group flex items-center gap-2 font-mono text-sm text-neutral-400 transition-colors hover:text-white">
              <svg aria-hidden="true" className="h-4 w-4 transition-transform group-hover:-translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back home
            </Link>
            <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-neutral-500">2026 Recap</span>
          </div>
        </nav>
        <RecapStory />
      </main>
      <Footer />
    </>
  );
}
