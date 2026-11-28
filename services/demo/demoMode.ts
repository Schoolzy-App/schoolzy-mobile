import type { AuthUser } from "@/types/api";

/**
 * Demo mode: a local preview of the student app with made-up data, for
 * showing screens before their backend exists.
 *
 * On only in a development bundle AND with `EXPO_PUBLIC_DEMO_MODE=student`.
 * `__DEV__` is false in every store/EAS release build, so a release can never
 * start in demo mode, whatever its environment says.
 */
export const DEMO_MODE =
  __DEV__ && process.env.EXPO_PUBLIC_DEMO_MODE === "student";

/** The fake signed-in student. No real account behind it. */
export const DEMO_STUDENT: AuthUser = {
  id: "demo-student",
  email: null,
  name: "Malek Demo",
  userType: "Student",
  profileId: "0",
};
