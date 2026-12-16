import {
  createNativeStackNavigator,
  type NativeStackNavigationProp,
} from "@react-navigation/native-stack";
import React from "react";

import AuthNavigator from "./AuthNavigator";
import StudentNavigator from "./StudentNavigator";
import TabNavigator from "./TabNavigator";
import type { RootStackParamList, RootStackScreenProps } from "./types";

import { FeatureGate } from "@/components/FeatureOffState";
import { consentStrings } from "@/constants/consentFormStrings";
import { learningPlanStrings } from "@/i18n/learningPlan";
import { dailyBookStrings } from "@/i18n/dailyBook";
import { shadowStrings } from "@/i18n/shadow";
import { behaviourPlanStrings } from "@/i18n/behaviourPlan";
import { therapyStrings } from "@/i18n/therapy";
import { useAuth } from "@/contexts/AuthContext";
import { behaviourStrings } from "@/i18n/behaviour";
import AddComplaintScreen from "@/screens/main/AddComplaintScreen";
import AddRelativeScreen from "@/screens/main/AddRelativeScreen";
import EditParentInfoScreen from "@/screens/main/EditParentInfoScreen";
import RelativesScreen from "@/screens/main/RelativesScreen";
import AddRequestScreen from "@/screens/main/AddRequestScreen";
import AddGateRequestScreen from "@/screens/main/AddGateRequestScreen";
import GateRequestDetailsScreen from "@/screens/main/GateRequestDetailsScreen";
import GateRequestsScreen from "@/screens/main/GateRequestsScreen";
import HomeLocationDetailsScreen from "@/screens/main/HomeLocationDetailsScreen";
import HomeLocationPickerScreen from "@/screens/main/HomeLocationPickerScreen";
import HomeLocationScreen from "@/screens/main/HomeLocationScreen";
import BusTrackingScreen from "@/screens/main/BusTrackingScreen";
import BusTrackingOffScreen from "@/screens/bus/BusTrackingOffScreen";
import BusTripScreen from "@/screens/bus/BusTripScreen";
import { B as BusStrings } from "@/components/busTracking/strings";
import { useFeatures } from "@/hooks/queries/useFeatures";
import { FeatureFlags } from "@/constants/featureFlags";
import { S as HomeLocationStrings } from "@/components/homeLocation/strings";
import { withFeatureGate } from "@/components/withFeatureGate";
import ParentsEveningBookingsScreen from "@/screens/main/ParentsEveningBookingsScreen";
import ParentsEveningsScreen from "@/screens/main/ParentsEveningsScreen";
import ParentsEveningTeachersScreen from "@/screens/main/ParentsEveningTeachersScreen";
import CounsellorAppointmentDetailScreen from "@/screens/main/CounsellorAppointmentDetailScreen";
import CounsellorAppointmentsScreen from "@/screens/main/CounsellorAppointmentsScreen";
import CounsellorBookScreen from "@/screens/main/CounsellorBookScreen";
import ConsentFormDetailsScreen from "@/screens/main/ConsentFormDetailsScreen";
import ConsentFormsScreen from "@/screens/main/ConsentFormsScreen";
import LearningPlanDecisionScreen from "@/screens/main/LearningPlanDecisionScreen";
import LearningPlanScreen from "@/screens/main/LearningPlanScreen";
import ProgressReportScreen from "@/screens/main/ProgressReportScreen";
import DailyBookScreen from "@/screens/main/DailyBookScreen";
import DailyNoteScreen from "@/screens/main/DailyNoteScreen";
import TherapyScreen from "@/screens/main/TherapyScreen";
import TherapySessionScreen from "@/screens/main/TherapySessionScreen";
import ShadowTeacherScreen from "@/screens/main/ShadowTeacherScreen";
import BehaviourPlanScreen from "@/screens/main/BehaviourPlanScreen";
import ComplaintDetailsScreen from "@/screens/main/ComplaintDetailsScreen";
import ComplaintsScreen from "@/screens/main/ComplaintsScreen";
import AgendaScreen from "@/screens/main/AgendaScreen";
import BehaviourScreen from "@/screens/main/BehaviourScreen";
import ChangePasswordScreen from "@/screens/main/ChangePasswordScreen";
import ConfirmDepositScreen from "@/screens/main/ConfirmDepositScreen";
import FinancesScreen from "@/screens/main/FinancesScreen";
import MealsScreen from "@/screens/main/MealsScreen";
import NewsletterScreen from "@/screens/main/NewsletterScreen";
import NewsletterDetailScreen from "@/screens/main/NewsletterDetailScreen";
import ReportDetailScreen from "@/screens/main/ReportDetailScreen";
import PaymentDetailsScreen from "@/screens/main/PaymentDetailsScreen";
import ReportsScreen from "@/screens/main/ReportsScreen";
import StudentProfileScreen from "@/screens/main/StudentProfileScreen";
import TimesheetScreen from "@/screens/main/TimesheetScreen";
import WellnessEditScreen from "@/screens/main/WellnessEditScreen";
import WellnessScreen from "@/screens/main/WellnessScreen";
import ChatWithSchoolScreen from "../screens/main/ChatWithSchoolScreen";
import NotificationScreen from "../screens/main/NotificationScreen";
import PdfScreen from "../screens/main/PdfScreen";
import RequestDetailsScreen from "../screens/main/RequestDetailsScreen";
import RequestScreen from "../screens/main/RequestScreen";

const Stack = createNativeStackNavigator<RootStackParamList>();

// Registered on the build flag alone so an old link or notification still
// lands somewhere; the school's `homeLocation` switch is checked inside.
const GatedHomeLocationScreen = withFeatureGate(
  HomeLocationScreen,
  "homeLocation",
  HomeLocationStrings.title,
);
const GatedHomeLocationDetailsScreen = withFeatureGate(
  HomeLocationDetailsScreen,
  "homeLocation",
  HomeLocationStrings.title,
);
const GatedHomeLocationPickerScreen = withFeatureGate(
  HomeLocationPickerScreen,
  "homeLocation",
  HomeLocationStrings.title,
);

const GatedBusTrackingScreen = withFeatureGate(
  BusTrackingScreen,
  "busTracking",
  BusStrings.title,
);
// Parents' Evening screens show the "turned off" state when the school has
// switched the module off, so an old link or notification lands somewhere.
function GatedParentsEvenings(props: RootStackScreenProps<"ParentsEvenings">) {
  return (
    <FeatureGate
      feature="parentsEvening"
      title="Parents' Evening"
      onBack={props.navigation.goBack}
    >
      <ParentsEveningsScreen {...props} />
    </FeatureGate>
  );
}

// Counsellor appointments are part of the school's Wellbeing switch. The
// screens show the "turned off" state when it is off, so an old link or
// notification lands somewhere.
function GatedCounsellorAppointments(props: RootStackScreenProps<"CounsellorAppointments">) {
  return (
    <FeatureGate feature="wellbeing" title="Counsellor" onBack={props.navigation.goBack}>
      <CounsellorAppointmentsScreen {...props} />
    </FeatureGate>
  );
}

function GatedParentsEveningTeachers(
  props: RootStackScreenProps<"ParentsEveningTeachers">,
) {
  return (
    <FeatureGate
      feature="parentsEvening"
      title="Book meetings"
      onBack={props.navigation.goBack}
    >
      <ParentsEveningTeachersScreen {...props} />
    </FeatureGate>
  );
}

/** Back, or Home when the gated screen was opened with nothing under it. */
function backOrHome(
  navigation: Pick<NativeStackNavigationProp<RootStackParamList>, "canGoBack" | "goBack" | "navigate">,
) {
  if (navigation.canGoBack()) navigation.goBack();
  else navigation.navigate("Main");
}

function GatedConsentForms(props: RootStackScreenProps<"ConsentForms">) {
  return (
    <FeatureGate
      feature="consentForms"
      title={consentStrings().title}
      onBack={() => backOrHome(props.navigation)}
    >
      <ConsentFormsScreen {...props} />
    </FeatureGate>
  );
}

function GatedParentsEveningBookings(
  props: RootStackScreenProps<"ParentsEveningBookings">,
) {
  return (
    <FeatureGate
      feature="parentsEvening"
      title="My bookings"
      onBack={props.navigation.goBack}
    >
      <ParentsEveningBookingsScreen />
    </FeatureGate>
  );
}

function GatedCounsellorBook(props: RootStackScreenProps<"CounsellorBook">) {
  return (
    <FeatureGate
      feature="wellbeing"
      title="Book an appointment"
      onBack={props.navigation.goBack}
    >
      <CounsellorBookScreen {...props} />
    </FeatureGate>
  );
}

function GatedCounsellorAppointmentDetail(
  props: RootStackScreenProps<"CounsellorAppointmentDetail">,
) {
  return (
    <FeatureGate feature="wellbeing" title="Appointment" onBack={props.navigation.goBack}>
      <CounsellorAppointmentDetailScreen {...props} />
    </FeatureGate>
  );
}

/**
 * Behaviour is registered without a check so an old link or notification
 * still lands somewhere; when the school has it off that's the "turned off"
 * state rather than the screen.
 */
function GatedBehaviourScreen(props: RootStackScreenProps<"Behaviour">) {
  return (
    <FeatureGate feature="behaviour" title={behaviourStrings().module} onBack={props.navigation.goBack}>
      <BehaviourScreen {...props} />
    </FeatureGate>
  );
}

function GatedConsentFormDetails(props: RootStackScreenProps<"ConsentFormDetails">) {
  return (
    <FeatureGate
      feature="consentForms"
      title={consentStrings().formTitle}
      onBack={() => backOrHome(props.navigation)}
    >
      <ConsentFormDetailsScreen {...props} />
    </FeatureGate>
  );
}

// The learning plan follows the school's People of Determination switch
// (`inclusion`): when it is off, an old link or notification shows "turned
// off" instead of a screen that answers 403.
function GatedLearningPlan(props: RootStackScreenProps<"LearningPlan">) {
  return (
    <FeatureGate
      feature="inclusion"
      title={learningPlanStrings().title}
      onBack={() => backOrHome(props.navigation)}
    >
      <LearningPlanScreen {...props} />
    </FeatureGate>
  );
}

function GatedLearningPlanDecision(props: RootStackScreenProps<"LearningPlanDecision">) {
  return (
    <FeatureGate
      feature="inclusion"
      title={learningPlanStrings().decisionTitle}
      onBack={() => backOrHome(props.navigation)}
    >
      <LearningPlanDecisionScreen {...props} />
    </FeatureGate>
  );
}

function GatedProgressReport(props: RootStackScreenProps<"ProgressReport">) {
  return (
    <FeatureGate
      feature="inclusion"
      title={learningPlanStrings().reportTitle}
      onBack={() => backOrHome(props.navigation)}
    >
      <ProgressReportScreen {...props} />
    </FeatureGate>
  );
}

// The daily book is part of the same People of Determination switch.
function GatedDailyBook(props: RootStackScreenProps<"DailyBook">) {
  return (
    <FeatureGate
      feature="inclusion"
      title={dailyBookStrings().title}
      onBack={() => backOrHome(props.navigation)}
    >
      <DailyBookScreen {...props} />
    </FeatureGate>
  );
}

function GatedDailyNote(props: RootStackScreenProps<"DailyNote">) {
  return (
    <FeatureGate
      feature="inclusion"
      title={dailyBookStrings().title}
      onBack={() => backOrHome(props.navigation)}
    >
      <DailyNoteScreen {...props} />
    </FeatureGate>
  );
}

// Therapy sessions are part of the same People of Determination switch.
function GatedTherapy(props: RootStackScreenProps<"Therapy">) {
  return (
    <FeatureGate
      feature="inclusion"
      title={therapyStrings().title}
      onBack={() => backOrHome(props.navigation)}
    >
      <TherapyScreen {...props} />
    </FeatureGate>
  );
}

function GatedTherapySession(props: RootStackScreenProps<"TherapySession">) {
  return (
    <FeatureGate
      feature="inclusion"
      title={therapyStrings().title}
      onBack={() => backOrHome(props.navigation)}
    >
      <TherapySessionScreen {...props} />
    </FeatureGate>
  );
}

// The shadow teacher page is part of the same People of Determination switch.
function GatedShadowTeacher(props: RootStackScreenProps<"ShadowTeacher">) {
  return (
    <FeatureGate
      feature="inclusion"
      title={shadowStrings().title}
      onBack={() => backOrHome(props.navigation)}
    >
      <ShadowTeacherScreen {...props} />
    </FeatureGate>
  );
}

// The behaviour support plan is part of the same People of Determination switch.
function GatedBehaviourPlan(props: RootStackScreenProps<"BehaviourPlan">) {
  return (
    <FeatureGate
      feature="inclusion"
      title={behaviourPlanStrings().title}
      onBack={() => backOrHome(props.navigation)}
    >
      <BehaviourPlanScreen {...props} />
    </FeatureGate>
  );
}

export default function RootNavigator() {
  const { authenticated, role } = useAuth();
  const { data: features } = useFeatures();

  // A bus phone whose school switched bus tracking off. Only a known "off"
  // closes the mode; unknown switches leave it to the server.
  if (authenticated && role === "bus" && features && !features.busTracking) {
    return <BusTrackingOffScreen />;
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {authenticated && role === "bus" ? (
        // ─── Bus login: tracking only. The API refuses every other endpoint
        // for this account, so no parent route is registered. ───────────────
        <Stack.Group>
          <Stack.Screen name="BusTrip" component={BusTripScreen} />
          <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
        </Stack.Group>
      ) : authenticated && role === "student" ? (
        // ─── Student app: its own tabs and screens, no parent routes ───────
        <Stack.Screen name="Student" component={StudentNavigator} />
      ) : authenticated ? (
        // ─── Authenticated: main app + every nested screen ─────────────────
        <Stack.Group>
          <Stack.Screen name="Main" component={TabNavigator} />
          <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
          <Stack.Screen name="ChatWithSchool" component={ChatWithSchoolScreen} />
          <Stack.Screen name="Relatives" component={RelativesScreen} />
          <Stack.Screen
            name="EditParentInfo"
            component={EditParentInfoScreen}
          />
          <Stack.Screen name="AddRelative" component={AddRelativeScreen} />
          <Stack.Screen name="Complaints" component={ComplaintsScreen} />
          <Stack.Screen
            name="ComplaintDetails"
            component={ComplaintDetailsScreen}
          />
          <Stack.Screen name="AddComplaint" component={AddComplaintScreen} />
          <Stack.Screen name="Request" component={RequestScreen} />
          <Stack.Screen
            name="RequestDetails"
            component={RequestDetailsScreen}
          />
          <Stack.Screen name="AddRequest" component={AddRequestScreen} />
          <Stack.Screen name="GateRequests" component={GateRequestsScreen} />
          <Stack.Screen name="AddGateRequest" component={AddGateRequestScreen} />
          <Stack.Screen
            name="GateRequestDetails"
            component={GateRequestDetailsScreen}
          />
          {FeatureFlags.homeLocation ? (
            <>
              <Stack.Screen name="HomeLocation" component={GatedHomeLocationScreen} />
              <Stack.Screen
                name="HomeLocationDetails"
                component={GatedHomeLocationDetailsScreen}
              />
              <Stack.Screen
                name="HomeLocationPicker"
                component={GatedHomeLocationPickerScreen}
                // The map pans horizontally; an edge swipe would fight it.
                options={{ gestureEnabled: false }}
              />
            </>
          ) : null}
          {FeatureFlags.busTracking ? (
            <Stack.Screen name="BusTracking" component={GatedBusTrackingScreen} />
          ) : null}
          <Stack.Screen name="ParentsEvenings" component={GatedParentsEvenings} />
          <Stack.Screen
            name="ParentsEveningTeachers"
            component={GatedParentsEveningTeachers}
          />
          <Stack.Screen
            name="ParentsEveningBookings"
            component={GatedParentsEveningBookings}
          />
          <Stack.Screen
            name="CounsellorAppointments"
            component={GatedCounsellorAppointments}
          />
          <Stack.Screen name="CounsellorBook" component={GatedCounsellorBook} />
          <Stack.Screen
            name="CounsellorAppointmentDetail"
            component={GatedCounsellorAppointmentDetail}
          />
          {/* Registered whenever the app ships Consent forms, so an old link
              or notification still lands; the school's switch is checked
              inside (FeatureGate shows "turned off" instead of the form). */}
          {FeatureFlags.consentForms ? (
            <Stack.Group>
              <Stack.Screen name="ConsentForms" component={GatedConsentForms} />
              <Stack.Screen
                name="ConsentFormDetails"
                component={GatedConsentFormDetails}
              />
            </Stack.Group>
          ) : null}
          {FeatureFlags.inclusion ? (
            <Stack.Group>
              <Stack.Screen name="LearningPlan" component={GatedLearningPlan} />
              <Stack.Screen
                name="LearningPlanDecision"
                component={GatedLearningPlanDecision}
              />
              <Stack.Screen name="ProgressReport" component={GatedProgressReport} />
              <Stack.Screen name="DailyBook" component={GatedDailyBook} />
              <Stack.Screen name="DailyNote" component={GatedDailyNote} />
              <Stack.Screen name="Therapy" component={GatedTherapy} />
              <Stack.Screen name="TherapySession" component={GatedTherapySession} />
              <Stack.Screen name="ShadowTeacher" component={GatedShadowTeacher} />
              <Stack.Screen name="BehaviourPlan" component={GatedBehaviourPlan} />
            </Stack.Group>
          ) : null}
          <Stack.Screen name="StudentProfile" component={StudentProfileScreen} />
          <Stack.Screen name="Reports" component={ReportsScreen} />
          <Stack.Screen name="Wellness" component={WellnessScreen} />
          <Stack.Screen name="WellnessEdit" component={WellnessEditScreen} />
          <Stack.Screen name="Agenda" component={AgendaScreen} />
          <Stack.Screen name="Timesheet" component={TimesheetScreen} />
          <Stack.Screen name="Meals" component={MealsScreen} />
          <Stack.Screen name="Finances" component={FinancesScreen} />
          <Stack.Screen name="Behaviour" component={GatedBehaviourScreen} />
          <Stack.Screen name="PaymentDetails" component={PaymentDetailsScreen} />
          <Stack.Screen name="ConfirmDeposit" component={ConfirmDepositScreen} />
          <Stack.Screen name="Pdf" component={PdfScreen} />
          <Stack.Screen name="Notification" component={NotificationScreen} />
          <Stack.Screen name="Newsletter" component={NewsletterScreen} />
          <Stack.Screen
            name="NewsletterDetail"
            component={NewsletterDetailScreen}
          />
          <Stack.Screen name="ReportDetail" component={ReportDetailScreen} />
        </Stack.Group>
      ) : (
        // ─── Unauthenticated: only the auth stack is reachable ─────────────
        <Stack.Screen name="Auth" component={AuthNavigator} />
      )}
    </Stack.Navigator>
  );
}
