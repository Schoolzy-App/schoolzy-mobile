import {
  CalendarDotsIcon,
  ClipboardTextIcon,
  TableIcon,
  VideoCameraIcon,
} from "phosphor-react-native";
import React from "react";

import StudentPlaceholder from "./StudentPlaceholder";

/**
 * The Timetable tab (was Calendar; renamed with the 2026-11-29 Home design):
 * the week's lessons, attendance history, due dates and class meetings.
 * Phase 5 of the plan; each section lands with its API.
 */
export default function StudentTimetableScreen() {
  return (
    <StudentPlaceholder
      title="Timetable"
      sections={[
        {
          title: "This week",
          description: "Your lessons for the week, including substitute teachers.",
          Icon: TableIcon,
        },
        {
          title: "Attendance",
          description: "Your own attendance record by date and status.",
          Icon: ClipboardTextIcon,
        },
        {
          title: "Due dates",
          description: "Homework and exam dates on one calendar.",
          Icon: CalendarDotsIcon,
        },
        {
          title: "Class meetings",
          description: "In-person or online meetings with their link and agenda.",
          Icon: VideoCameraIcon,
        },
      ]}
    />
  );
}
