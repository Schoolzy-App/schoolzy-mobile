/**
 * Safe Space DTOs — `/api/mobile/safe-space/*` (student wellbeing cases).
 *
 * Matches the built contract in docs/wellbeing-api-spec.md (Schoolzy-LMS
 * branch `feature/wellbeing-safe-space`). Student tokens only; the server
 * resolves the student from the token.
 */

/** 1 Sent, 2 Seen, 3 In progress, 4 Closed. */
export type SafeSpaceCaseStatus = 1 | 2 | 3 | 4;

/** GET /api/mobile/safe-space/categories */
export interface SafeSpaceCategoryDto {
  id: number;
  name: string;
}

/** One row of GET /api/mobile/safe-space/cases */
export interface SafeSpaceCaseListItemDto {
  id: number;
  categoryId: number;
  categoryName: string;
  /** First line or two of the description. */
  preview: string;
  status: SafeSpaceCaseStatus;
  /** Whether the student chose to share their name on this case. */
  shareIdentity: boolean;
  isUrgent: boolean;
  createdAt: string;
  /** Last message from either side, for list ordering. */
  lastActivityAt: string | null;
  /** Replies from the school the student hasn't opened yet. */
  unreadCount: number;
}

export interface SafeSpaceAttachmentDto {
  id: number;
  fileName: string;
  contentType: string;
}

export interface SafeSpaceMessageDto {
  id: number;
  /** True when the student wrote it; false for the school's replies. */
  fromStudent: boolean;
  /**
   * How the school side is shown, e.g. "School counsellor". Never a person's
   * private details; null on the student's own messages.
   */
  senderLabel: string | null;
  text: string;
  sentAt: string;
}

/** GET /api/mobile/safe-space/cases/{id} */
export interface SafeSpaceCaseDetailDto {
  id: number;
  categoryId: number;
  categoryName: string;
  description: string;
  status: SafeSpaceCaseStatus;
  shareIdentity: boolean;
  isUrgent: boolean;
  createdAt: string;
  /** False once the case is Closed; the server refuses messages then. */
  canReply: boolean;
  attachments: SafeSpaceAttachmentDto[];
  /** Oldest first. */
  messages: SafeSpaceMessageDto[];
}

/** Body for POST /api/mobile/safe-space/cases (sent as multipart). */
export interface CreateSafeSpaceCaseInput {
  categoryId: number;
  description: string;
  /** Chosen explicitly by the student on every case — there is no default. */
  shareIdentity: boolean;
  isUrgent: boolean;
  /** Up to 3 images, JPEG or PNG only (HEIC is refused), ≤ 8 MB each. */
  attachments: { uri: string; name: string; type: string }[];
}

/** POST /api/mobile/safe-space/cases → the new case id. */
export interface CreateSafeSpaceCaseResponseDto {
  id: number;
}

/**
 * POST /api/mobile/safe-space/cases/{id}/messages. `caseId` goes in the route
 * only; the body is `{ text }` and the response is `data: true`.
 */
export interface SendSafeSpaceMessageInput {
  caseId: number;
  text: string;
}
