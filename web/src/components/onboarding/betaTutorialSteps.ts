export type BetaTutorialStepId =
  | "pick_lesson"
  | "pretest_unsure"
  | "seya_companion"
  | "defer_posttest"
  | "hide_score"
  | "community"
  | "dominion"
  | "leaderboard"
  | "neverending";

export interface BetaTutorialStep {
  id: BetaTutorialStepId;
  title: string;
  body: string;
  highlightTerms: string[];
  targetSelector: string;
  routeHint: string;
  authRoute?: string;
  requireUserAction: boolean;
  completesOnLessonDone?: boolean;
}

export const BETA_TUTORIAL_CONFIG = {
  allowSkip: false,
  requireOneCompletedLesson: true,
  storageKey: "dr_beta_tutorial_v1",
  authPath: "halaman masuk",
} as const;

export const BETA_TUTORIAL_STEPS: BetaTutorialStep[] = [
  {
    id: "pick_lesson",
    title: "Mulai dari satu materi dulu",
    body: "Arahkan ke kartu materi pertama dan buka ruang belajarnya. Jika belum login, kamu perlu login dulu di halaman masuk.",
    highlightTerms: ["kartu materi pertama", "ruang belajarnya", "halaman masuk"],
    targetSelector: '[data-tutorial="lesson-card-first"]',
    routeHint: "katalog materi",
    authRoute: "halaman masuk",
    requireUserAction: true,
  },
  {
    id: "pretest_unsure",
    title: "Pretest tanpa tekanan",
    body: "Jika kamu belum tahu, tenang saja—ada pilihan ini.",
    highlightTerms: ["pilihan ini"],
    targetSelector: '[data-tutorial="pretest-unsure-option"]',
    routeHint: "katalog materi",
    requireUserAction: true,
  },
  {
    id: "seya_companion",
    title: "Temani dengan Seya",
    body: "Seya selalu ada di sampingmu.",
    highlightTerms: ["Seya"],
    targetSelector: '[data-tutorial="seya-callout"]',
    routeHint: "katalog materi",
    requireUserAction: false,
  },
  {
    id: "defer_posttest",
    title: "Tunda posttest & lokasi pengingat",
    body: "Bisa tunda posttest dan akses pengingatnya di mana saja—di /notifications—lalu Seya temani sampai posttest selesai.",
    highlightTerms: ["tunda posttest", "/notifications", "Seya"],
    targetSelector: '[data-tutorial="defer-posttest-btn"]',
    routeHint: "/notifications",
    requireUserAction: false,
  },
  {
    id: "hide_score",
    title: "Kontrol nilai di Feed",
    body: "Bisa sembunyikan nilai saat berbagi ke Feed.",
    highlightTerms: ["sembunyikan nilai", "Feed"],
    targetSelector: '[data-tutorial="feed-hide-score-toggle"]',
    routeHint: "/feed",
    requireUserAction: false,
  },
  {
    id: "community",
    title: "Ruang Komunitas",
    body: "Diskusi, saling menguatkan, dan pantau aktivitas belajar bareng di Komunitas.",
    highlightTerms: ["Komunitas"],
    targetSelector: '[data-tutorial="community-section"]',
    routeHint: "/communities",
    requireUserAction: false,
  },
  {
    id: "dominion",
    title: "Mode Dominion",
    body: "Kenali arena dan tantangan di Dominion untuk menguji konsistensi pemahamanmu.",
    highlightTerms: ["Dominion"],
    targetSelector: '[data-tutorial="dominion-section"]',
    routeHint: "/explore",
    requireUserAction: false,
  },
  {
    id: "leaderboard",
    title: "Leaderboard baru",
    body: "Pantau progres di Leaderboard baru tanpa mengekspos EXP mentah bila tidak diizinkan.",
    highlightTerms: ["Leaderboard baru"],
    targetSelector: '[data-tutorial="leaderboard-card"]',
    routeHint: "/ranking",
    requireUserAction: false,
  },
  {
    id: "neverending",
    title: "NEVERENDING",
    body: "Buka kartu atau menu NEVERENDING di katalog materi atau /neverending sebagai latihan lanjutan tanpa batas.",
    highlightTerms: ["NEVERENDING", "/neverending"],
    targetSelector: '[data-tutorial="neverending-entry"]',
    routeHint: "/neverending",
    requireUserAction: true,
    completesOnLessonDone: true,
  },
];
