/**
 * "How I built it" pages for design-led projects (see components/work/BuildStory.tsx).
 *
 * Kept as data so another build story is one entry, not a new page design.
 * Every number here is measured or counted — the same rule as lib/projects.ts.
 */

export interface StoryImage {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
}

export interface StoryChapter {
  eyebrow: string;
  title: string;
  body: string[];
  image?: StoryImage;
  /** Short, scannable items shown beside or under the text. */
  points?: { title: string; body: string; image?: StoryImage }[];
  /** Before/after or headline figures. */
  figures?: { label: string; value: string }[];
  note?: string;
}

export interface BuildStory {
  slug: string;
  intro: string;
  chapters: StoryChapter[];
  /** Plain statement of whose work this is, shown at the foot of the page. */
  credit: string;
}

const W = "/Projects/wayline";
const P = "/Projects/paisaroz";
const N = "/Projects/nextround";

export const buildStories: BuildStory[] = [
  {
    slug: "wayline-landing",
    intro:
      "A brand and website I designed and built on my own, for an intercity bus-booking app called Wayline. The aim: a page that explains the product by showing it working — a seat being held, a fare being priced, a refund being worked out — instead of describing it in rows of cards.",
    chapters: [
      {
        eyebrow: "01 / The brand",
        title: "A logo that is also a road.",
        body: [
          "The name and the mark came first. The mark is a road folded into a W, with a dashed lane line down the middle, ending at a marigold destination pin. The palette is cobalt and cream by day; at night the page turns graphite and cobalt becomes an accent.",
          "The hero illustration is a Lottie scene generated from one description by a script, with a day version and a night version, so the two can never drift apart.",
        ],
        image: {
          src: `${W}/hero-light.webp`,
          alt: "Wayline hero in the day theme: 'Every seat, accounted for.' beside an illustrated coach driving through a sunny city",
          width: 1280,
          height: 800,
          caption: "The day theme. Switching theme plays a circular reveal from the toggle.",
        },
      },
      {
        eyebrow: "02 / First two seconds",
        title: "The loader drives the logo.",
        body: [
          "Because the mark is a road, the loader drives it: the W builds stroke by stroke, a bus drives the whole W lighting the road amber behind it, the destination pin drops onto the bus, and the camera flies through the W into the page.",
          "A loader has to stay smooth while the app's JavaScript is still loading, so every moving part is its own layer animated only by transform or opacity. The bus's route is sampled from the W's geometry into eased keyframes, and the amber trail is four straight stretches that grow in step with it.",
        ],
        image: {
          src: `${W}/loader.webp`,
          alt: "The Wayline loader mid-drive: a bus on the W-shaped road, the travelled stretch lit amber",
          width: 1280,
          height: 796,
        },
      },
      {
        eyebrow: "03 / Show, don't list",
        title: "Every promise is something you can try.",
        body: [
          "Each section turns one claim into a small working piece of the product.",
        ],
        points: [
          {
            title: "A departure board",
            body: "Real routes on a split-flap board whose characters flip through the drum like a station's.",
            image: {
              src: `${W}/board.webp`,
              alt: "A split-flap departure board listing four overnight buses with seats and status",
              width: 1280,
              height: 640,
            },
          },
          {
            title: "One passenger's trip",
            body: "Six chapters of an overnight journey, Bhubaneswar to Kolkata. On desktop the stage stays pinned while the phone screen changes and the sky turns from dusk to night to dawn; on phones it becomes a deck you swipe.",
            image: {
              src: `${W}/journey.webp`,
              alt: "The journey story on desktop: chapter three, 'Every rupee, before he pays', beside a phone showing the payment screen",
              width: 1280,
              height: 800,
            },
          },
          {
            title: "A seat can only be sold once",
            body: "Two people reach for the same seat. Driven by the scroll: the first holds it, the second sees it taken.",
            image: {
              src: `${W}/seatlock.webp`,
              alt: "A bus seat map where one pointer has held seat B6 and a second pointer is told it was just taken",
              width: 1280,
              height: 800,
            },
          },
          {
            title: "A receipt you can re-price",
            body: "Drag the fare and the receipt reprints with rolling numbers: four lines, and no fifth.",
            image: {
              src: `${W}/receipt.webp`,
              alt: "A fare slider beside a printed receipt itemising base fare, convenience fee, GST and TCS",
              width: 1280,
              height: 800,
            },
          },
          {
            title: "A refund you can work out",
            body: "Drag a pin along a 48-hour track to the moment you would cancel and see the exact refund under one policy.",
            image: {
              src: `${W}/refund.webp`,
              alt: "A refund countdown track with the pin at 24 hours and a refund of ₹937 shown below",
              width: 1280,
              height: 800,
            },
          },
        ],
      },
      {
        eyebrow: "04 / Making it fluid",
        title: "From stuttering to smooth.",
        body: [
          "The first complete version stuttered while scrolling. Profiling showed why: the browser was re-arranging 444 compositing layers every frame. Ninety-three looping animations ran even in sections far off screen, every split-flap character stayed in 3D after flipping, and blur filters of 110–130 pixels were re-applied on every frame.",
          "The fixes: pause animations in sections that are off screen, swap blur filters for gradients that paint once, make the flap animation paint-only and give the board its own layer, move the hero Lottie to the canvas renderer, and hold ambient effects while the page is being scrolled.",
        ],
        figures: [
          { label: "Compositing layers", value: "444 → ~104" },
          { label: "Dropped frames mid-page, 4× slower CPU", value: "56% → 25%" },
          { label: "Dropped frames at normal speed", value: "up to 5% → 0%" },
        ],
        note: "Measured in Chrome on an Intel Iris Xe laptop, scrolling the same stretch of page at a fixed speed, before and after.",
      },
      {
        eyebrow: "05 / For every visitor",
        title: "Phones and reduced motion get their own design.",
        body: [
          "Phones get layouts of their own rather than squeezed desktop ones: the journey becomes a swipeable deck, the store links become compact badges, and a 'Get the app' dock appears once the hero has scrolled away.",
          "Every effect respects reduced motion — the loader, the scroll-driven scenes and the hero all have a still, finished state.",
        ],
      },
    ],
    credit:
      "A personal project: brand, design and front-end by me. Wayline is a concept — the site is a design and front-end showcase, and the app it advertises is not a real product.",
  },
  {
    slug: "paisaroz",
    intro:
      "Paisaroz is my own product: a daily spend tracker built for how people in India actually pay — GPay, PhonePe, Paytm, cards and cash, often all in one day. You type '250 swiggy gpay' and it is logged. The app answers one question on its front screen: how much can I safely spend today?",
    chapters: [
      {
        eyebrow: "01 / The problem",
        title: "Built for how India pays.",
        body: [
          "Most money apps ask to read your SMS inbox, push credit offers, or need ten taps to add one expense. So people stop logging by the second week.",
          "Paisaroz goes the other way: no SMS access, no bank linking, no ads, no loans. Every entry carries the payment method, because 'how much went out through GPay this month?' is a question people really ask.",
        ],
        image: {
          src: `${P}/today.webp`,
          alt: "The Paisaroz Today screen: ₹303 safe to spend today, the quick-add box with '250 swiggy gpay', and today's entries with their payment methods",
          width: 1600,
          height: 1000,
          caption: "The Today screen: one number, one input, and today's list.",
        },
      },
      {
        eyebrow: "02 / Quick add",
        title: "One line, about five seconds.",
        body: [
          "The quick-add parser reads plain words. '250 swiggy gpay' becomes ₹250, the Food delivery category and GPay. '+52000 salary' is income. Words like 'yesterday' set the date.",
          "The parser lives in a shared package that the web app and the API both use, along with the rest of the money rules: amounts stored as whole paise so rupees never pick up rounding errors, and dates worked out in Indian time.",
        ],
        image: {
          src: `${P}/entries.webp`,
          alt: "The Entries screen for December 2026: ₹530 spent, ₹52,000 income, and five entries each tagged with a category and GPay, PhonePe or Cash",
          width: 1600,
          height: 1000,
        },
      },
      {
        eyebrow: "03 / Safe to spend",
        title: "A number you can act on.",
        body: [
          "A monthly budget is hard to feel on the 9th. So Paisaroz turns it into a daily figure: what is left of the budget, spread over the days left, minus what you spent today. The month can start on payday instead of the 1st.",
        ],
        points: [
          {
            title: "Budgets that start on payday",
            body: "One everyday budget, with optional limits per category. Rent, bills and EMIs are kept out of the daily number.",
            image: {
              src: `${P}/budgets.webp`,
              alt: "The Budgets screen: a ₹20,000 everyday budget with ₹530 spent, and category rows for Food & dining, Food delivery and Transport",
              width: 1600,
              height: 1000,
            },
          },
          {
            title: "Where it went, and how you paid",
            body: "Reports split the month by category and by payment method, with a day-by-day view underneath.",
            image: {
              src: `${P}/reports.webp`,
              alt: "The Reports screen: spending split by category and by payment method — GPay 58%, PhonePe 34%, Cash 8%",
              width: 1600,
              height: 1000,
            },
          },
          {
            title: "A free calculator, no sign-up",
            body: "The same maths as a public tool page, so people can try the idea before they open the app.",
            image: {
              src: `${P}/tool.webp`,
              alt: "The free 'How much can I spend today?' calculator showing ₹391 safe to spend, with the working shown line by line",
              width: 1600,
              height: 1000,
            },
          },
        ],
      },
      {
        eyebrow: "04 / Offline first",
        title: "It works with no network.",
        body: [
          "Entries are saved on the phone first, in IndexedDB, so the app opens and logs instantly in a metro tunnel. You can use it as a guest; signing in with Google only adds sync and backup.",
          "Sync is where bugs hide, so it is built carefully: ids that sort by time (UUIDv7), a per-account lock so two devices cannot sync over each other, a sequence number on every change, and a guard against phones whose clocks are wrong. The API is Express and MongoDB, with backups to S3.",
        ],
        figures: [
          { label: "Automated tests", value: "396" },
          { label: "Test files", value: "31" },
          { label: "Code shared by app and API", value: "One package" },
        ],
      },
      {
        eyebrow: "05 / Trust",
        title: "Private by design, not by promise.",
        body: [
          "Money data is personal, so the privacy rules are part of the build. No SMS permission is ever asked for. The sign-in cookie stays first-party because the site forwards API calls through its own address. Data can be exported as CSV at any time.",
          "In production the API runs with security headers, rate limits and structured logs, and errors go to Sentry.",
        ],
      },
      {
        eyebrow: "06 / On the phone",
        title: "Made for one thumb.",
        body: [
          "Paisaroz is a web app you can install on your phone. Quick add sits at the top of Today, a single + button opens it from anywhere, and the whole app follows reduced-motion settings.",
        ],
        image: {
          src: `${P}/mobile.webp`,
          alt: "Three phone screens of Paisaroz: Today with ₹303 safe to spend, the Entries list, and Reports by category and payment method",
          width: 1600,
          height: 1000,
        },
      },
    ],
    credit:
      "My own product, in free beta: idea, design, web app and API by me. Paisaroz does not read SMS or connect to bank accounts; every entry is typed in by the user.",
  },
  {
    slug: "nextround",
    intro:
      "NextRound is my own interview-prep platform for web, backend and mobile developers: 4,660 questions over 31 topics, from HTML to system design. Every answer has the same shape — a 30-second version, a plain-English deep dive, a real-life example, a diagram and code — and the whole site runs with no server, no database and no login.",
    chapters: [
      {
        eyebrow: "01 / The problem",
        title: "A place to study, not to scroll.",
        body: [
          "Most prep sites are long pages of copied answers, broken up by ads and sign-up walls. I wanted the opposite: one question per page, a fixed structure, and the short answer you would actually say in the first 30 seconds of an interview right at the top.",
        ],
        image: {
          src: `${N}/question.webp`,
          alt: "A NextRound question page, 'What is a closure in JavaScript?', with Save, Mark as done and Copy quick answer buttons and an 'On this page' section list",
          width: 1600,
          height: 1000,
          caption: "A question page. The section list follows you as you read.",
        },
      },
      {
        eyebrow: "02 / Content as code",
        title: "4,660 pages, one template.",
        body: [
          "Every question is an MDX file with typed front matter: difficulty, level, type, tags and companies. A schema checks all of it at build time, so a page with a missing field or a wrong topic never reaches the site.",
          "Diagrams are written as Mermaid text inside the file and drawn in the browser only when one scrolls near, themed for dark and light.",
        ],
        image: {
          src: `${N}/diagram.webp`,
          alt: "A Mermaid flowchart on a NextRound page showing how makeCounter() creates and keeps a closure",
          width: 1600,
          height: 1000,
        },
        figures: [
          { label: "Questions", value: "4,660" },
          { label: "Topics", value: "31" },
          { label: "Minimum per topic", value: "150" },
        ],
        note: "The answers were drafted with AI under a strict template. The build rejects any page that breaks it, and a question is only marked 'asked in a real interview' with a real source.",
      },
      {
        eyebrow: "03 / Beyond reading",
        title: "Plans, practice and progress.",
        body: [
          "Reading is only half of preparing, so the questions feed several ways to study.",
        ],
        points: [
          {
            title: "Topic hubs with filters",
            body: "Search, difficulty, level, type and progress filters. The filter state lives in the address, so a filtered list can be shared.",
            image: {
              src: `${N}/topic.webp`,
              alt: "The React topic hub: 150 questions, a progress bar, a search box and filters, and question rows with a save button",
              width: 1600,
              height: 1000,
            },
          },
          {
            title: "Roadmaps",
            body: "Four roles, each with 7, 30 and 90-day plans built from real questions. Ticking a question anywhere moves the plan forward.",
            image: {
              src: `${N}/roadmap.webp`,
              alt: "The Frontend 30-day plan: 360 questions over 30 days, listed day by day with HTML and CSS first",
              width: 1600,
              height: 1000,
            },
          },
          {
            title: "Practice",
            body: "Flashcards with spaced repetition, a 'guess the output' quiz and a timed mock interview where you rate yourself.",
            image: {
              src: `${N}/practice.webp`,
              alt: "The Practice page with Flashcards, Output quiz and Mock interview tabs, showing a JavaScript flashcard",
              width: 1600,
              height: 1000,
            },
          },
        ],
      },
      {
        eyebrow: "04 / No server",
        title: "Everything static, everything yours.",
        body: [
          "Every page is generated at build time. Search uses an index built at the same time and loaded only when you open it. Saved questions, progress, notes and streaks stay in your browser, with a versioned backup file you can export and import.",
          "A hand-written service worker keeps visited and saved pages readable offline. Long lists of links now prefetch only when you hover or touch one, instead of every link that scrolls past — which cut the hosting traffic a single topic page could cause.",
        ],
        figures: [
          { label: "Server or database", value: "None" },
          { label: "Prefetched while scrolling a topic hub", value: "~5 MB → hover only" },
        ],
      },
      {
        eyebrow: "05 / Fast on a phone",
        title: "A showcase landing, a calm study mode.",
        body: [
          "The landing page uses 3D, GSAP scroll scenes and React Bits effects; study pages stay quiet so reading comes first. The 3D scene is skipped on small screens and loads only when the browser is idle. One effect, a logo marquee, cost about 700 ms of main-thread time on mobile, so it was replaced with plain CSS.",
        ],
        figures: [
          { label: "Lighthouse Performance, mobile landing", value: "51 → 91" },
          { label: "Lighthouse Performance, mobile question page", value: "73 → 98" },
        ],
        note: "Lighthouse mobile runs on the production build, before and after the performance work.",
      },
      {
        eyebrow: "06 / On the phone",
        title: "Installable, and built for thumbs.",
        body: [
          "Phones get a bottom navigation bar, a collapsible section list on question pages, and a design checked at 360 px. The site installs as an app, and every animation respects reduced-motion settings.",
        ],
        image: {
          src: `${N}/mobile.webp`,
          alt: "Three phone screens of NextRound: the landing hero, the event-loop question page and the Practice page",
          width: 1600,
          height: 1000,
        },
      },
    ],
    credit:
      "My own product: idea, design, content system and code by me. Free to use, with no login.",
  },
];

export const getBuildStory = (slug: string) => buildStories.find((s) => s.slug === slug);
