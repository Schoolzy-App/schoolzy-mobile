import { I18nManager } from "react-native";

/**
 * Home location copy, English and Arabic.
 *
 * The app has no i18n framework yet, so this module carries its own two
 * languages. Arabic is used when the device language is Arabic or the app is
 * running right-to-left. Move these into the shared i18n setup once one
 * exists.
 */

const en = {
  title: "Home location",
  accountRowTitle: "Home location",
  accountRowSubtitle: "Your children's home on the map",
  intro:
    "Place a pin on your home once. The school uses it to plan bus routes. After saving, only the school can move it, by approving a change request.",
  empty: "No children to show.",
  loadError: "Couldn't load home locations.",
  refreshError: "Couldn't refresh. Showing the last loaded data.",

  // States
  stateNotSet: "Not set",
  stateSetByParent: "Set by you",
  stateSetBySchool: "Set by the school",
  stateApproved: "Approved change",
  statePending: "Waiting for approval",
  stateRejected: "Change rejected",
  setOn: (date: string) => `Set on ${date}`,
  requestedOn: (date: string) => `Requested on ${date}`,
  decidedOn: (date: string) => `Decided on ${date}`,
  rejectReason: "School's reason",
  addressNote: "Address note",
  reason: "Reason",

  // Actions
  setLocation: "Set home location",
  requestChange: "Request change",
  cancelRequest: "Cancel request",
  cancelRequestTitle: "Cancel this request?",
  cancelRequestBody: "The current home location stays as it is.",
  keepRequest: "Keep",
  open: "Open",

  // Details
  currentPin: "Current location",
  requestedPin: "Requested location",
  pendingNote:
    "The current location stays in use until the school approves your request.",
  lockedNote:
    "This location is locked. To move it, send a change request to the school.",

  // Picker
  pickerSetTitle: "Set home location",
  pickerChangeTitle: "Request a change",
  pickerHint: "Move the map or tap to place the pin on your home.",
  myLocation: "Use my current location",
  locating: "Finding your location…",
  locationDenied:
    "Location permission is off. You can still place the pin by moving the map.",
  locationFailed: "Couldn't get your location. Place the pin by moving the map.",
  outsideArea:
    "This pin is outside the school's service area. Move it inside the area to continue.",
  myLocationOutside:
    "Your current location is outside the school's service area.",
  addressNoteLabel: "Address note",
  addressNotePlaceholder: "Building, floor, landmark…",
  reasonLabel: "Reason for the change",
  reasonPlaceholder: "e.g. We moved to a new home",
  optional: "Optional",
  counter: (n: number, max: number) => `${n}/${max}`,
  applyToSiblings: "Also use this location for",
  save: "Save location",
  sendRequest: "Send request",
  saving: "Saving…",
  retry: "Retry",
  confirmSetTitle: "Save home location?",
  confirmSetBody: (names: string) =>
    `This pin will be saved for ${names}. After saving, only the school can change it.`,
  confirmSave: "Save",
  cancel: "Cancel",
  savedTitle: "Saved",
  savedBody: "The home location has been saved.",
  requestSentTitle: "Request sent",
  requestSentBody: "The school will review your request.",
  errorTitle: "Couldn't save",
  maybeSent:
    "It may still have gone through. Retrying resends the same request instead of a second one.",
  and: " and ",
};

type Strings = typeof en;

const ar: Strings = {
  title: "موقع المنزل",
  accountRowTitle: "موقع المنزل",
  accountRowSubtitle: "منزل أبنائك على الخريطة",
  intro:
    "ضع علامة على منزلك مرة واحدة. تستخدمها المدرسة لتخطيط مسارات الحافلات. بعد الحفظ لا يمكن تغييرها إلا من خلال المدرسة بالموافقة على طلب تغيير.",
  empty: "لا يوجد أبناء لعرضهم.",
  loadError: "تعذّر تحميل مواقع المنزل.",
  refreshError: "تعذّر التحديث. يتم عرض آخر بيانات محمّلة.",

  stateNotSet: "لم يُحدَّد",
  stateSetByParent: "حدّدته أنت",
  stateSetBySchool: "حدّدته المدرسة",
  stateApproved: "تغيير معتمد",
  statePending: "بانتظار الموافقة",
  stateRejected: "تم رفض التغيير",
  setOn: (date: string) => `حُدِّد في ${date}`,
  requestedOn: (date: string) => `طُلب في ${date}`,
  decidedOn: (date: string) => `تم البت فيه في ${date}`,
  rejectReason: "سبب المدرسة",
  addressNote: "ملاحظة العنوان",
  reason: "السبب",

  setLocation: "تحديد موقع المنزل",
  requestChange: "طلب تغيير",
  cancelRequest: "إلغاء الطلب",
  cancelRequestTitle: "إلغاء هذا الطلب؟",
  cancelRequestBody: "سيبقى موقع المنزل الحالي كما هو.",
  keepRequest: "إبقاء",
  open: "فتح",

  currentPin: "الموقع الحالي",
  requestedPin: "الموقع المطلوب",
  pendingNote: "يظل الموقع الحالي مستخدمًا حتى توافق المدرسة على طلبك.",
  lockedNote: "هذا الموقع مقفل. لتغييره أرسل طلب تغيير إلى المدرسة.",

  pickerSetTitle: "تحديد موقع المنزل",
  pickerChangeTitle: "طلب تغيير",
  pickerHint: "حرّك الخريطة أو اضغط لوضع العلامة على منزلك.",
  myLocation: "استخدام موقعي الحالي",
  locating: "جارٍ تحديد موقعك…",
  locationDenied:
    "إذن الموقع غير مفعّل. لا يزال بإمكانك وضع العلامة بتحريك الخريطة.",
  locationFailed: "تعذّر تحديد موقعك. ضع العلامة بتحريك الخريطة.",
  outsideArea:
    "هذه العلامة خارج نطاق خدمة المدرسة. حرّكها داخل النطاق للمتابعة.",
  myLocationOutside: "موقعك الحالي خارج نطاق خدمة المدرسة.",
  addressNoteLabel: "ملاحظة العنوان",
  addressNotePlaceholder: "العمارة، الدور، علامة مميزة…",
  reasonLabel: "سبب التغيير",
  reasonPlaceholder: "مثال: انتقلنا إلى منزل جديد",
  optional: "اختياري",
  counter: (n: number, max: number) => `${n}/${max}`,
  applyToSiblings: "استخدم هذا الموقع أيضًا لـ",
  save: "حفظ الموقع",
  sendRequest: "إرسال الطلب",
  saving: "جارٍ الحفظ…",
  retry: "إعادة المحاولة",
  confirmSetTitle: "حفظ موقع المنزل؟",
  confirmSetBody: (names: string) =>
    `سيتم حفظ هذه العلامة لـ ${names}. بعد الحفظ لا يمكن تغييرها إلا من خلال المدرسة.`,
  confirmSave: "حفظ",
  cancel: "إلغاء",
  savedTitle: "تم الحفظ",
  savedBody: "تم حفظ موقع المنزل.",
  requestSentTitle: "تم إرسال الطلب",
  requestSentBody: "ستراجع المدرسة طلبك.",
  errorTitle: "تعذّر الحفظ",
  maybeSent:
    "ربما تم الإرسال بالفعل. إعادة المحاولة ترسل نفس الطلب وليس طلبًا ثانيًا.",
  and: " و",
};

function deviceLocale(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale ?? "en";
  } catch {
    return "en";
  }
}

/** Resolved once: the device language doesn't change while the app runs. */
export const homeLocationLang: "ar" | "en" =
  I18nManager.isRTL || deviceLocale().toLowerCase().startsWith("ar")
    ? "ar"
    : "en";

export const isArabic = homeLocationLang === "ar";

export const S: Strings = isArabic ? ar : en;

/** Text direction for the copy above, independent of the layout direction. */
export const writingDirection = isArabic ? "rtl" : "ltr";

/** "12 Oct 2026" in the copy's language. */
export function formatHomeDate(value?: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  try {
    return d.toLocaleDateString(isArabic ? "ar-EG" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

/** "Omar and Laila" / "Omar, Laila and Youssef" */
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(isArabic ? "، " : ", ")}${S.and}${names[names.length - 1]}`;
}
