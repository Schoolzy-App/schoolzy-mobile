import type {
  NewsletterDetailDto,
  NewsletterDto,
  NewsletterItemSource,
} from "@/types/api";

import { request } from "./client";
import { API_BASE_URL, API_VERSION, ROUTES } from "./config";
import { fileAuthHeaders } from "./fileAuth";

/**
 * Parents use `api/mobile/newsletters`; students `api/mobile/student/newsletters`
 * (same shapes, `isRead` always null, nothing is marked read).
 */
export type NewsletterAudience = "parent" | "student";

export const newslettersApi = {
  /** GET /api/mobile/newsletters (or student/newsletters) */
  list(audience: NewsletterAudience = "parent"): Promise<NewsletterDto[]> {
    return request<NewsletterDto[]>({
      method: "GET",
      url: audience === "student" ? ROUTES.student.newsletters : ROUTES.newsletters.list,
    });
  },

  /**
   * GET /api/mobile/newsletters/{source}/{id}
   *
   * The server marks the newsletter read as part of this call.
   */
  detail(
    source: NewsletterItemSource,
    id: number,
    audience: NewsletterAudience = "parent",
  ): Promise<NewsletterDetailDto> {
    return request<NewsletterDetailDto>({
      method: "GET",
      url:
        audience === "student"
          ? ROUTES.student.newsletter(source, id)
          : ROUTES.newsletters.detail(source, id),
    });
  },

  /**
   * GET /api/mobile/newsletters/{source}/{id}/file returns raw bytes.
   *
   * `source` is not optional: the list mixes newsletters with student reports
   * whose ids come from different tables, so the id alone is ambiguous and the
   * backend picks the file location from `source`.
   */
  getFileUrl(
    source: NewsletterItemSource,
    id: number,
    audience: NewsletterAudience = "parent",
  ): string {
    const path =
      audience === "student"
        ? ROUTES.student.newsletterFile(source, id)
        : ROUTES.newsletters.file(source, id);
    return `${API_BASE_URL}${path}?api-version=${API_VERSION}`;
  },

  /** Auth headers for the binary endpoint above. */
  getFileHeaders: fileAuthHeaders,
};
