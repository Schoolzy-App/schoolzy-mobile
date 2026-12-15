/**
 * People of Determination — behaviour support plan (Schoolzy-LMS #350).
 *
 * The parent sees the plain plan the school shared: what we work on, what
 * upsets the child, what helps, rewards and help at home, plus this week's
 * merit / demerit points. Never the crisis steps or the team's notes.
 * Dates are ISO strings ("2027-02-09T00:00:00").
 */
export interface ParentBehaviourPlanDto {
  /** A plan was shared with the parent: show the tile. */
  enabled: boolean;
  version: number;
  updatedAtUtc?: string | null;
  /** This version has not been marked read: red dot + "I've read it". */
  needsRead: boolean;
  readAtUtc?: string | null;
  workingOn: string[];
  triggers: string[];
  strategies: string[];
  rewards?: string | null;
  homeSupport?: string | null;
  nextReviewDate?: string | null;
  weekMerits: number;
  weekDemerits: number;
}
