import { isArabic } from "@/components/homeLocation/strings";

/**
 * Bus tracking copy, English and Arabic — same language rule as Home location
 * (device language or RTL). Move into the shared i18n setup once one exists.
 */

const en = {
  // ── Bus phone ──
  busModeTitle: "Bus tracking",
  plate: "Plate",
  riders: (n: number) => `${n} students`,
  ridersWithHome: (n: number, total: number) => `${n} of ${total} have a home pin`,
  chooseTrip: "Start a trip",
  chooseTripHint: "Parents see the bus live while a trip is running.",
  morningTrip: "Morning trip",
  morningTripHint: "Pickup — to school",
  afternoonTrip: "Afternoon trip",
  afternoonTripHint: "Drop-off — to home",
  starting: "Starting…",
  tripRunning: "Trip running",
  morningRunning: "Morning trip — pickup",
  afternoonRunning: "Afternoon trip — drop-off",
  elapsed: "Elapsed",
  lastSent: "Last sent",
  never: "Not yet",
  secondsAgo: (s: number) => `${s} s ago`,
  minutesAgo: (m: number) => `${m} min ago`,
  gps: "GPS",
  gpsOk: (m: number | null) => (m != null ? `Good (±${Math.round(m)} m)` : "Good"),
  gpsWaiting: "Waiting for GPS…",
  gpsOff: "Location is turned off",
  queued: (n: number) => (n === 1 ? "1 point waiting to send" : `${n} points waiting to send`),
  offline: "No internet. Points are saved and will be sent when the connection is back.",
  foregroundOnly:
    "Background location is off. Keep this screen open during the trip, or allow \"Always\" in the phone settings.",
  openSettings: "Open settings",
  endTrip: "End trip",
  endTripTitle: "End this trip?",
  endTripBody: "Parents will stop seeing the bus.",
  keepGoing: "Keep going",
  ending: "Ending…",
  tripEnded: "The trip has ended.",
  tripEndedElsewhere: "This trip was ended. Start a new one when you're ready.",
  locationDenied:
    "Location permission is needed to share the bus position. Allow it in the phone settings.",
  otherTripActive: "Another trip is running for this bus. End it first.",
  loadError: "Couldn't load the bus.",
  changePassword: "Change password",
  logout: "Log out",
  logoutTitle: "Log out?",
  logoutBlocked: "End the trip before logging out.",
  cancel: "Cancel",
  notificationTitle: "Trip running",
  notificationBody: "Sharing the bus location with parents.",

  // ── Stops ──
  stopsTitle: "Students",
  stopsProgress: (done: number, total: number) => `${done} of ${total} done`,
  supportCount: (n: number) => `${n} need attention`,
  supportNote: "Note for the bus",
  nextStop: "Next",
  pickedUp: "Picked up",
  droppedOff: "Dropped off",
  absent: "Absent",
  undo: "Undo",
  changeOrder: "Change order",
  saveOrder: "Save order",
  orderHint: "Today only. The school's order stays the same for the next trips.",
  changedToday: "Moved today",
  noHomePin: "No home pin",
  call: "Call",
  stopsError: "Couldn't load the students.",
  noStops: "No students on this bus.",
  pickedUpAt: (time: string) => `Picked up at ${time}`,
  droppedOffAt: (time: string) => `Dropped off at ${time}`,
  markedAbsent: "Marked absent today",
  stopsBefore: (n: number) => (n === 1 ? "1 stop before yours" : `${n} stops before yours`),
  yourStopNext: "Your stop is next",

  // ── Parent ──
  title: "Bus",
  accountRowTitle: "Bus tracking",
  accountRowSubtitle: "See your child's bus live",
  empty: "No children to show.",
  noBus: "Not on a school bus",
  noBusBody: "This child isn't assigned to a bus. Contact the school if that's wrong.",
  noHome: "Set your home on the map to see how far the bus is.",
  setHome: "Set home location",
  live: "Live",
  noSignal: "No signal",
  notOnTrip: "Bus not on a trip",
  notOnTripBody: "You'll see the bus here as soon as a trip starts.",
  near: "Bus is near",
  morning: "Morning pickup",
  afternoon: "Afternoon drop-off",
  distance: "Distance",
  eta: "Arrives in about",
  minutes: (n: number) => (n <= 1 ? "1 min" : `${n} min`),
  meters: (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`),
  updated: "Updated",
  justNow: "just now",
  home: "Home",
  bus: "Bus",
  recenter: "Show bus and home",
  reconnecting: "Reconnecting… showing the last known position.",
  refreshError: "Couldn't refresh. Showing the last loaded data.",
};

type Strings = typeof en;

const ar: Strings = {
  busModeTitle: "تتبع الحافلة",
  plate: "اللوحة",
  riders: (n: number) => `${n} طالب`,
  ridersWithHome: (n: number, total: number) => `${n} من ${total} لديهم موقع منزل`,
  chooseTrip: "ابدأ رحلة",
  chooseTripHint: "يرى أولياء الأمور الحافلة مباشرة أثناء الرحلة.",
  morningTrip: "رحلة الصباح",
  morningTripHint: "التوصيل إلى المدرسة",
  afternoonTrip: "رحلة الظهيرة",
  afternoonTripHint: "التوصيل إلى المنزل",
  starting: "جارٍ البدء…",
  tripRunning: "الرحلة جارية",
  morningRunning: "رحلة الصباح — إلى المدرسة",
  afternoonRunning: "رحلة الظهيرة — إلى المنزل",
  elapsed: "المدة",
  lastSent: "آخر إرسال",
  never: "لم يتم بعد",
  secondsAgo: (s: number) => `منذ ${s} ث`,
  minutesAgo: (m: number) => `منذ ${m} د`,
  gps: "GPS",
  gpsOk: (m: number | null) => (m != null ? `جيد (±${Math.round(m)} م)` : "جيد"),
  gpsWaiting: "في انتظار GPS…",
  gpsOff: "خدمة الموقع مغلقة",
  queued: (n: number) => `${n} نقطة في انتظار الإرسال`,
  offline: "لا يوجد إنترنت. يتم حفظ النقاط وإرسالها عند عودة الاتصال.",
  foregroundOnly:
    "الموقع في الخلفية غير مفعّل. أبقِ هذه الشاشة مفتوحة أثناء الرحلة، أو اختر \"دائمًا\" من إعدادات الهاتف.",
  openSettings: "فتح الإعدادات",
  endTrip: "إنهاء الرحلة",
  endTripTitle: "إنهاء هذه الرحلة؟",
  endTripBody: "سيتوقف أولياء الأمور عن رؤية الحافلة.",
  keepGoing: "متابعة",
  ending: "جارٍ الإنهاء…",
  tripEnded: "انتهت الرحلة.",
  tripEndedElsewhere: "تم إنهاء هذه الرحلة. ابدأ رحلة جديدة عندما تكون جاهزًا.",
  locationDenied: "يلزم إذن الموقع لمشاركة مكان الحافلة. فعّله من إعدادات الهاتف.",
  otherTripActive: "توجد رحلة أخرى جارية لهذه الحافلة. أنهِها أولًا.",
  loadError: "تعذّر تحميل بيانات الحافلة.",
  changePassword: "تغيير كلمة المرور",
  logout: "تسجيل الخروج",
  logoutTitle: "تسجيل الخروج؟",
  logoutBlocked: "أنهِ الرحلة قبل تسجيل الخروج.",
  cancel: "إلغاء",
  notificationTitle: "الرحلة جارية",
  notificationBody: "تتم مشاركة موقع الحافلة مع أولياء الأمور.",

  stopsTitle: "الطلاب",
  stopsProgress: (done: number, total: number) => `تم ${done} من ${total}`,
  supportCount: (n: number) => (n === 1 ? "طالب يحتاج اهتمامًا" : `${n} يحتاجون اهتمامًا`),
  supportNote: "ملاحظة للحافلة",
  nextStop: "التالي",
  pickedUp: "تم الركوب",
  droppedOff: "تم التنزيل",
  absent: "غائب",
  undo: "تراجع",
  changeOrder: "تغيير الترتيب",
  saveOrder: "حفظ الترتيب",
  orderHint: "لهذه الرحلة فقط. يظل ترتيب المدرسة كما هو في الرحلات القادمة.",
  changedToday: "تغيّر اليوم",
  noHomePin: "لا يوجد موقع منزل",
  call: "اتصال",
  stopsError: "تعذّر تحميل الطلاب.",
  noStops: "لا يوجد طلاب في هذه الحافلة.",
  pickedUpAt: (time: string) => `ركب الحافلة الساعة ${time}`,
  droppedOffAt: (time: string) => `نزل من الحافلة الساعة ${time}`,
  markedAbsent: "تم تسجيله غائبًا اليوم",
  stopsBefore: (n: number) => (n === 1 ? "محطة واحدة قبلك" : `${n} محطات قبلك`),
  yourStopNext: "محطتك هي التالية",

  title: "الحافلة",
  accountRowTitle: "تتبع الحافلة",
  accountRowSubtitle: "تابع حافلة ابنك مباشرة",
  empty: "لا يوجد أبناء لعرضهم.",
  noBus: "غير مسجّل في حافلة",
  noBusBody: "هذا الطالب غير مسجّل في أي حافلة. تواصل مع المدرسة إذا كان هذا خطأ.",
  noHome: "حدّد منزلك على الخريطة لمعرفة بُعد الحافلة.",
  setHome: "تحديد موقع المنزل",
  live: "مباشر",
  noSignal: "لا توجد إشارة",
  notOnTrip: "الحافلة ليست في رحلة",
  notOnTripBody: "ستظهر الحافلة هنا بمجرد بدء الرحلة.",
  near: "الحافلة قريبة",
  morning: "توصيل الصباح",
  afternoon: "توصيل الظهيرة",
  distance: "المسافة",
  eta: "تصل خلال حوالي",
  minutes: (n: number) => (n <= 1 ? "دقيقة" : `${n} دقيقة`),
  meters: (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10} م` : `${(m / 1000).toFixed(1)} كم`),
  updated: "آخر تحديث",
  justNow: "الآن",
  home: "المنزل",
  bus: "الحافلة",
  recenter: "عرض الحافلة والمنزل",
  reconnecting: "جارٍ إعادة الاتصال… يتم عرض آخر موقع معروف.",
  refreshError: "تعذّر التحديث. يتم عرض آخر بيانات محمّلة.",
};

export const B: Strings = isArabic ? ar : en;

export { isArabic, writingDirection } from "@/components/homeLocation/strings";

/** "12 s ago" / "3 min ago" from an epoch-ms time. */
export function ago(at: number | null, now: number): string {
  if (at == null) return B.never;
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 5) return B.justNow;
  if (s < 90) return B.secondsAgo(s);
  return B.minutesAgo(Math.round(s / 60));
}

/** A bus name that already starts with the word "bus" (whole word). */
const BUS_WORD = /^(bus|باص|الباص|أتوبيس|اتوبيس|الأتوبيس|الاتوبيس|حافلة|الحافلة)(\s|$)/i;

/** Arabic labels say "حافلة"; an older server label may still say "باص"/"أتوبيس". */
const AR_BUS_WORD = /^(باص|الباص|أتوبيس|اتوبيس|الأتوبيس|الاتوبيس|الحافلة)(?=\s)/;

/**
 * "Bus 1" / "حافلة 1" — never a bare number or area name. Uses the server's
 * ready label; builds the same label from the raw name only as a fallback
 * (older server): prefix "Bus " / "حافلة " unless the name already starts
 * with that word ("Busra" still becomes "Bus Busra").
 */
export function busLabel(bus: {
  busName?: string | null;
  busLabel?: string | null;
  busLabelAr?: string | null;
}): string {
  const ready = isArabic ? bus.busLabelAr : bus.busLabel;
  if (ready?.trim()) {
    const label = ready.trim();
    return isArabic ? label.replace(AR_BUS_WORD, "حافلة") : label;
  }
  const raw = bus.busName?.trim();
  if (!raw) return "";
  if (BUS_WORD.test(raw)) return isArabic ? raw.replace(AR_BUS_WORD, "حافلة") : raw;
  return `${isArabic ? "حافلة" : "Bus"} ${raw}`;
}

/** "7:12" / "15:40" in the copy's language. */
export function formatClock(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  try {
    return d.toLocaleTimeString(isArabic ? "ar-EG" : "en-GB", { hour: "numeric", minute: "2-digit" });
  } catch {
    return d.toISOString().slice(11, 16);
  }
}

/** "1:05:09" / "12:04" */
export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
