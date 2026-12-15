import type { ParentBehaviourPlanDto } from "@/types/api";
import { acceptLanguageHeader } from "@/utils/language";

import { request } from "./client";
import { API_BASE_URL, API_VERSION, ROUTES } from "./config";
import { fileAuthHeaders } from "./fileAuth";

/** People of Determination — a child's behaviour support plan (the parent part). */
export const behaviourPlanApi = {
  /** GET …/behaviour-plan */
  get(studentSeasonId: number): Promise<ParentBehaviourPlanDto> {
    return request<ParentBehaviourPlanDto>({
      method: "GET",
      url: ROUTES.behaviourPlan.get(studentSeasonId),
      headers: acceptLanguageHeader(),
    });
  },

  /** POST …/behaviour-plan/read — "I've read it" for the current version. */
  markRead(studentSeasonId: number): Promise<boolean> {
    return request<boolean>({
      method: "POST",
      url: ROUTES.behaviourPlan.read(studentSeasonId),
      headers: acceptLanguageHeader(),
    });
  },

  // ── PDF ───────────────────────────────────────────────────────────────
  getPdfUrl(studentSeasonId: number): string {
    return `${API_BASE_URL}${ROUTES.behaviourPlan.pdf(studentSeasonId)}?api-version=${API_VERSION}`;
  },

  async getPdfHeaders(): Promise<Record<string, string>> {
    return { ...(await fileAuthHeaders()), ...acceptLanguageHeader() };
  },
};
