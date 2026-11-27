import type { StudentMeDto } from "@/types/api";

import { request } from "./client";
import { ROUTES } from "./config";

/**
 * The student app's own endpoints. Student tokens only; the server resolves
 * the student from the token, so no id is ever sent from here.
 */
export const studentSelfApi = {
  me(): Promise<StudentMeDto> {
    return request<StudentMeDto>({ method: "GET", url: ROUTES.student.me });
  },
};
