export const DEFAULT_PASSING_SCORE = 65;

export type PosttestEndAction = "finish" | "retake";

export interface QuizAttemptRecord {
  attemptNumber: number;
  score: number;
  correctCount: number;
  totalQuestions: number;
  isRetake: boolean;
  submittedAt: string;
}

export interface LessonProgressState {
  system: string;
  slug: string;
  title?: string;
  materialCompleted: boolean;
  posttestCompleted: boolean;
  passingScore?: number;
  attempts: QuizAttemptRecord[];
}

export interface AutoFeedPayload {
  system: string;
  slug: string;
  title: string;
  score: number;
  attemptNumber: number;
  isRemedial: boolean;
  isRetake: boolean;
  createdAt: string;
}

export interface RaportRow {
  system: string;
  slug: string;
  title: string;
  materialCompleted: boolean;
  posttestCompleted: boolean;
  passingScore: number;
  isRemedial: boolean;
  canRetakeOnRemedial: boolean;
  attemptCount: number;
  latestScore: number | null;
  bestScore: number | null;
  eligibleForRaport: boolean;
}

export interface PosttestEndNotice {
  headline: string;
  feedNotice: string;
  showRetakeButton: boolean;
  showFinishButton: boolean;
}

export function isScoreRemedial(
  score: number | null,
  passingScore: number = DEFAULT_PASSING_SCORE
): boolean {
  if (score === null || Number.isNaN(score)) return false;
  return score < passingScore;
}

/**
 * Posting otomatis ke /feed HANYA terjadi saat:
 * 1. Materi sudah selesai (materialCompleted === true)
 * 2. Posttest sudah selesai (posttestCompleted === true)
 * 3. Mahasiswa menekan tombol "Selesai" (action === "finish")
 * Jika memilih "Retake" (action === "retake"), TIDAK diposting ke /feed, tetapi tetap tercatat di /raport.
 */
export function shouldAutoPublishToFeed(
  state: LessonProgressState,
  action: PosttestEndAction
): boolean {
  if (action !== "finish") return false;
  if (!state.materialCompleted) return false;
  if (!state.posttestCompleted) return false;
  return state.attempts.length >= 1;
}

export function buildAutoFeedPayload(
  state: LessonProgressState,
  action: PosttestEndAction
): AutoFeedPayload | null {
  if (!shouldAutoPublishToFeed(state, action)) return null;
  const passing = state.passingScore ?? DEFAULT_PASSING_SCORE;
  const latest = state.attempts[state.attempts.length - 1];
  return {
    system: state.system,
    slug: state.slug,
    title: state.title || state.slug,
    score: latest.score,
    attemptNumber: latest.attemptNumber,
    isRemedial: isScoreRemedial(latest.score, passing),
    isRetake: latest.isRetake,
    createdAt: latest.submittedAt,
  };
}

/**
 * Teks penjelasan yang wajib tampil jelas di layar akhir posttest
 * sebelum mahasiswa menekan "Selesai" atau "Retake".
 */
export function getPosttestEndNotice(state: LessonProgressState): PosttestEndNotice {
  const passing = state.passingScore ?? DEFAULT_PASSING_SCORE;
  const latest = state.attempts[state.attempts.length - 1];
  const score = latest ? latest.score : null;
  const remedial = isScoreRemedial(score, passing);

  if (!state.materialCompleted) {
    return {
      headline: "Materi Belum Selesai",
      feedNotice:
        "Selesaikan materi terlebih dahulu agar skor posttest masuk ke Raport dan dapat diposting ke Feed.",
      showRetakeButton: false,
      showFinishButton: false,
    };
  }

  if (remedial) {
    return {
      headline: `Skor ${score} (Remedial — batas lulus ${passing})`,
      feedNotice:
        "Perhatian: Jika menekan tombol Selesai, skor ini akan otomatis diposting ke Feed. Jika memilih Retake, hasil ini tetap tercatat di Raport dan tidak diposting ke Feed.",
      showRetakeButton: true,
      showFinishButton: true,
    };
  }

  return {
    headline: `Skor ${score} (Lulus — batas lulus ${passing})`,
    feedNotice:
      "Perhatian: Menekan tombol Selesai akan otomatis memposting skor posttest kamu ke Feed dan menyimpannya di Raport.",
    showRetakeButton: false,
    showFinishButton: true,
  };
}

/**
 * Rekap /raport hanya aktif dan dihitung resmi bila materi sudah selesai.
 * Seluruh percobaan (termasuk retake) tetap tercatat di Raport.
 */
export function buildRaportRow(state: LessonProgressState): RaportRow {
  const passing = state.passingScore ?? DEFAULT_PASSING_SCORE;
  const eligibleForRaport = Boolean(state.materialCompleted);
  const scores = eligibleForRaport ? state.attempts.map((a) => a.score) : [];
  const latestScore = scores.length > 0 ? scores[scores.length - 1] : null;
  const bestScore = scores.length > 0 ? Math.max(...scores) : null;
  const finishedPosttest =
    eligibleForRaport && Boolean(state.posttestCompleted && scores.length > 0);
  const remedial = finishedPosttest && isScoreRemedial(latestScore, passing);

  return {
    system: state.system,
    slug: state.slug,
    title: state.title || state.slug,
    materialCompleted: eligibleForRaport,
    posttestCompleted: finishedPosttest,
    passingScore: passing,
    isRemedial: remedial,
    canRetakeOnRemedial: remedial,
    attemptCount: eligibleForRaport ? state.attempts.length : 0,
    latestScore,
    bestScore,
    eligibleForRaport,
  };
}
