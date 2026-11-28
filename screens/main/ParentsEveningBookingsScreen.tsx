import { CalendarCheckIcon } from "phosphor-react-native";
import React, { useCallback, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { InfoHint } from "@/components/form/FormParts";
import { Toast, type ToastMessage } from "@/components/form/Toast";
import {
  BookingCard,
  confirm,
  isStaleError,
  peErrorMessage,
} from "@/components/parentsEvening/ParentsEveningParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Size, Spacing, Type } from "@/constants/tokens";
import { useCancelParentsEveningBooking, useParentsEveningBookings } from "@/hooks";
import { useRefetchOnRefocus } from "@/hooks/useRefetchOnRefocus";
import type { ParentsEveningBookingDto } from "@/types/api";

/** My bookings: upcoming meetings, then past and cancelled ones. */
export default function ParentsEveningBookingsScreen() {
  const { data, isLoading, error, refetch } = useParentsEveningBookings();
  useRefetchOnRefocus(refetch);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const hideToast = useCallback(() => setToast(null), []);
  const [busyBooking, setBusyBooking] = useState<number | null>(null);
  const cancel = useCancelParentsEveningBooking();

  const onCancel = useCallback(
    (booking: ParentsEveningBookingDto) => {
      if (cancel.isPending) return;
      confirm({
        title: "Cancel this meeting?",
        message: `${booking.studentName}'s meeting with ${booking.teacherName} at ${booking.start} will be cancelled.`,
        confirmText: "Cancel meeting",
        cancelText: "Keep",
        destructive: true,
        onConfirm: () => {
          setBusyBooking(booking.bookingId);
          cancel.mutate(booking.bookingId, {
            onSuccess: () => setToast({ text: "Meeting cancelled." }),
            onError: (err) => {
              const message = peErrorMessage(err, "Could not cancel the meeting. Please try again.");
              Alert.alert(
                "Couldn't cancel",
                isStaleError(err) ? `${message}\n\nYour bookings have been refreshed.` : message,
              );
            },
            onSettled: () => setBusyBooking(null),
          });
        },
      });
    },
    [cancel],
  );

  const upcoming = data?.upcoming ?? [];
  const past = data?.past ?? [];
  const isEmpty = !isLoading && !!data && upcoming.length + past.length === 0;

  return (
    <View style={styles.flex}>
      <ScreenTemplate variant="form" title="My bookings" headerStyle={styles.header}>
        <View style={styles.body}>
          <QueryState isLoading={isLoading} error={data ? null : error} onRetry={refetch}>
            {error && data ? (
              <InfoHint text="Couldn't refresh. Showing the last loaded bookings." />
            ) : null}
            {isEmpty ? (
              <View style={styles.emptyCard}>
                <View style={styles.emptyIcon}>
                  <CalendarCheckIcon size={30} color={Palette.action.primary} />
                </View>
                <Text style={Type.emptyTitle}>No bookings yet</Text>
                <Text style={styles.emptyBody} color={Palette.text.secondary}>
                  Meetings you book at a parents&apos; evening appear here.
                </Text>
              </View>
            ) : (
              <>
                {upcoming.length ? (
                  <View style={styles.section}>
                    <Text style={[Type.groupLabel, styles.sectionLabel]} color={Palette.text.tertiary}>
                      Upcoming
                    </Text>
                    {upcoming.map((booking) => (
                      <BookingCard
                        key={booking.bookingId}
                        booking={booking}
                        onCancel={onCancel}
                        cancelling={busyBooking === booking.bookingId}
                      />
                    ))}
                  </View>
                ) : null}
                {past.length ? (
                  <View style={styles.section}>
                    <Text style={[Type.groupLabel, styles.sectionLabel]} color={Palette.text.tertiary}>
                      Past meetings
                    </Text>
                    {past.map((booking) => (
                      <BookingCard key={booking.bookingId} booking={booking} />
                    ))}
                  </View>
                ) : null}
              </>
            )}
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
    gap: Spacing.form.bodyGap.form,
  },
  section: {
    gap: 10,
  },
  sectionLabel: {
    marginHorizontal: 4,
  },
  emptyCard: {
    alignItems: "center",
    gap: 12,
    backgroundColor: Palette.surface.card,
    borderRadius: Radius.card,
    paddingVertical: 40,
    paddingHorizontal: 22,
  },
  emptyIcon: {
    width: Size.emptyIconCircle,
    height: Size.emptyIconCircle,
    borderRadius: Size.emptyIconCircle / 2,
    backgroundColor: Palette.action.tint8,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyBody: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },
});
