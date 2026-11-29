/**
 * Materials — Schoolzy-LMS PR 275, doc `docs/mobile-api/student-portal-endpoints.md` §3.
 * Published materials of the student's class this year, newest first.
 */

export interface MaterialListItemDto {
  id: number;
  title: string;
  subjectId: number;
  subjectName: string;
  postedAt: string;
  attachmentsCount: number;
  /** MIME types, e.g. "application/pdf", "video/mp4". */
  attachmentTypes: string[];
}

export type MaterialAttachmentKind = "pdf" | "image" | "video" | "audio" | "file";

export interface MaterialAttachmentDto {
  id: number;
  fileName: string;
  contentType: string;
  kind: MaterialAttachmentKind;
  /** Bytes; null when the file is missing on the server. */
  size: number | null;
  /** Absolute; needs the bearer token. */
  url: string;
}

/** GET /api/mobile/student/materials/{id} — 404 when not published or not for the class. */
export interface MaterialDetailDto {
  id: number;
  title: string;
  /** May contain HTML. */
  description: string | null;
  /** The same text without HTML. */
  descriptionText: string | null;
  subjectId: number;
  subjectName: string;
  attachments: MaterialAttachmentDto[];
}
