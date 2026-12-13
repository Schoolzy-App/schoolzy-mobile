/**
 * People of Determination — a child's learning plan (IEP, or ALP for gifted
 * students). `/api/mobile/students/{studentSeasonId}/learning-plan`.
 *
 * Server: Schoolzy-LMS PR 316 (`StudentLearningPlanController`), documented in
 * `MobileApp/MOBILE-API-CHANGES.md`. camelCase, enums as numbers, dates as ISO
 * strings. Only plans the school sent to the parent; the diagnosis and the
 * school's confidential notes are never in the response. Switched off with
 * the school's `inclusion` switch (403 FeatureDisabled).
 */

/** IepPlanType */
export const LearningPlanType = {
  Iep: 1,
  /** Advanced learning plan, for gifted students. Same shape. */
  Alp: 2,
} as const;

/** IepStatus — the values a parent can see. */
export const LearningPlanStatus = {
  AwaitingParent: 2,
  Active: 3,
  UnderReview: 4,
  Closed: 5,
  ChangesRequested: 6,
} as const;

/** IepGoalArea */
export const GoalArea = {
  Academic: 1,
  Communication: 2,
  SocialEmotional: 3,
  Behaviour: 4,
  Motor: 5,
  LifeSkills: 6,
  Other: 7,
} as const;

/** IepGoalStatus */
export const GoalStatus = {
  NotStarted: 1,
  InProgress: 2,
  Achieved: 3,
  PartiallyAchieved: 4,
  NotAchieved: 5,
  Discontinued: 6,
} as const;

/** IepProgressRating — a teacher's latest rating of a goal, 1 to 4. */
export const ProgressRating = {
  NoProgress: 1,
  Emerging: 2,
  Developing: 3,
  Secure: 4,
} as const;

/** AccommodationScope */
export const AccommodationScope = {
  Classroom: 1,
  Exam: 2,
  Both: 3,
} as const;

/** IepParentDecisionType (response). The request sends the name. */
export const LearningPlanDecisionCode = {
  Approved: 1,
  ChangesRequested: 2,
} as const;

/** `errors[0]` codes of POST decision. */
export const LearningPlanErrorCode = {
  /** 409: the school changed the plan since it was loaded. */
  PlanChanged: "InclusionPlanChanged",
  SignerRequired: "InclusionSignerRequired",
  AgreeRequired: "InclusionAgreeRequired",
  CommentRequired: "InclusionCommentRequired",
  NotFound: "InclusionNotFound",
} as const;

export interface LearningPlanGoalDto {
  id: number;
  /** `GoalArea` */
  area: number;
  description: string;
  baseline: string | null;
  target: string | null;
  targetDate: string | null;
  /** `GoalStatus` */
  status: number;
  /** `ProgressRating`, null when no progress is recorded yet. */
  lastRating: number | null;
  lastDate: string | null;
  lastNote: string | null;
}

export interface LearningPlanAccommodationDto {
  /** In the language asked for with `Accept-Language`. */
  name: string;
  details: string | null;
  /** Extra time, for example 25. */
  percent: number | null;
  icon: string | null;
  /** `AccommodationScope` */
  scope: number;
  isNew: boolean;
}

export interface LearningPlanDecisionDto {
  id: number;
  iepVersion: number;
  /** `LearningPlanDecisionCode` */
  decision: number;
  comment: string | null;
  signerName: string;
  createdAtUtc: string;
}

/** GET learning-plan → `data`, or null when no plan was sent yet. */
export interface LearningPlanDto {
  iepId: number;
  studentSeasonId: number;
  studentName: string;
  grade: string | null;
  className: string | null;
  yearName: string | null;
  /** `LearningPlanType` */
  planType: number;
  /** `LearningPlanStatus` */
  status: number;
  version: number;
  /** The school is waiting for this parent's decision on `version`. */
  awaitingDecision: boolean;
  strengths: string | null;
  parentInput: string | null;
  studentVoice: string | null;
  nextReviewDate: string | null;
  goals: LearningPlanGoalDto[] | null;
  accommodations: LearningPlanAccommodationDto[] | null;
  lastDecision: LearningPlanDecisionDto | null;
}

/** POST learning-plan/{iepId}/decision */
export interface LearningPlanDecisionInput {
  decision: "Approved" | "ChangesRequested";
  /** The version the parent read; a newer one answers 409 `InclusionPlanChanged`. */
  version: number;
  signerName: string;
  /** Must be true to approve. */
  agreed: boolean;
  /** Required when asking for changes. */
  comment?: string;
  deviceInfo?: string;
}
