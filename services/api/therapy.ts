import type { TherapyDto, TherapySessionDto } from "@/types/api";
import { acceptLanguageHeader } from "@/utils/language";

import { request } from "./client";
import { API_BASE_URL, API_VERSION, ROUTES } from "./config";
import { fileAuthHeaders } from "./fileAuth";

/**
 * People of Determination — a child's therapy sessions. Type names come back
 * in the language of `Accept-Language`, so the app sends its own; the month
 * PDF follows it too.
 */
export const therapyApi = {
  /** GET …/therapy?month=yyyy-MM — the newest month with sessions without it. */
  get(studentSeasonId: number, month?: string | null): Promise<TherapyDto> {
    return request<TherapyDto>({
      method: "GET",
      url: ROUTES.therapy.get(studentSeasonId),
      params: month ? { month } : undefined,
      headers: acceptLanguageHeader(),
    });
  },

  /** GET …/therapy/{sessionId} — also marks the summary read for the school. */
  session(studentSeasonId: number, sessionId: number): Promise<TherapySessionDto> {
    return request<TherapySessionDto>({
      method: "GET",
      url: ROUTES.therapy.session(studentSeasonId, sessionId),
      headers: acceptLanguageHeader(),
    });
  },

  // ── Month PDF ─────────────────────────────────────────────────────────
  // Raw bytes for the viewer: a URL plus bearer headers, like the learning plan.
  getPdfUrl(studentSeasonId: number, month: string): string {
    const [year, m] = month.split("-").map(Number);
    return `${API_BASE_URL}${ROUTES.therapy.pdf(studentSeasonId)}?year=${year}&month=${m}&api-version=${API_VERSION}`;
  },

  async getPdfHeaders(): Promise<Record<string, string>> {
    return { ...(await fileAuthHeaders()), ...acceptLanguageHeader() };
  },
};
