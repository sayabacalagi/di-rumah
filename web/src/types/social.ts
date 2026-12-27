import type { GifAttachment } from "@/lib/feed/gif";

export type IdentityMode = "pseudonymous" | "professional" | "anonymous";
export type PostType = "discussion" | "note" | "experience" | "achievement" | "checkin";
export type MedicalLabel =
  | "community_discussion"
  | "student_notes"
  | "faculty_reviewed"
  | "evidence_based"
  | "official_material";

export interface CommentSummary {
  count: number;
  participants: string[];
}

export interface ReactionSummary {
  counts: Record<string, number>;
  mine: string[];
  bookmarked: boolean;
}

export interface FeedPost {
  author_rank?: 1 | 2 | 3 | null;
  community?: { slug: string; name: string } | null;
  id: string;
  public_author_id: string | null;
  author_display_name: string;
  author_handle: string | null;
  author_avatar_url: string | null;
  author_stage: string | null;
  author_affiliation: string | null;
  identity_mode: IdentityMode;
  is_anonymous: boolean;
  is_owner: boolean;
  post_type: PostType;
  medical_label: MedicalLabel;
  content: string;
  reference_meta: { source?: string; gif?: GifAttachment } | null;
  created_at: string;
  reaction_summary?: ReactionSummary;
  comment_summary?: CommentSummary;
}

export interface CurrentUserProfile {
  avatar_url?: string | null;
  rank?: 1 | 2 | 3 | null;
  id: string;
  handle: string;
  display_name: string;
  bio: string;
  academic_affiliation: string;
  education_stage: string;
  default_identity_mode: "pseudonymous" | "professional";
}
