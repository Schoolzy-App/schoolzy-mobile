import {
  CalendarBlankIcon,
  CheckCircleIcon,
  ClockIcon,
  HourglassIcon,
  MapPinIcon,
  StudentIcon,
} from "phosphor-react-native";
import React, { useCallback, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import {
  CounsellorStatusPill,
  MetaItem,
  confirm,
  counsellorErrorMessage,
  counsellorStyles,
} from "@/components/counsellor/CounsellorParts";
import { InfoHint } from "@/components/form/FormParts";
import { Toast, type ToastMessage } from "@/components/form/Toast";
import FormButton from "@/components/FormButton";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Spacing, Type } from "@/constants/tokens";
import { useCancelCounsellorAppointment, useCounsellorAppointment } from "@/hooks";
import type { RootStackScreenProps } from "@/navigation/types";
import { counsellorDayLabel, localTimePart } from "@/services/mappers";
import { CounsellorAppointmentStatus } from "@/types/api";

type Props = RootStackScreenProps<"CounsellorAppointmentDetail">;

/** One counsellor appointment ("You are scheduled"), with Cancel while allowed. */
export default function CounsellorAppointmentDetailScreen({ route }: Props) {
  const { studentId, appointmentId } = route.params;
  const { data, isLoading, error, refetch } = useCounsellorAppointment(studentId, appointmentId);
  const cancel = useCancelCounsellorAppointment();

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const hideToast = useCallback(() => setToast(null), []);

  const onCancel = useCallback(() => {
    if (!data || cancel.isPending) return;
    confirm({
      title: "Cancel this appointment?",
      message: `${data.studentName ? `${data.studentName}'s appointment` : "The appointment"} with ${data.counsellorName} on ${counsellorDayLabel(data.start)} at ${localTimePart(data.start)} will be cancelled.`,
      confirmText: "Cancel appointment",
      cancelText: "Keep",
      destructive: true,
      onConfirm: () =>
        cancel.mutate(
          { studentId, id: appointmentId },
          {
            onSuccess: () => setToast({ text: "Appointment cancelled." }),
            onError: (err) =>
              Alert.alert(
                "Couldn't cancel",
                counsellorErrorMessage(err, "Could not cancel the appointment. Please try again."),
              ),
          },
        ),
    });
  }, [appointmentId, cancel, data, studentId]);

  const confirmed = data?.status === CounsellorAppointmentStatus.Confirmed;

  return (
    <View style={styles.flex}>
      <ScreenTemplate
        variant="form"
        title="Appointment"
        headerStyle={styles.header}
        bottomContent={
          data?.canCancel ? (
            <FormButton
              label={cancel.isPending ? "Cancelling…" : "Cancel appointment"}
              variant="outline"
              color={Palette.status.danger.solid}
              loading={cancel.isPending}
              onPress={onCancel}
            />
          ) : undefined
        }
      >
        <View style={styles.body}>
          <QueryState isLoading={isLoading} error={data ? null : error} onRetry={refetch}>
            {data ? (
              <>
                {error ? <InfoHint text="Couldn't refresh. Showing the last loaded details." /> : null}

                {confirmed ? (
                  <View style={styles.hero}>
                    <CheckCircleIcon weight="fill" size={44} color={Palette.status.success.solid} />
                    <Text style={Type.emptyTitle}>You&apos;re booked</Text>
                    <Text style={styles.heroBody} color={Palette.text.secondary}>
                      The counsellor will see you at the time below.
                    </Text>
                  </View>
                ) : null}

                <View style={counsellorStyles.card}>
                  <View style={counsellorStyles.cardTop}>
                    <Text style={[Type.cardTitle, styles.flex]} numberOfLines={2}>
                      {data.counsellorName}
                    </Text>
                    <CounsellorStatusPill status={data.status} />
                  </View>
                  <View style={styles.rows}>
                    {data.studentName ? (
                      <MetaItem Icon={StudentIcon} text={data.studentName} />
                    ) : null}
                    <MetaItem Icon={CalendarBlankIcon} text={counsellorDayLabel(data.start)} />
                    <MetaItem
                      Icon={ClockIcon}
                      text={`${localTimePart(data.start)} – ${localTimePart(data.end)}`}
                    />
                    <MetaItem Icon={HourglassIcon} text={`${data.durationMinutes} min`} />
                    {data.location ? <MetaItem Icon={MapPinIcon} text={data.location} /> : null}
                  </View>
                </View>
              </>
            ) : null}
          </QueryState>
        </View>
      </ScreenTemplate>
      <Toast message={toast} onHide={hideToast} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    paddingBottom: Spacing.form.headerPaddingBottom,
  },
  body: {
    width: "100%",
    padding: Spacing.form.bodyPadding,
    gap: Spacing.form.bodyGap.detail,
  },
  hero: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
  },
  heroBody: {
    ...Type.meta,
    textAlign: "center",
  },
  rows: {
    gap: 8,
  },
});
