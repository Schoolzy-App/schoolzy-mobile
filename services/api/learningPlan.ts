import type { LearningPlanDecisionInput, LearningPlanDto } from "@/types/api";
import { acceptLanguageHeader } from "@/utils/language";

import { request } from "./client";
import { API_BASE_URL, API_VERSION, ROUTES } from "./config";
import { fileAuthHeaders } from "./fileAuth";

/**
 * People of Determination — a child's learning plan (IEP / ALP).
 *
 * Accommodation names, the grade and the year come back in the language of
 * `Accept-Language`, so the app sends its own; the PDF follows it too.
 */
export const learningPlanApi = {
  /** GET …/learning-plan — null when the school hasn't sent a plan yet. */
  get(studentSeasonId: number): Promise<LearningPlanDto | null> {
    return request<LearningPlanDto | null>({
      method: "GET",
      url: ROUTES.learningPlan.get(studentSeasonId),
      headers: acceptLanguageHeader(),
    });
  },

  /**
   * POST …/learning-plan/{iepId}/decision — approve, or ask for changes. Saved
   * by the school as evidence that can't be edited. 409 `InclusionPlanChanged`
   * when the plan has a newer version than the one shown.
   */
  decide(
    studentSeasonId: number,
    iepId: number,
    input: LearningPlanDecisionInput,
  ): Promise<void> {
    return request<void>({
      method: "POST",
      url: ROUTES.learningPlan.decision(studentSeasonId, iepId),
      data: input,
      headers: acceptLanguageHeader(),
    });
  },

  // ── PDF ───────────────────────────────────────────────────────────────
  // Raw bytes for the viewer: a URL plus bearer headers, like reports.
  getPdfUrl(studentSeasonId: number, iepId: number): string {
    return `${API_BASE_URL}${ROUTES.learningPlan.pdf(studentSeasonId, iepId)}?api-version=${API_VERSION}`;
  },

  async getPdfHeaders(): Promise<Record<string, string>> {
    return { ...(await fileAuthHeaders()), ...acceptLanguageHeader() };
  },
};
