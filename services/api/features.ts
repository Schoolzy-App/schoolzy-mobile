import { parseServerFeatures, type ServerFeatures, type ServerFeaturesDto } from "@/types/api";

import { request } from "./client";
import { ROUTES } from "./config";

/** The school's mobile feature switches (anonymous; see types/api/features.ts). */
export const featuresApi = {
  async get(): Promise<ServerFeatures> {
    const dto = await request<ServerFeaturesDto>({ method: "GET", url: ROUTES.features });
    return parseServerFeatures(dto);
  },
};
