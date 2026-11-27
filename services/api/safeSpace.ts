import type {
  CreateSafeSpaceCaseInput,
  CreateSafeSpaceCaseResponseDto,
  SafeSpaceCaseDetailDto,
  SafeSpaceCaseListItemDto,
  SafeSpaceCategoryDto,
} from "@/types/api";

import { request } from "./client";
import { API_BASE_URL, API_VERSION, ROUTES } from "./config";
import { fileAuthHeaders } from "./fileAuth";
import { appendFile } from "./multipart";

/** Matches the server limit; the form stops at this many photos. */
export const SAFE_SPACE_MAX_ATTACHMENTS = 3;
/** Server limit per photo. */
export const SAFE_SPACE_MAX_PHOTO_BYTES = 8 * 1024 * 1024;
/** Server limit for a description or a message. */
export const SAFE_SPACE_MAX_TEXT_LENGTH = 4000;

/**
 * Student wellbeing cases. Every call is student-only on the server, which
 * resolves the student from the token — no student id is ever sent.
 *
 * Nothing here logs case text: request bodies are skipped from the network
 * log (`_skipBodyLog`), since what a student writes here is the most sensitive
 * content in the app.
 */
export const safeSpaceApi = {
  categories(): Promise<SafeSpaceCategoryDto[]> {
    return request<SafeSpaceCategoryDto[]>({
      method: "GET",
      url: ROUTES.safeSpace.categories,
    });
  },

  list(): Promise<SafeSpaceCaseListItemDto[]> {
    return request<SafeSpaceCaseListItemDto[]>({
      method: "GET",
      url: ROUTES.safeSpace.cases,
      _skipBodyLog: true,
    });
  },

  detail(id: number): Promise<SafeSpaceCaseDetailDto> {
    return request<SafeSpaceCaseDetailDto>({
      method: "GET",
      url: ROUTES.safeSpace.detail(id),
      _skipBodyLog: true,
    });
  },

  /**
   * POST /api/mobile/safe-space/cases (multipart). The caller owns the
   * idempotency key so a retry after a timeout can't file the case twice.
   */
  create(
    input: CreateSafeSpaceCaseInput,
    idempotencyKey: string,
  ): Promise<CreateSafeSpaceCaseResponseDto> {
    const form = new FormData();
    form.append("categoryId", String(input.categoryId));
    form.append("description", input.description);
    form.append("shareIdentity", String(input.shareIdentity));
    form.append("isUrgent", String(input.isUrgent));
    input.attachments
      .slice(0, SAFE_SPACE_MAX_ATTACHMENTS)
      .forEach((file) => appendFile(form, "attachments", file));

    return request<CreateSafeSpaceCaseResponseDto>({
      method: "POST",
      url: ROUTES.safeSpace.cases,
      data: form,
      headers: {
        "Content-Type": "multipart/form-data",
        "Idempotency-Key": idempotencyKey,
      },
      _skipBodyLog: true,
    });
  },

  sendMessage(
    caseId: number,
    text: string,
    idempotencyKey: string,
  ): Promise<boolean> {
    return request<boolean>({
      method: "POST",
      url: ROUTES.safeSpace.messages(caseId),
      data: { text },
      headers: { "Idempotency-Key": idempotencyKey },
      _skipBodyLog: true,
    });
  },

  attachmentUrl(caseId: number, attachmentId: number): string {
    return `${API_BASE_URL}${ROUTES.safeSpace.attachment(caseId, attachmentId)}?api-version=${API_VERSION}`;
  },

  attachmentHeaders: fileAuthHeaders,
};
