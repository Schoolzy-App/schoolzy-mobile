import {
  BottomTabBarProps,
  createBottomTabNavigator,
} from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import {
  GearSixIcon,
  HouseIcon,
  ListChecksIcon,
  TableIcon,
} from "phosphor-react-native";
import React from "react";

import { FeatureOffState } from "@/components/FeatureOffState";
import { ScreenTemplate } from "@/components/ui";
import { DEMO_MODE } from "@/services/demo/demoMode";
import { useAuth } from "@/contexts/AuthContext";
import { useFeatures } from "@/hooks/queries/useFeatures";
import { useSafeSpaceEnabled, useStudentBehaviourEnabled } from "@/hooks/useStudentFeatures";
import ChangePasswordScreen from "@/screens/main/ChangePasswordScreen";
import NewsletterDetailScreen from "@/screens/main/NewsletterDetailScreen";
import NewsletterScreen from "@/screens/main/NewsletterScreen";
import NotificationScreen from "@/screens/main/NotificationScreen";
import PdfScreen from "@/screens/main/PdfScreen";
import NewSafeSpaceCaseScreen from "@/screens/student/safeSpace/NewSafeSpaceCaseScreen";
import SafeSpaceCaseScreen from "@/screens/student/safeSpace/SafeSpaceCaseScreen";
import SafeSpaceScreen from "@/screens/student/safeSpace/SafeSpaceScreen";
import QuestionsPreviewScreen from "@/screens/student/QuestionsPreviewScreen";
import StudentAccountScreen from "@/screens/student/StudentAccountScreen";
import StudentAttendanceScreen from "@/screens/student/StudentAttendanceScreen";
import StudentBehaviourScreen from "@/screens/student/StudentBehaviourScreen";
import StudentCalendarScreen from "@/screens/student/StudentCalendarScreen";
import StudentClassMeetingScreen from "@/screens/student/StudentClassMeetingScreen";
import StudentClassMeetingsScreen from "@/screens/student/StudentClassMeetingsScreen";
import StudentMaterialScreen from "@/screens/student/StudentMaterialScreen";
import StudentMaterialsScreen from "@/screens/student/StudentMaterialsScreen";
import StudentExamResultScreen from "@/screens/student/StudentExamResultScreen";
import StudentExamScreen from "@/screens/student/StudentExamScreen";
import StudentExamsScreen from "@/screens/student/StudentExamsScreen";
import StudentExamTakeScreen from "@/screens/student/StudentExamTakeScreen";
import StudentGradesScreen from "@/screens/student/StudentGradesScreen";
import StudentSelfTestNewScreen from "@/screens/student/StudentSelfTestNewScreen";
import StudentSelfTestResultScreen from "@/screens/student/StudentSelfTestResultScreen";
import StudentSelfTestsScreen from "@/screens/student/StudentSelfTestsScreen";
import StudentSelfTestTakeScreen from "@/screens/student/StudentSelfTestTakeScreen";
import StudentHomeworkGradeScreen from "@/screens/student/StudentHomeworkGradeScreen";
import StudentHomeworkScreen from "@/screens/student/StudentHomeworkScreen";
import StudentHomeworksScreen from "@/screens/student/StudentHomeworksScreen";
import StudentHomeScreen from "@/screens/student/StudentHomeScreen";
import StudentSubjectScreen from "@/screens/student/StudentSubjectScreen";
import StudentTimetableScreen from "@/screens/student/StudentTimetableScreen";
import StudentTodoScreen from "@/screens/student/StudentTodoScreen";

import { FloatingTabBar, type TabEntry } from "./FloatingTabBar";
import type { StudentStackParamList, StudentTabParamList } from "./types";

/**
 * The student app: what a `UserType == "Student"` login gets instead of the
 * parent app. It shares the login, theme, tab bar and API client with the
 * parent app, but none of its screens — every parent screen assumes a parent
 * token, and the parent API refuses student tokens.
 *
 * Home, To-do, Subject and Grades are live (phase 1); Timetable is still a
 * placeholder. See docs/student-app-plan.md for the phases.
 */

type StudentTabName = keyof StudentTabParamList;

const STUDENT_TABS: TabEntry[] = [
  { name: "StudentHome", label: "Home", Icon: HouseIcon, weight: "fill" },
  { name: "StudentTodo", label: "To-do", Icon: ListChecksIcon, weight: "regular" },
  {
    name: "StudentTimetable",
    label: "Timetable",
    Icon: TableIcon,
    weight: "regular",
  },
  {
    name: "StudentAccount",
    label: "Account",
    Icon: GearSixIcon,
    weight: "regular",
  },
];

function StudentTabBar({ state, navigation }: BottomTabBarProps) {
  const current = state.routes[state.index];

  return (
    <FloatingTabBar<StudentTabName>
      tabs={STUDENT_TABS}
      active={current.name as StudentTabName}
      onSelect={(name) => {
        const route = state.routes.find((r) => r.name === name);
        if (!route) return;

        const event = navigation.emit({
          type: "tabPress",
          target: route.key,
          canPreventDefault: true,
        });
        if (current.name !== name && !event.defaultPrevented) {
          navigation.navigate(name);
        }
      }}
    />
  );
}

const Tab = createBottomTabNavigator<StudentTabParamList>();

function StudentTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <StudentTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="StudentHome" component={StudentHomeScreen} />
      <Tab.Screen name="StudentTodo" component={StudentTodoScreen} />
      <Tab.Screen name="StudentTimetable" component={StudentTimetableScreen} />
      <Tab.Screen name="StudentAccount" component={StudentAccountScreen} />
    </Tab.Navigator>
  );
}

const Stack = createNativeStackNavigator<StudentStackParamList>();

/**
 * The school turned the student app off while this student was signed in.
 * Their session stays valid, but every student endpoint now refuses, so the
 * whole app is replaced by this until the switch is back on.
 */
function StudentAppOff() {
  const { logout } = useAuth();
  return (
    <ScreenTemplate title="Schoolzy" hideBack>
      <FeatureOffState onClose={() => void logout()} closeLabel="Log out" />
    </ScreenTemplate>
  );
}

export default function StudentNavigator() {
  const { data: features } = useFeatures();
  const safeSpace = useSafeSpaceEnabled();
  const behaviour = useStudentBehaviourEnabled();

  // Only a known "off" closes the app; unknown switches leave it to the server.
  if (features && !features.studentApp) return <StudentAppOff />;

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="StudentMain" component={StudentTabs} />
      <Stack.Screen name="StudentSubject" component={StudentSubjectScreen} />
      <Stack.Screen name="StudentGrades" component={StudentGradesScreen} />
      <Stack.Screen name="StudentAttendance" component={StudentAttendanceScreen} />
      <Stack.Screen name="StudentCalendar" component={StudentCalendarScreen} />
      <Stack.Screen name="StudentClassMeetings" component={StudentClassMeetingsScreen} />
      <Stack.Screen name="StudentClassMeeting" component={StudentClassMeetingScreen} />
      <Stack.Screen name="StudentMaterials" component={StudentMaterialsScreen} />
      <Stack.Screen name="StudentHomeworks" component={StudentHomeworksScreen} />
      <Stack.Screen name="StudentHomework" component={StudentHomeworkScreen} />
      <Stack.Screen name="StudentHomeworkGrade" component={StudentHomeworkGradeScreen} />
      <Stack.Screen name="StudentExams" component={StudentExamsScreen} />
      <Stack.Screen name="StudentExam" component={StudentExamScreen} />
      {/* No swipe-back while answering: leaving asks first (TimedAnswering). */}
      <Stack.Screen name="StudentExamTake" component={StudentExamTakeScreen} options={{ gestureEnabled: false }} />
      <Stack.Screen name="StudentExamResult" component={StudentExamResultScreen} />
      <Stack.Screen name="StudentSelfTests" component={StudentSelfTestsScreen} />
      <Stack.Screen name="StudentSelfTestNew" component={StudentSelfTestNewScreen} />
      <Stack.Screen
        name="StudentSelfTestTake"
        component={StudentSelfTestTakeScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen name="StudentSelfTestResult" component={StudentSelfTestResultScreen} />
      {behaviour ? <Stack.Screen name="StudentBehaviour" component={StudentBehaviourScreen} /> : null}
      <Stack.Screen name="StudentMaterial" component={StudentMaterialScreen} />
      {/* Parent screens typed for the parent stack; they pick the student API by role. */}
      <Stack.Screen name="Newsletter" component={NewsletterScreen as React.ComponentType<object>} />
      <Stack.Screen
        name="NewsletterDetail"
        component={NewsletterDetailScreen as React.ComponentType<object>}
      />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      {/* Typed for the parent stack; it routes taps by the signed-in role. */}
      <Stack.Screen
        name="Notification"
        component={NotificationScreen as React.ComponentType<object>}
      />
      {DEMO_MODE ? (
        <Stack.Screen name="QuestionsPreview" component={QuestionsPreviewScreen} />
      ) : null}
      {/* PdfScreen is typed for the parent stack; it only reads route.params. */}
      <Stack.Screen name="Pdf" component={PdfScreen as React.ComponentType<object>} />
      {safeSpace ? (
        <Stack.Group>
          <Stack.Screen name="SafeSpace" component={SafeSpaceScreen} />
          <Stack.Screen name="NewSafeSpaceCase" component={NewSafeSpaceCaseScreen} />
          <Stack.Screen name="SafeSpaceCase" component={SafeSpaceCaseScreen} />
        </Stack.Group>
      ) : null}
    </Stack.Navigator>
  );
}
