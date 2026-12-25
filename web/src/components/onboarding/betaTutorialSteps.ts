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
    body: "Kalau belum yakin jawabannya, pilih opsi “Hehe, saya belum tahu”. Setelah soal pertama dijawab, layar akan bersih agar kamu fokus sampai selesai.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="pretest-unsure-option"]',
    routeHint: "/materi",
    requireUserAction: true,
  },
  {
    id: "seya_companion",
    title: "Bedah materi bersama Seya",
    body: "Di sini materi disusun ringkas dan terstruktur bersama Seya. Baca sekilas lalu scroll ke paling bawah untuk menemukan tombol Lanjut ke posttest.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="seya-callout"]',
    routeHint: "/materi",
    requireUserAction: true,
  },
  {
    id: "defer_posttest",
    title: "Tunda posttest & Notifikasi",
    body: "Belum sempat posttest sekarang? Kamu bisa klik Kerjakan nanti, lalu buka ikon lonceng Notifikasi di atas untuk melihat pengingatnya kapan saja.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="defer-posttest-btn"]',
    routeHint: "/notifications",
    requireUserAction: true,
  },
  {
    id: "hide_score",
    title: "Kontrol nilai di Feed",
    body: "Di Feed, kamu bebas menyembunyikan nilai saat berbagi progres belajar. Sekarang klik menu Komunitas di atas untuk lanjut.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="feed-hide-score-toggle"]',
    routeHint: "/feed",
    requireUserAction: true,
  },
  {
    id: "community",
    title: "Ruang Komunitas",
    body: "Diskusi dan saling menguatkan bareng sejawat di Komunitas. Coba scroll ke bawah sampai bertemu peta Dominion.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="community-section"]',
    routeHint: "/communities",
    requireUserAction: true,
  },
  {
    id: "dominion",
    title: "Mode Dominion",
    body: "Ini peta wilayah Dominion tempat kampusmu bernaung. Setelah melihatnya, klik menu Peringkat di atas untuk lanjut.",
    highlightTerms: [],
    targetSelector: '[data-tutorial="dominion-section"]',
    routeHint: "/communities",
    requireUserAction: true,
  },
  {
    id: "leaderboard",
    title: "Peringkat baru",
    body: "Pantau progres belajarmu di Peringkat dengan tampilan yang bersih. Sekarang klik menu Materi di atas untuk membuka mode Neverending.",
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
