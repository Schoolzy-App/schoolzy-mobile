/**
 * The web timetable's subject colour keys (`tt-color-*` in
 * timetable-setup.css), as sent in `colorKey` by student/dashboard and
 * student/timetable/week. Unknown keys are grey.
 */
const PERIOD_COLORS: Record<string, string> = {
  blue: "#4E7FD0",
  burgundy: "#800E37",
  green: "#2E8B3A",
  amber: "#C07A12",
  purple: "#9437F0",
  grey: "#8A8A8E",
};

export const periodColor = (key: string | null | undefined): string =>
  PERIOD_COLORS[key?.toLowerCase() ?? ""] ?? PERIOD_COLORS.grey;
