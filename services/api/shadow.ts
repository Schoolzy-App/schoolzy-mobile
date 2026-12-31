import type { ParentShadowPageDto } from "@/types/api";
import { acceptLanguageHeader } from "@/utils/language";

import { request } from "./client";
import { API_BASE_URL, API_VERSION, ROUTES } from "./config";
import { fileAuthHeaders } from "./fileAuth";

/** People of Determination — a child's shadow teacher (schedule and attendance). */
export const shadowApi = {
  /** GET …/shadow?month=yyyy-MM — the newest month without it. */
  get(studentSeasonId: number, month?: string | null): Promise<ParentShadowPageDto> {
    return request<ParentShadowPageDto>({
      method: "GET",
      url: ROUTES.shadow.get(studentSeasonId),
      params: month ? { month } : undefined,
      headers: acceptLanguageHeader(),
    });
  },

  // ── Month PDF ─────────────────────────────────────────────────────────
  getPdfUrl(studentSeasonId: number, month: string): string {
    const [year, m] = month.split("-").map(Number);
    return `${API_BASE_URL}${ROUTES.shadow.pdf(studentSeasonId)}?year=${year}&month=${m}&api-version=${API_VERSION}`;
  },

  async getPdfHeaders(): Promise<Record<string, string>> {
    return { ...(await fileAuthHeaders()), ...acceptLanguageHeader() };
  },
};
