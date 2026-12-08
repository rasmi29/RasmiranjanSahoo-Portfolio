/**
 * Single source of truth for portfolio projects.
 *
 * Drives: the Works section, the /works index, the sitemap, and per-project
 * metadata + JSON-LD. Adding a project here makes it appear everywhere and
 * become indexable — no other file needs editing.
 *
 * Facts are kept in step with the studio site (work.rasmiranjan.in, studio
 * repo lib/work.ts). Projects without a case study here link to the studio's
 * full write-up instead of duplicating it — one canonical page per project.
 */

export type ProjectType = "E-Commerce" | "AI" | "SaaS" | "Mobile" | "Realtime" | "Web" | "Design & Motion";

/** Who the work was delivered through — shown on every card. */
export type Engagement = "Gravitones" | "Freelance" | "Personal";

export interface Project {
  slug: string;
  title: string;
  /** Becomes the page <title>. Lead with capability, not adjectives. */
  tagline: string;
  /** 150–160 chars, carries the keywords you want this page to win. */
  metaDescription: string;
  /** Short blurb for cards. */
  description: string;
  year: string;
  type: ProjectType;
  engagement: Engagement;
  status: "Live" | "Delivered" | "In development";
  featured: boolean;
  role: string;
  duration: string;
  client?: string;
  /** Verifiable outcomes. Cards render these; vague claims are worse than none. */
  outcomes: { label: string; value: string }[];
  tech: string[];
  /** Feeds keyword targeting for this project's page. */
  keywords: string[];
  links: {
    live?: string;
    github?: string;
    playStore?: string;
    appStore?: string;
    /** Full case study on the studio site, for projects without a page here. */
    caseStudy?: string;
  };
  cover: { src: string; alt: string; illustration?: boolean };
  /**
   * The product's own colour, taken from its interface, for the cards that
   * pile up on the homepage: their light, glow, label and call to action.
   * The site's emerald when left out.
   */
  accent?: string;
  /**
   * True for projects with a full, hand-built case study here (their own
   * folder under app/works). Every other project still gets a page at
   * /works/[slug] — a summary of the role and outcomes that links to the full
   * write-up on the studio site rather than duplicating it.
   */
  hasCaseStudy: boolean;
}

const STUDIO_WORK = "https://work.rasmiranjan.in/work";

/** True when you led the build — what "Platforms led" counts. Reads `role`. */
export const ledByMe = (p: Pick<Project, "role">) => /^(Lead|Sole) developer/.test(p.role);

export const projects: Project[] = [
  {
    slug: "zyrilo",
    accent: "#fbbf24",
    title: "Zyrilo Creator App",
    tagline: "Zyrilo — Creator-Led Food Discovery App",
    metaDescription:
      "Food reels, restaurant offers redeemed by QR and a creator campaign marketplace — a React Native app on a Postgres ledger with MongoDB read models.",
    description:
      "Creators film real food videos, people claim offers, restaurants pay for the visits a reel drives — a social app on top of a backend built like a payments system.",
    year: "2026",
    type: "Mobile",
    engagement: "Gravitones",
    status: "Live",
    featured: true,
    role: "Lead developer at Gravitones — architecture, backend, app, admin and site",
    duration: "Sep 2026 – present",
    client: "Zyrilo (India)",
    outcomes: [
      { label: "App screens", value: "80+" },
      { label: "Admin screens", value: "50+" },
      { label: "Backend modules", value: "5" },
      { label: "Indic scripts in search", value: "9" },
    ],
    tech: ["React Native", "Expo Router", "TypeScript", "Node.js", "PostgreSQL", "PostGIS", "MongoDB", "Redis"],
    keywords: ["creator app developer", "React Native social app", "PostgreSQL ledger"],
    // The studio write-up still lives at its original address.
    links: {
      live: "https://zyrilo.app",
      playStore: "https://play.google.com/store/apps/details?id=com.zyrilo.app",
      appStore: "https://apps.apple.com/in/app/zyrilo-find-your-next/id6837263348",
      caseStudy: `${STUDIO_WORK}/quickbite-creator-food-discovery-app`,
    },
    cover: {
      src: "/Projects/zyrilo/cover.webp",
      alt: "Illustration of the Zyrilo app: a food reel, a restaurant offer and an in-store QR redemption",
      illustration: true,
    },
    hasCaseStudy: false,
  },
  {
    slug: "bookiee",
    accent: "#fb7a52",
    title: "Bookiee Bus Booking",
    tagline: "Bookiee — Bus Booking App, Operator & Admin Portals",
    metaDescription:
      "A bus ticketing marketplace: React Native passenger app, operator and admin portals, Redis seat locks, Razorpay payments and SMS tickets — built at Gravitones as lead developer.",
    description:
      "Passenger app, operator portal, admin portal and website on one API — with seat holds that rule out double-booking, a visual bus-layout designer and a tracked refund queue.",
    year: "2026",
    type: "Mobile",
    engagement: "Gravitones",
    status: "Delivered",
    featured: true,
    role: "Lead developer at Gravitones — architecture, API, apps and portals",
    duration: "3 months",
    client: "Bookiee (India)",
    outcomes: [
      { label: "Apps on one API", value: "4" },
      { label: "Screens", value: "110+" },
      { label: "API endpoints", value: "160+" },
      { label: "Built in", value: "3 months" },
    ],
    tech: ["React Native", "Expo", "React", "Node.js", "PostgreSQL", "Redis", "Razorpay", "OpenAPI"],
    keywords: ["bus booking app developer", "seat locking Redis", "React Native booking app"],
    links: { live: "https://bookiee.co", caseStudy: `${STUDIO_WORK}/bookiee-bus-booking-platform` },
    cover: {
      src: "/Projects/bookiee/cover.webp",
      alt: "Illustration of the Bookiee bus booking platform: passenger seat map and operator bus-layout designer",
      illustration: true,
    },
    hasCaseStudy: false,
  },
  {
    slug: "paisaroz",
    accent: "#27cc92",
    title: "Paisaroz Spend Tracker",
    tagline: "Paisaroz — UPI-First Daily Spend Tracker, Offline-First PWA",
    metaDescription:
      "A rupee-first spend tracker I built solo: type '250 swiggy gpay' to log it, see what is safe to spend today, and use it offline. Next.js, Express, MongoDB.",
    description:
      "Type '250 swiggy gpay' and it is logged — amount, category and payment method. A daily 'safe to spend' number, budgets that start on payday, and no SMS access.",
    year: "2026",
    type: "SaaS",
    engagement: "Personal",
    status: "Live",
    featured: true,
    role: "Sole developer — product, design, web app and API",
    duration: "Nov 2026 – present",
    outcomes: [
      { label: "Automated tests", value: "396" },
      { label: "App and site pages", value: "14" },
      { label: "Works offline", value: "Yes" },
      { label: "SMS access", value: "None" },
    ],
    tech: ["Next.js", "TypeScript", "IndexedDB (Dexie)", "Express", "MongoDB", "GSAP", "Motion", "Sentry"],
    keywords: ["expense tracker app India", "UPI spend tracker", "offline-first PWA developer", "Next.js Express MongoDB"],
    links: { live: "https://paisaroz.vercel.app" },
    cover: {
      src: "/Projects/paisaroz/cover.webp",
      alt: "Paisaroz landing page: 'Know where every rupee goes.' beside a card showing ₹469 safe to spend today and the quick-add line '250 swiggy gpay'",
    },
    hasCaseStudy: true,
  },
  {
    slug: "nextround",
    accent: "#ffb13b",
    title: "NextRound Interview Prep",
    tagline: "NextRound — 4,600+ Question Interview Prep Platform, Fully Static",
    metaDescription:
      "An interview-prep platform I designed and built solo: 4,600+ questions over 31 topics, roadmaps, flashcards and mock interviews. Static Next.js, offline PWA.",
    description:
      "4,600+ interview questions across 31 topics — each with a quick answer, a diagram and code — plus roadmaps, flashcards and mock interviews. No server, no login.",
    year: "2026",
    type: "Web",
    engagement: "Personal",
    status: "Live",
    featured: true,
    role: "Sole developer — product, design, content system and build",
    duration: "Dec 2026",
    outcomes: [
      { label: "Questions", value: "4,660" },
      { label: "Topics", value: "31" },
      { label: "Lighthouse, mobile question page", value: "98" },
      { label: "Server or database", value: "None" },
    ],
    tech: ["Next.js 16", "React 19", "TypeScript", "MDX", "Tailwind CSS v4", "GSAP", "Three.js", "MiniSearch"],
    keywords: ["interview preparation website", "Next.js static site developer", "MDX content platform", "PWA developer India"],
    links: { live: "https://interview.rasmiranjan.in" },
    cover: {
      src: "/Projects/nextround/cover.webp",
      alt: "NextRound landing page: 'Crack your next React interview.' beside a sample question card on closures and a Frontend 30-day plan at 40%",
    },
    hasCaseStudy: true,
  },
  {
    slug: "restaurant-delivery",
    accent: "#fb7185",
    title: "Devee Kitchen",
    tagline: "Devee Kitchen — A Restaurant’s Own Delivery Platform",
    metaDescription:
      "Customer app and website, rider app, kitchen portal and owner panel for one restaurant: real-road delivery fees, live tracking, bag codes and cash settlement.",
    description:
      "Customer app and website, rider app, kitchen portal and owner panel on one live backend — so a single restaurant can run delivery without paying an aggregator.",
    year: "2026",
    type: "Realtime",
    engagement: "Gravitones",
    status: "Delivered",
    featured: true,
    role: "Lead developer at Gravitones — API, customer, rider, kitchen and owner apps",
    duration: "2 months",
    client: "Devee Kitchen (India)",
    outcomes: [
      { label: "Connected apps", value: "5" },
      { label: "Screens", value: "130+" },
      { label: "API endpoints", value: "150+" },
      { label: "User roles", value: "7" },
    ],
    tech: ["React Native", "Expo", "React", "Node.js", "PostgreSQL", "Socket.IO", "Razorpay", "Google Maps"],
    keywords: ["restaurant delivery app developer", "food delivery app", "Socket.IO live tracking"],
    links: {
      live: "https://deveekitchen.com",
      playStore: "https://play.google.com/store/apps/details?id=com.deveekitchen.app",
      caseStudy: `${STUDIO_WORK}/restaurant-delivery-platform`,
    },
    cover: {
      src: "/Projects/restaurant-delivery/cover.webp",
      alt: "Illustration of a restaurant delivery platform: customer live tracking, rider pickup code and kitchen order board",
      illustration: true,
    },
    hasCaseStudy: false,
  },
  {
    // Facts match the résumé's Hike Cinema entry. Not a lead role, so the
    // hero's "Platforms led" count leaves it out (it matches on `role`).
    slug: "hike-cinema",
    title: "Hike Cinema",
    tagline: "Hike Cinema — Streaming Admin Portal & Website",
    metaDescription:
      "Frontend developer on Hike Cinema, a micro-drama streaming app: a React and Redux admin portal for episodes and content rails, and a Next.js site with app deep links.",
    description:
      "The admin portal staff use to run a micro-drama streaming app — bulk episode uploads, banners and content rails — and the website that deep-links into the iOS and Android apps.",
    year: "2026",
    type: "Web",
    engagement: "Gravitones",
    status: "Live",
    featured: false,
    role: "Frontend developer (external, via Gravitones) — admin portal and website",
    duration: "Since May 2026",
    client: "Hike Cinema",
    outcomes: [
      { label: "Surfaces", value: "2" },
      { label: "App deep links", value: "iOS + Android" },
      { label: "Working on it since", value: "May 2026" },
    ],
    tech: ["React", "Redux", "Next.js", "TypeScript", "Tailwind CSS", "AWS S3", "CloudFront"],
    keywords: ["streaming platform admin portal", "micro-drama streaming app", "next.js app deep links"],
    links: { live: "https://hikecinema.com" },
    cover: {
      src: "/Projects/hike-cinema/cover.webp",
      alt: "The Hike Cinema website: \"Endless Dramas, Always Free\" over a wall of micro-drama posters, with App Store and Google Play buttons",
    },
    hasCaseStudy: false,
  },
  {
    slug: "vedrastores",
    accent: "#60a5fa",
    title: "Vedrastores Ecosystem",
    tagline: "Vedrastores — 4-Platform E-Commerce Ecosystem with M-Pesa for Kenya",
    metaDescription:
      "Case study: building a complete multi-vendor e-commerce infrastructure for Kenya — 4 web platforms and 2 React Native apps with M-Pesa payments, built at Gravitones as sole developer in 4 months.",
    description:
      "A complete multi-vendor e-commerce infrastructure for the Kenyan market: 4 interconnected web platforms and 2 React Native apps, with M-Pesa payments, built at Gravitones by a single developer in 4 months.",
    year: "2026",
    type: "E-Commerce",
    engagement: "Gravitones",
    status: "Live",
    featured: true,
    role: "Sole developer at Gravitones — architecture, backend, web and mobile",
    duration: "4 months",
    client: "Vedrastores (Kenya)",
    outcomes: [
      { label: "Platforms shipped", value: "4 web + 2 apps" },
      { label: "Delivered in", value: "4 months" },
      { label: "Payments", value: "M-Pesa live" },
      { label: "Market", value: "Kenya" },
    ],
    tech: ["Next.js", "React Native", "Expo", "Shadcn UI", "Node.js", "Firebase", "AWS S3", "CloudFront", "M-Pesa"],
    keywords: [
      "M-Pesa integration developer",
      "multi-vendor marketplace developer",
      "Kenya e-commerce development",
      "React Native e-commerce app",
      "Next.js marketplace",
    ],
    links: {
      live: "https://vedrastores.co.ke",
      playStore: "https://play.google.com/store/apps/details?id=com.nexus.buyer",
      caseStudy: `${STUDIO_WORK}/vedrastores-multi-vendor-marketplace`,
    },
    // The real product, not the client's ad banner.
    cover: {
      src: "/Projects/Vedrastore/vedrastore-marketing-ss/Screenshot 2026-05-12 124601.webp",
      alt: "Vedrastores marketing website for its multi-vendor e-commerce marketplace in Kenya",
    },
    hasCaseStudy: true,
  },
  {
    slug: "bidyasagar",
    accent: "#34d399",
    title: "Bidyasagar Classes",
    tagline: "Bidyasagar — Online Coaching & Exam Platform",
    metaDescription:
      "Live classes on an auto-allocated Zoom licence pool, a negative-marking exam engine, a referral wallet and three portals — lead developer since May 2026.",
    description:
      "Admin, teacher and student portals for a competitive-exam institute — courses, batches, automated live classes, mock tests, a referral wallet and a book store.",
    year: "2026",
    type: "SaaS",
    engagement: "Gravitones",
    status: "Live",
    featured: false,
    role: "Lead developer at Gravitones since May 2026, on an existing platform",
    duration: "Since May 2026",
    client: "Bidyasagar Classes (India)",
    outcomes: [
      { label: "Portals", value: "3" },
      { label: "Screens", value: "100+" },
      { label: "API routes", value: "400+" },
      { label: "Question types", value: "6" },
    ],
    tech: ["React", "Vite", "TanStack Query", "Node.js", "PostgreSQL", "Razorpay", "Zoom API"],
    keywords: ["edtech platform developer", "online coaching platform", "exam engine"],
    links: { caseStudy: `${STUDIO_WORK}/bidyasagar-online-coaching-platform` },
    cover: {
      src: "/Projects/bidyasagar/cover.webp",
      alt: "Illustration of an online coaching platform: course structure, a live class and a timed mock test",
      illustration: true,
    },
    hasCaseStudy: false,
  },
  {
    slug: "qcs",
    title: "QCS Website & CMS",
    tagline: "QCS — Corporate Website with a 12-Module Admin CMS",
    metaDescription:
      "A 32-page corporate website with a 12-module admin CMS, so the client's team updates every page, job post and blog article themselves — built on the MERN stack.",
    description:
      "Corporate website, careers portal and blog, all driven by a custom admin panel — every heading, image and card is editable by the client's team.",
    year: "2026",
    type: "Web",
    engagement: "Freelance",
    status: "Delivered",
    featured: false,
    role: "Full-stack developer — API, website, admin CMS and design system",
    duration: "Fixed-scope build",
    client: "QCS Software Company",
    outcomes: [
      { label: "Public pages", value: "32" },
      { label: "CMS modules", value: "12" },
      { label: "Content editable", value: "100%" },
      { label: "Themes", value: "Light + dark" },
    ],
    tech: ["React", "Vite", "Node.js", "Express", "MongoDB", "JWT", "Cloudinary", "GSAP"],
    keywords: ["MERN corporate website", "custom CMS developer"],
    links: { caseStudy: `${STUDIO_WORK}/qcs-corporate-website-and-cms` },
    cover: {
      src: "/Projects/qcs/cover.svg",
      alt: "Illustration of the QCS corporate website and admin content management system",
      illustration: true,
    },
    hasCaseStudy: false,
  },
  {
    slug: "wayline-landing",
    title: "Wayline Landing Page",
    tagline: "Wayline — Bus-Booking Brand Site with Story-Led Motion in React, GSAP and Lottie",
    metaDescription:
      "A personal UI build: a 12-section website for an intercity bus-booking brand in React, GSAP and Lottie — a story-led journey, live demos, light and dark modes.",
    description:
      "Brand and website for an intercity bus-booking app: a loader where a bus drives the logo, a swipeable trip story and a live seat-lock demo.",
    year: "2026",
    type: "Design & Motion",
    engagement: "Personal",
    status: "Live",
    featured: false,
    role: "Personal project — brand, UI design and front-end",
    duration: "Oct – Nov 2026",
    outcomes: [
      { label: "Home sections", value: "12" },
      { label: "Pages", value: "8" },
      { label: "Themes", value: "Light + dark" },
      { label: "Reduced motion", value: "Respected" },
    ],
    tech: ["React 19", "Vite", "TypeScript", "Tailwind CSS", "GSAP", "Lottie", "Motion", "Lenis"],
    keywords: ["React landing page", "GSAP ScrollTrigger animation", "Lottie animation developer", "bus booking website design"],
    links: { live: "https://bus-booking-murex.vercel.app" },
    cover: {
      src: "/Projects/wayline/cover.webp",
      alt: "Wayline landing page hero: 'Every seat, accounted for.' beside a night illustration of a Wayline coach driving through the city under a route to its destination",
    },
    hasCaseStudy: true,
  },
  {
    slug: "quickbite-landing",
    title: "QuickBite Landing Page",
    tagline: "QuickBite — Motion-Driven Landing Page in Next.js, GSAP and Motion",
    metaDescription:
      "A personal UI build: a 16-section landing page for a food-reels app in Next.js, GSAP ScrollTrigger and Motion, with smooth scroll and reduced-motion support.",
    description:
      "A design showcase for a creator-led food discovery app: 16 animated sections — a pinned horizontal scroll, 3D tilt cards, a parallax photo wall — that all respect reduced motion.",
    year: "2026",
    type: "Design & Motion",
    engagement: "Personal",
    status: "Live",
    featured: false,
    role: "Personal project — UI design and front-end",
    duration: "Oct 2026",
    outcomes: [
      { label: "Animated sections", value: "16" },
      { label: "Pages", value: "8" },
      { label: "Motion stack", value: "GSAP + Motion" },
      { label: "Reduced motion", value: "Respected" },
    ],
    tech: ["Next.js", "React 19", "TypeScript", "Tailwind CSS", "GSAP", "Motion", "Lenis", "Aceternity UI"],
    keywords: ["Next.js landing page", "GSAP ScrollTrigger animation", "motion UI developer"],
    links: { live: "https://quickbyte-xi.vercel.app" },
    cover: {
      src: "/Projects/quickbite-landing/cover.webp",
      alt: "QuickBite landing page hero: 'See it. Save it. Go eat it.' beside a phone playing a steamed-momos food reel, ringed by illustrated dishes",
    },
    hasCaseStudy: false,
  },
];

/** Categories are derived, so a filter can never exist without results. */
export const projectCategories = ["All", ...Array.from(new Set(projects.map((p) => p.type)))];

export const featuredProjects = projects.filter((p) => p.featured);

export const caseStudyProjects = projects.filter((p) => p.hasCaseStudy);

/** Projects rendered by the shared app/works/[slug] summary page. */
export const summaryProjects = projects.filter((p) => !p.hasCaseStudy);

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);

/**
 * Every project has a page on this site. Cards used to send most of them
 * straight to the studio site, which left this domain with five indexable
 * URLs — too little structure for Google to build sitelinks from.
 */
export const projectHref = (p: Project) => `/works/${p.slug}`;
