import { checkBusTrackingEnabled } from "@/hooks/useBusTrackingFeature";
import { checkHomeLocationEnabled } from "@/hooks/useHomeLocationFeature";
import { FeatureFlags } from "@/constants/featureFlags";
import { ensureFeatures, getKnownFeatures } from "@/hooks/queries/useFeatures";
import { newslettersApi, studentsApi } from "@/services/api";
import { selectStudentReports } from "@/services/mappers";
import { NotificationType } from "@/types/api";
import { createLogger } from "@/utils/logger";

const log = createLogger("notification:route");

/** A screen to open, with its params. */
export interface NotificationDestination {
  screen: string;
  params?: object;
}

/**
 * Report notifications → the report category their report lives under, so
 * the lookup only pages through that category.
 */
const REPORT_CATEGORY: Partial<Record<number, number>> = {
  [NotificationType.ClinicReport]: 3, // Medical
  [NotificationType.AdminForm]: 6,
  [NotificationType.MonthlyExamReport]: 7,
  [NotificationType.StudentDynamicReport]: 8,
};

/** The parent's Home tab: where a notification of a switched-off module lands. */
const PARENT_HOME: NotificationDestination = { screen: "Main", params: { screen: "Home" } };
/**
 * Parents' Evening is on in this build and the school has it switched on.
 * Non-hook twin of the screens' check. A cold-start tap can arrive before
 * the switches are read, so they're fetched then; unknown counts as off.
 */
async function isParentsEveningEnabled(): Promise<boolean> {
  if (!FeatureFlags.parentsEvening) return false;
  const features = getKnownFeatures() ?? (await ensureFeatures());
  return features?.parentsEvening === true;
}

const BY_NAME = NotificationType as Record<string, number>;

/** The inbox sends the type as a number; a push sends its name. */
export function toNotificationType(type: number | string | null | undefined): number | null {
  if (typeof type === "number") return type;
  const text = type?.trim() ?? "";
  if (!text) return null;
  if (/^\d+$/.test(text)) return Number(text);
  return BY_NAME[text] ?? null;
}

/**
 * A report notification carries the report's id but not the student. Each
 * child's reports in that category are searched for it — the same list the
 * Reports screen shows — so the report opens with its full details.
 */
async function findReport(reportId: number, category: number) {
  const students = await studentsApi.list();
  for (const student of students) {
    const page = await studentsApi.reports(student.studentSeasonId, {
      category,
      page: 1,
      pageSize: 100,
    });
    const report = selectStudentReports({ pages: [page] }).reports.find(
      (r) => r.reportId === reportId,
    );
    if (report) return { studentSeasonId: student.studentSeasonId, report };
  }
  return null;
}

/**
 * Where tapping a notification should go — the specific record when the
 * notification names one, its list otherwise, or nowhere (null).
 */
export async function resolveNotification(
  type: number | string | null | undefined,
  referenceId: number | string | null | undefined,
): Promise<NotificationDestination | null> {
  const kind = toNotificationType(type);
  const id = referenceId == null || referenceId === "" ? null : Number(referenceId);
  const hasId = id !== null && !Number.isNaN(id) && id > 0;

  try {
    // ── Reports: clinic, monthly, dynamic, admin forms ────────────────
    const category = kind !== null ? REPORT_CATEGORY[kind] : undefined;
    if (category !== undefined) {
      if (!hasId) return null;
      const found = await findReport(id, category);
      if (found) return { screen: "ReportDetail", params: found };
      // Not in any child's list (a relative's account, or since removed):
      // the file itself opens by report id alone.
      return {
        screen: "Pdf",
        params: {
          title: "Report",
          uri: studentsApi.getReportFileUrlById(id),
          headers: await studentsApi.getReportFileHeaders(),
          kind: "pdf",
        },
      };
    }

    switch (kind) {
      case NotificationType.Complaint:
        return hasId
          ? { screen: "ComplaintDetails", params: { complaintId: id } }
          : { screen: "Complaints" };

      case NotificationType.DocumentRequest:
        return hasId
          ? { screen: "RequestDetails", params: { requestId: id } }
          : { screen: "Request" };

      case NotificationType.Newsletter: {
        if (!hasId) return { screen: "Newsletter" };
        // The id is a newsletter's or a published student report's, and the
        // notification doesn't say which — try announcements, then letters.
        for (const source of [1, 2] as const) {
          try {
            await newslettersApi.detail(source, id);
            return { screen: "NewsletterDetail", params: { source, id } };
          } catch {
            // Not this source; try the next.
          }
        }
        return { screen: "Newsletter" };
      }

      // Confirmed/Cancelled carry the gate request's BusHolding id. Submitted
      // is for school staff, so a parent has nowhere to go.
      case NotificationType.GateRequestConfirmed:
      case NotificationType.GateRequestCancelled:
        return hasId
          ? { screen: "GateRequestDetails", params: { requestId: id } }
          : { screen: "GateRequests" };

      case NotificationType.GateRequestSubmitted:
        return null;

      // Approved / rejected / replaced by the school. referenceId is the
      // studentId. When the build lacks the module or the school switched
      // it off, the parent lands on Home instead of a dead screen.
      case NotificationType.HomeLocation:
        if (!(await checkHomeLocationEnabled())) return PARENT_HOME;
        return hasId
          ? { screen: "HomeLocationDetails", params: { studentId: id } }
          : { screen: "HomeLocation" };

      // "Bus is near" (pickup or drop-off). referenceId is the studentId.
      case NotificationType.BusNear:
      case NotificationType.BusStop:
        if (!(await checkBusTrackingEnabled())) return PARENT_HOME;
        return hasId
          ? { screen: "BusTracking", params: { studentId: id } }
          : { screen: "BusTracking" };
      // The reference is a booking id, or an evening id for "booking open",
      // and nothing says which: the list covers both.
      case NotificationType.ParentEvening:
        // Switched off (build or school): open Home rather than a screen
        // that answers "turned off".
        return (await isParentsEveningEnabled())
          ? { screen: "ParentsEvenings" }
          : { screen: "Main", params: { screen: "Home" } };

      // Exams, homework, timetable, meetings and general notices name no
      // student, so there's no screen they can open on their own.
      default:
        return null;
    }
  } catch (error) {
    log.warn("couldn't resolve notification", { type, referenceId, error });
    return null;
  }
}
