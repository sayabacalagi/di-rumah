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
  authPath: "/auth",
} as const;

export const BETA_TUTORIAL_STEPS: BetaTutorialStep[] = [
  {
    id: "pick_lesson",
    title: "Mulai dari satu materi dulu",
    body: "Pilih kategori dan kartu materi yang ingin kamu pelajari, lalu buka ruang belajarnya.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="lesson-card-first"]',
    routeHint: "/materi",
    authRoute: "/auth",
    requireUserAction: true,
  },
  {
    id: "pretest_unsure",
    title: "Pretest tanpa tekanan",
    body: "Mulai pretest dulu ya. Kalau belum yakin jawabannya, kamu bisa pilih opsi “Hehe, saya belum tahu”.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="pretest-unsure-option"]',
    routeHint: "/materi",
    requireUserAction: false,
  },
  {
    id: "seya_companion",
    title: "Temani dengan Seya",
    body: "Seya selalu ada di sampingmu untuk bantu bedah konsep pelan-pelan tanpa terburu-buru.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="seya-callout"]',
    routeHint: "/materi",
    requireUserAction: false,
  },
  {
    id: "defer_posttest",
    title: "Tunda posttest & pengingat",
    body: "Kamu bisa menunda posttest kapan saja dan cek pengingatnya di halaman Notifikasi—Seya temani sampai tuntas.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="defer-posttest-btn"]',
    routeHint: "/notifications",
    requireUserAction: false,
  },
  {
    id: "hide_score",
    title: "Kontrol nilai di Feed",
    body: "Kamu bebas menyembunyikan nilai saat berbagi progres belajar ke Feed agar tetap nyaman.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="feed-hide-score-toggle"]',
    routeHint: "/feed",
    requireUserAction: false,
  },
  {
    id: "community",
    title: "Ruang Komunitas",
    body: "Diskusi, saling menguatkan, dan pantau aktivitas belajar bareng sejawat di Komunitas.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="community-section"]',
    routeHint: "/communities",
    requireUserAction: false,
  },
  {
    id: "dominion",
    title: "Mode Dominion",
    body: "Kenali arena dan peta wilayah Dominion untuk menguji konsistensi pemahamanmu.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="dominion-section"]',
    routeHint: "/communities",
    requireUserAction: false,
  },
  {
    id: "leaderboard",
    title: "Peringkat baru",
    body: "Pantau progres di Peringkat dengan tampilan yang bersih dan tetap menjaga privasi belajarmu.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="leaderboard-card"]',
    routeHint: "/ranking",
    requireUserAction: false,
  },
  {
    id: "neverending",
    title: "Mode Neverending",
    body: "Buka menu Neverending kapan pun kamu ingin latihan campuran lintas materi tanpa batas.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="neverending-entry"]',
    routeHint: "/neverending",
    requireUserAction: false,
    completesOnLessonDone: true,
  },
];
