import {
  CheckCircleIcon,
  ClockIcon,
  WarningCircleIcon,
} from "phosphor-react-native";
import React from "react";

import StudentPlaceholder from "./StudentPlaceholder";

/** Homework and exams across subjects, like the web To-do. Phase 1 of the plan. */
export default function StudentTodoScreen() {
  return (
    <StudentPlaceholder
      title="To-do"
      sections={[
        {
          title: "Assigned",
          description: "Homework and exams still open, nearest due date first.",
          Icon: ClockIcon,
        },
        {
          title: "Missing",
          description: "Work past its due date that you haven't submitted.",
          Icon: WarningCircleIcon,
        },
        {
          title: "Done",
          description: "Everything you've submitted, with grades once marked.",
          Icon: CheckCircleIcon,
        },
      ]}
    />
  );
}
