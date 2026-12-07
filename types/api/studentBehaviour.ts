/**
 * GET /api/mobile/student/behaviour?from=&to=&page=&pageSize=
 * Schoolzy-LMS PR 275, doc `docs/mobile-api/student-portal-endpoints.md` §7.
 *
 * The same `data` as the parent app's `students/{id}/behaviour`. The parent
 * types live on branch `feature/behaviour-points`, which isn't in the student
 * app yet, so these are the student copies under their own names; merge the
 * two once both branches are in.
 *
 * Totals, house and certificates cover the year; `from`/`to` filter `items`.
 * 403 FeatureDisabled when the school turned Behaviour off.
 */

export interface StudentSelfBehaviourHouseDto {
  id: number;
  name: string | null;
  colour: string | null;
  rank: number | null;
  houseCount: number | null;
  points?: number | null;
}

export interface StudentSelfBehaviourItemDto {
  id: number;
  /** 1 merit, 2 demerit. */
  kind: number;
  /** Always positive. */
  points: number;
  /** Already ± by kind. */
  signed: number;
  reason: string | null;
  category: string | null;
  icon: string | null;
  note: string | null;
  date: string | null;
  awardedBy: string | null;
  houseName: string | null;
  houseColour: string | null;
  source: number | null;
}

export interface StudentSelfBehaviourCertificateDto {
  id: number;
  name: string | null;
  threshold: number;
  awardedAt: string | null;
  colour: string | null;
}

export interface StudentSelfBehaviourMilestoneDto {
  name: string | null;
  threshold: number;
  remaining: number;
}

export interface StudentSelfBehaviourDto {
  studentName: string | null;
  className: string | null;
  meritPoints: number;
  demeritPoints: number;
  net: number;
  meritCount: number;
  demeritCount: number;
  house: StudentSelfBehaviourHouseDto | null;
  items: StudentSelfBehaviourItemDto[] | null;
  totalItems: number;
  page: number;
  pageSize: number;
  certificates: StudentSelfBehaviourCertificateDto[] | null;
  /** Null when every milestone is reached. */
  nextMilestone: StudentSelfBehaviourMilestoneDto | null;
}
