import { FeatureFlags } from "@/constants/featureFlags";
import type { AppRole, AuthUser } from "@/types/api";

/**
 * Maps the server's `UserType` to the version of the app to show.
 *
 * This only picks a navigator — it is not a security boundary. The API decides
 * what each token may reach (Parent/Student policies on the server).
 *
 * - Parent, Relative → parent app
 * - Student          → student app, when `FeatureFlags.studentApp` is on
 * - anything else    → null: not supported on mobile, the login is refused
 *
 * A user with no `userType` at all is a session stored before the field was
 * read. Only parents and relatives could sign in back then, so it is a parent.
 */
export function resolveAppRole(user: AuthUser | null): AppRole | null {
  const type = user?.userType?.trim().toLowerCase();
  if (!type) return "parent";
  if (type === "parent" || type === "relative") return "parent";
  if (type === "student") return FeatureFlags.studentApp ? "student" : null;
  return null;
}
