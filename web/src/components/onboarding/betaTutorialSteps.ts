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
    body: "Pilih kategori dan satu materi yang ingin kamu pelajari untuk membuka ruang belajarnya.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="lesson-card-first"]',
    routeHint: "/materi",
    authRoute: "/auth",
    requireUserAction: true,
  },
  {
    id: "pretest_unsure",
    title: "Pretest tanpa tekanan",
    body: "Kalau ketemu soal yang belum yakin jawabannya, kamu bisa pilih “Hehe, saya belum tahu” di bawah opsi E.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="pretest-unsure-option"]',
    routeHint: "/materi",
    requireUserAction: true,
  },
  {
    id: "seya_companion",
    title: "Bedah materi bersama Seya",
    body: "Di ruang baca ini materinya disusun ringkas bareng Seya. Baca sekilas, lalu gulir ke paling bawah untuk lanjut ke posttest.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="seya-callout"]',
    routeHint: "/materi",
    requireUserAction: true,
  },
  {
    id: "defer_posttest",
    title: "Pengingat posttest di Notifikasi",
    body: "Semua posttest yang masih tertunda tersimpan di sini supaya kamu bisa lanjut kapan saja. Kalau sudah lihat, mampir ke Feed yuk.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="defer-posttest-btn"]',
    routeHint: "/notifications",
    requireUserAction: true,
  },
  {
    id: "hide_score",
    title: "Feed Sejawat & privasi nilai",
    body: "Di Feed kamu bisa berbagi catatan, pertanyaan, atau progres belajar—dan bebas menyembunyikan nilai kalau mau. Yuk lanjut ke Komunitas.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="feed-hide-score-toggle"]',
    routeHint: "/feed",
    requireUserAction: true,
  },
  {
    id: "community",
    title: "Ruang Komunitas",
    body: "Di sini ada ruang diskusi OSCE, kasus klinis, dan Diskusi Hangat bareng sejawat. Coba gulir ke bawah sampai bertemu Peta Dominion.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="community-section"]',
    routeHint: "/communities",
    requireUserAction: true,
  },
  {
    id: "dominion",
    title: "Peta Dominion FK Indonesia",
    body: "Ini peta 12 wilayah Dominion tempat kampus-kampus FK bernaung. Setelah melihatnya, coba buka Peringkat.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="dominion-section"]',
    routeHint: "/communities",
    requireUserAction: true,
  },
  {
    id: "leaderboard",
    title: "Peringkat Umum & Materi",
    body: "Di sini kamu bisa memantau capaian secara umum maupun lewat tab Materi tanpa memaksa menampilkan EXP mentah. Terakhir, buka Materi untuk kenalan dengan Neverending.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="leaderboard-card"]',
    routeHint: "/ranking",
    requireUserAction: true,
  },
  {
    id: "neverending",
    title: "Mode Neverending",
    body: "Latihan campuran lintas materi tanpa batas untuk mengasah ingatanmu kapan saja.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="neverending-entry"]',
    routeHint: "/neverending",
    requireUserAction: true,
    completesOnLessonDone: true,
  },
];
