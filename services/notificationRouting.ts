import { checkBusTrackingEnabled } from "@/hooks/useBusTrackingFeature";
import { checkHomeLocationEnabled } from "@/hooks/useHomeLocationFeature";
import { FeatureFlags } from "@/constants/featureFlags";
import { ensureFeatures, getKnownFeatures } from "@/hooks/queries/useFeatures";
import { isSafeSpaceEnabled } from "@/hooks/useStudentFeatures";
import { isCounsellorAppointmentsEnabled } from "@/hooks/queries/useCounsellorAppointments";
import { isBehaviourEnabled } from "@/hooks/useBehaviourFeature";
import { behaviourApi, newslettersApi, studentsApi } from "@/services/api";
import { isConsentFormsEnabled } from "@/hooks/useConsentFormsEnabled";
import { checkLearningPlanEnabled } from "@/hooks/useLearningPlanFeature";
import { selectStudentReports } from "@/services/mappers";
import { NotificationType, type AppRole } from "@/types/api";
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

const studentTab = (screen: "StudentTodo" | "StudentTimetable") => ({
  screen: "StudentMain",
  params: { screen },
});

/**
 * The student app's destinations. Only screens in `StudentNavigator` — the
 * parent screens aren't mounted for a student, and the parent API refuses a
 * student token, so nothing here calls it. The types a student receives are
 * listed in Schoolzy-LMS `docs/mobile-api/student-portal-endpoints.md`.
 *
 * Homework and exams open the To-do tab until phases 2 and 3 add their own
 * screens; then they open the record by `referenceId`.
 */
function resolveStudentNotification(
  kind: number | null,
  id: number | null,
): NotificationDestination | null {
  switch (kind) {
    case NotificationType.Homework:
      return id !== null ? { screen: "StudentHomework", params: { id } } : { screen: "StudentHomeworks" };
    case NotificationType.Exam:
      return id !== null ? { screen: "StudentExam", params: { id } } : { screen: "StudentExams" };

    // A class meeting published or updated; it may since have been cancelled,
    // which its page shows.
    case NotificationType.Meeting:
      return id !== null
        ? { screen: "StudentClassMeeting", params: { id } }
        : { screen: "StudentClassMeetings" };

    // The class timetable was (re)published: the week view.
    case NotificationType.Timetable:
      return studentTab("StudentTimetable");

    case NotificationType.SafeSpaceReply:
      // Switched off by the school: open Home rather than a screen that's gone.
      if (!isSafeSpaceEnabled()) return { screen: "StudentMain", params: { screen: "StudentHome" } };
      return id !== null
        ? { screen: "SafeSpaceCase", params: { caseId: id } }
        : { screen: "SafeSpace" };

    // A counsellor appointment booked or answered. The student app has no
    // booking screen yet, so it opens Safe Space, where they talk to the school.
    case NotificationType.Wellbeing:
      return isSafeSpaceEnabled() ? { screen: "SafeSpace" } : null;

    // General notices have nowhere to go; the inbox row is the message.
    default:
      return null;
  }
}

/** "/Parent/Behaviour?studentSeasonId=4521" → 4521. */
function seasonFromUrl(actionUrl?: string | null): number | null {
  const match = actionUrl?.match(/[?&]studentSeasonId=(\d+)/i);
  return match ? Number(match[1]) : null;
}

/** "/Parent/NewsletterReport/ShowReport/3301" → 3301. */
function reportFromUrl(actionUrl?: string | null): number | null {
  const match = actionUrl?.match(/\/NewsletterReport\/ShowReport\/(\d+)/i);
  return match ? Number(match[1]) : null;
}

async function reportPdf(reportId: number, studentSeasonId?: number) {
  return {
    screen: "Pdf",
    params: {
      title: "Report",
      uri:
        studentSeasonId != null
          ? studentsApi.getReportFileUrl(studentSeasonId, reportId)
          : studentsApi.getReportFileUrlById(reportId),
      headers: await studentsApi.getReportFileHeaders(),
      kind: "pdf",
    },
  } satisfies NotificationDestination;
}

/**
 * A Behaviour notification (25) is about points or an escalation
 * (referenceId = the child's studentSeasonId) or a certificate (the
 * StudentReport id).
 *
 * The URL names the child or the report when the server sends it. Without
 * it, an id that is one of the children's seasons opens that child; otherwise
 * each child's summary is checked: a certificate with that report id opens the
 * PDF, a recent entry with that id opens that child. A parent with one child
 * lands on that child's screen whatever the id was.
 */
async function resolveBehaviour(
  id: number | null,
  actionUrl?: string | null,
): Promise<NotificationDestination | null> {
  const reportId = reportFromUrl(actionUrl);
  if (reportId) return reportPdf(reportId);

  const fromUrl = seasonFromUrl(actionUrl);
  if (fromUrl) return { screen: "Behaviour", params: { studentSeasonId: fromUrl } };

  const students = await studentsApi.list();
  if (id !== null) {
    const child = students.find((s) => s.studentSeasonId === id);
    if (child) {
      return {
        screen: "Behaviour",
        params: { studentSeasonId: child.studentSeasonId, studentName: child.name ?? undefined },
      };
    }
    for (const student of students) {
      try {
        const summary = await behaviourApi.student(student.studentSeasonId);
        const certificate = summary.certificates?.find((c) => c.studentReportId === id);
        if (certificate) return reportPdf(id, student.studentSeasonId);
        if (summary.items?.some((item) => item.id === id)) {
          return {
            screen: "Behaviour",
            params: {
              studentSeasonId: student.studentSeasonId,
              studentName: student.name ?? undefined,
            },
          };
        }
      } catch {
        // Not readable for this child; try the next.
      }
    }
  }

  if (students.length === 1) {
    return {
      screen: "Behaviour",
      params: {
        studentSeasonId: students[0].studentSeasonId,
        studentName: students[0].name ?? undefined,
      },
    };
  }
  return null;
}

/**
 * Where tapping a notification should go — the specific record when the
 * notification names one, its list otherwise, or nowhere (null). `role` is
 * the app the user is in: each has its own screens and API.
 */
export async function resolveNotification(
  type: number | string | null | undefined,
  referenceId: number | string | null | undefined,
  role: AppRole | null = "parent",
  /** Optional web route; only Behaviour reads it today. */
  actionUrl?: string | null,
): Promise<NotificationDestination | null> {
  const kind = toNotificationType(type);
  const id = referenceId == null || referenceId === "" ? null : Number(referenceId);
  const hasId = id !== null && !Number.isNaN(id) && id > 0;

  if (role === "student") return resolveStudentNotification(kind, hasId ? id : null);
  if (role !== "parent") return null;

  try {
    // ── Reports: clinic, monthly, dynamic, admin forms ────────────────
    const category = kind !== null ? REPORT_CATEGORY[kind] : undefined;
    if (category !== undefined) {
      if (!hasId) return null;
      const found = await findReport(id, category);
      if (found) return { screen: "ReportDetail", params: found };
      // Not in any child's list (a relative's account, or since removed):
      // the file itself opens by report id alone.
      return reportPdf(id);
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

      // A parent's counsellor appointment (booked or answered). The
      // reference is the appointment id but the route also needs the child,
      // which the notification doesn't carry: the list covers it.
      case NotificationType.Wellbeing:
        // Switched off (build or school): open Home rather than a screen
        // that answers "turned off".
        return (await isCounsellorAppointmentsEnabled())
          ? { screen: "CounsellorAppointments" }
          : { screen: "Main", params: { screen: "Home" } };
      case NotificationType.Behaviour:
        // Switched off (by the app or the school): open Home rather than a
        // screen that's gone. A cold-start tap may arrive before the switches
        // are known, so make sure they are first.
        await ensureFeatures();
        if (!isBehaviourEnabled()) return { screen: "Main", params: { screen: "Home" } };
        return resolveBehaviour(hasId ? id : null, actionUrl);

      // Staff-only; a parent has nowhere to go.
      case NotificationType.BehaviourAlert:
        return null;
      // referenceId is the consent form recipient id (one per child).
      case NotificationType.ConsentForm:
        // Switched off (school or build): open Home rather than a dead screen.
        if (!isConsentFormsEnabled()) return { screen: "Main", params: { screen: "Home" } };
        return hasId
          ? { screen: "ConsentFormDetails", params: { recipientId: id } }
          : { screen: "ConsentForms" };

      // A learning plan sent or reviewed; referenceId is the child's
      // studentSeasonId. Without it, a parent with one child still lands on
      // that child's plan.
      case NotificationType.Iep: {
        if (!(await checkLearningPlanEnabled())) return PARENT_HOME;
        if (hasId) return { screen: "LearningPlan", params: { studentSeasonId: id } };
        const students = await studentsApi.list();
        return students.length === 1
          ? {
              screen: "LearningPlan",
              params: {
                studentSeasonId: students[0].studentSeasonId,
                studentName: students[0].name ?? undefined,
              },
            }
          : PARENT_HOME;
      }

      // A daily book note sent, or a school reply; referenceId is the child's
      // studentSeasonId. The days list shows the new one on top with a dot.
      case NotificationType.InclusionDailyBook: {
        if (!(await checkLearningPlanEnabled())) return PARENT_HOME;
        if (hasId) return { screen: "DailyBook", params: { studentSeasonId: id } };
        const students = await studentsApi.list();
        return students.length === 1
          ? {
              screen: "DailyBook",
              params: {
                studentSeasonId: students[0].studentSeasonId,
                studentName: students[0].name ?? undefined,
              },
            }
          : PARENT_HOME;
      }

      // A therapy session summary sent to the parent; referenceId is the
      // child's studentSeasonId. The list shows the session with a dot.
      case NotificationType.InclusionTherapy: {
        if (!(await checkLearningPlanEnabled())) return PARENT_HOME;
        if (hasId) return { screen: "Therapy", params: { studentSeasonId: id } };
        const students = await studentsApi.list();
        return students.length === 1
          ? {
              screen: "Therapy",
              params: {
                studentSeasonId: students[0].studentSeasonId,
                studentName: students[0].name ?? undefined,
              },
            }
          : PARENT_HOME;
      }

      // A behaviour support plan shared with (or changed for) the parent;
      // referenceId is the child's studentSeasonId.
      case NotificationType.InclusionBehaviourPlan: {
        if (!(await checkLearningPlanEnabled())) return PARENT_HOME;
        if (hasId) return { screen: "BehaviourPlan", params: { studentSeasonId: id } };
        const students = await studentsApi.list();
        return students.length === 1
          ? {
              screen: "BehaviourPlan",
              params: {
                studentSeasonId: students[0].studentSeasonId,
                studentName: students[0].name ?? undefined,
              },
            }
          : PARENT_HOME;
      }

      // Medication given at school: a dose not given (or flagged by the
      // nurse); referenceId is the child's studentSeasonId. Health Center, so
      // not behind the inclusion switch.
      case NotificationType.MedicationDose: {
        const students = await studentsApi.list();
        const child = hasId
          ? students.find((s) => s.studentSeasonId === id)
          : students.length === 1
            ? students[0]
            : undefined;
        if (!child && !hasId) return PARENT_HOME;
        return {
          screen: "Wellness",
          params: {
            studentSeasonId: child?.studentSeasonId ?? (hasId ? id : undefined),
            studentName: child?.name ?? "",
          },
        };
      }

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
