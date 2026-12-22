/**
 * The 2026 recap: a year of company work at Gravitones, counted from git.
 *
 * recap2026.json is generated from the repos' history (work-report/scripts/
 * recap-data.mjs, which stays out of this repo). It holds counts only: no
 * commit messages, file paths, hashes or emails. Lockfiles, build output,
 * generated code, vendored code and images are left out of the line counts,
 * and so are commits that only reformatted, scaffolded or moved code.
 */
import raw from "@/lib/recap2026.json";

export interface RecapProject {
  name: string;
  slug: string | null;
  role: string;
  commits: number;
  add: number;
  del: number;
  activeDays: number;
  files: number;
  repos: number;
  first: string | null;
  last: string | null;
  /** Lines by category: Website, App, Backend, Other. */
  cat: number[];
  catCommits: number[];
  lang: number[];
  types: number[];
  /** My commits as a share of all commits in the project's repos, %. */
  share: number;
}

export interface RecapPiece {
  p: number;
  title: string;
  summary: string;
  commits: number;
  lines: number;
  first: string;
  last: string;
}

export interface RecapData {
  year: number;
  from: string;
  to: string;
  days: number;
  totals: {
    commits: number;
    add: number;
    del: number;
    activeDays: number;
    files: number;
    projects: number;
    repos: number;
    streak: { days: number; from: string; to: string };
    busiestDay: { date: string; commits: number };
    busiestMonth: { month: number; commits: number };
    weekend: number;
    /** Commits by clock time, any day: 05–09, 10–18 (office hours), 19–21, 22–04. */
    tod: number[];
    /** Commits in office hours on a working day. */
    office: number;
    flagged: number;
  };
  cats: string[];
  langs: string[];
  types: string[];
  projects: RecapProject[];
  /** [day of year][project] commits. */
  daily: number[][];
  /** [month][project] = [commits, lines]. */
  monthly: [number, number][][];
  /** [project][weekday Mon..Sun][hour] commits. */
  hourWeek: number[][][];
  quarters: { commits: number; lines: number; days: number }[];
  top: RecapPiece[];
  extra: RecapExtra;
}

/**
 * Work outside the office's hours. Office: 10:00–19:00, Monday to Saturday.
 * Holidays: every Sunday, and the 1st, 3rd and 5th Saturday of the month.
 * Kinds, in order: evening (19:00–22:00 on a working day), late night
 * (22:00–10:00 on a working day), holiday (any time).
 */
export interface RecapExtra {
  open: number;
  close: number;
  kinds: string[];
  commits: number;
  lines: number;
  /** Commits per kind. */
  kind: number[];
  /** Estimated hours outside office hours: see the page's method note. */
  hours: number;
  holidayHours: number;
  /** Every holiday of the year as [day of year, commits]. */
  holidayList: [number, number][];
  holidays: {
    total: number;
    worked: number;
    sun: { total: number; worked: number; commits: number };
    sat: { total: number; worked: number; commits: number };
  };
  workingDays: number;
  /** Working days with a commit after 19:00. */
  outDays: number;
  /** [month][kind] commits. */
  monthly: number[][];
  /** [project][kind] commits. */
  byProject: number[][];
  topHolidays: { date: string; commits: number; minutes: number; products: [number, number][] }[];
  topWork: { title: string; p: number; commits: number; holiday: number }[];
}

/** Evening, late night, holiday: one emerald, darker to lighter as the hour gets further out. */
export const EXTRA_COLORS = ["#0f7a5a", "#10b981", "#a7f3d0"];
export const EXTRA_NAMES = ["Evenings, 7–10 pm", "Late nights, after 10 pm", "Holidays"];

export const recap = raw as unknown as RecapData;

/**
 * One colour per product, the same in every chart. This order is a checked
 * colour-blind-safe sequence on the black page (adjacent pairs stay apart for
 * every kind of colour blindness), and each product keeps a hue near its own
 * brand: Vedrastores blue, Bookiee orange, Zyrilo amber, Bidyasagar green.
 */
export const PROJECT_COLORS = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef"];

/** Website, App, Backend, Other: one hue, dark to light, labelled wherever it shows. */
export const CAT_COLORS = ["#c3cfe0", "#8a9bb5", "#5a6b86", "#343b46"];
export const CAT_INK = ["#0b0b0b", "#0b0b0b", "#ffffff", "#ffffff"];
export const CAT_NAMES = ["Website", "Mobile app", "Backend", "Other"];

/** The site's emerald, light to dark, for counts (calendar and clock). */
export const HEAT = ["#141414", "#064e3b", "#047857", "#10b981", "#34d399", "#a7f3d0"];

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
/** In full under 10,000; 12K, 1.2M above. */
export const compact = (n: number) => {
  const a = Math.abs(n);
  if (a >= 1e6) return `${(n / 1e6).toFixed(a >= 1e7 ? 0 : 1)}M`;
  if (a >= 1e4) return `${Math.round(n / 1e3)}K`;
  return fmt(n);
};
export const pct = (a: number, b: number) => (b ? (100 * a) / b : 0);

const DAY0 = Date.parse(`${recap.from}T00:00:00Z`);
/** Day of the year (0 = 1 Jan) as a UTC date. */
export const dateOf = (d: number) => new Date(DAY0 + d * 864e5);
export const dayOf = (iso: string) => Math.round((Date.parse(`${iso}T00:00:00Z`) - DAY0) / 864e5);
/** "24 Nov" */
export const shortDate = (d: number) => {
  const x = dateOf(d);
  return `${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]}`;
};
export const shortIso = (iso: string) => shortDate(dayOf(iso));
/** Monday = 0. */
export const weekdayOf = (d: number) => (dateOf(d).getUTCDay() + 6) % 7;

export const totalLines = recap.totals.add + recap.totals.del;
export const dayTotals = recap.daily.map((r) => r.reduce((a, b) => a + b, 0));
