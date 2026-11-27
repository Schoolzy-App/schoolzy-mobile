import {
  CalendarDotsIcon,
  ClipboardTextIcon,
  TableIcon,
  VideoCameraIcon,
} from "phosphor-react-native";
import React from "react";

import StudentPlaceholder from "./StudentPlaceholder";

/** Calendar, timetable, meetings and attendance. Phase 5 of the plan. */
export default function StudentCalendarScreen() {
  return (
    <StudentPlaceholder
      title="Calendar"
      sections={[
        {
          title: "Due dates",
          description: "Homework and exam dates on one calendar.",
          Icon: CalendarDotsIcon,
        },
        {
          title: "Timetable",
          description: "Your class periods, including substitute teachers.",
          Icon: TableIcon,
        },
        {
          title: "Class meetings",
          description: "In-person or online meetings with their link and agenda.",
          Icon: VideoCameraIcon,
        },
        {
          title: "Attendance",
          description: "Your own attendance record by date and status.",
          Icon: ClipboardTextIcon,
        },
      ]}
    />
  );
}
