import { bookingReceipt, cancelBooking, payBooking, useLabBooking } from '@/api/labs';
import { closeLabBooking, useLabBookingOpener } from '../ui-store';
import { useQueryClient } from '@tanstack/react-query';
import {
  addLabBookingToCalendar,
  connectGoogleCalendar,
  useCalendarConnections,
} from '@/api/calendar';
import { attempt } from '../actions';
import { ActionButton } from '@/components/shared/action-button';
import { Sheet } from '@/components/shared/sheet';
import { SectionHeader } from '@/components/shared/section-header';
import { StatusPill } from '@/components/shared/status-pill';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import {
  Building2,
  CalendarCheck,
  CalendarPlus,
  ChevronRight,
  ExternalLink,
  FlaskConical,
  House,
} from 'lucide-react-native';
import * as React from 'react';
import { Alert, Linking, Pressable, View } from 'react-native';
import { BOOKING_STATUS, LABS_SHOWN } from '../constants';
import type { LabBooking } from '../types';
import { formatDay, formatNaira, formatWhen } from '../utils';

const EMPTY_TEXT =
  'Tests you book from a consultation appear here, with results once the laboratory releases them.';

type LabBookingsSectionProps = {
  bookings: LabBooking[];
  title?: string;
  action?: string;
  limit?: number;
  onViewAll?: () => void;
};

export function LabBookingsSection({
  bookings,
  title = 'Lab tests',
  action = 'Book or view all',
  limit = LABS_SHOWN,
  onViewAll,
}: LabBookingsSectionProps) {
  const [open, setOpen] = React.useState<LabBooking | null>(null);
  // An unpaid booking only stays useful while its slot (or walk-in window) is still ahead.
  const list = bookings
    .filter(
      (booking) =>
        booking.status !== 'pending_payment' ||
        new Date(booking.walkIn ? booking.slotEnd : booking.slotStart).getTime() > Date.now()
    )
    .slice(0, limit);

  return (
    <View className="gap-3">
      <SectionHeaderInline title={title} action={action} onViewAll={onViewAll} />
      {list.length ? (
        <View className="bg-card overflow-hidden rounded-2xl">
          {list.map((booking, index) => (
            <Pressable
              key={booking.id}
              role="button"
              onPress={() => setOpen(booking)}
              className={`border-border flex-row items-center gap-3 px-3.5 py-3 active:opacity-70 ${
                index < list.length - 1 ? 'border-b' : ''
              }`}>
              <View className="bg-secondary size-10 items-center justify-center rounded-full">
                <Icon as={FlaskConical} className="text-primary size-4.5" />
              </View>
              <View className="min-w-0 flex-1 gap-1">
                <Text className="text-[13px] leading-4.5 font-bold">
                  {booking.items.map((item) => item.name).join(', ')}
                </Text>
                <Text className="text-muted-foreground text-[11px] leading-4">
                  {`${booking.labName} · ${bookingWhen(booking)} · ${booking.reference}`}
                </Text>
                <StatusPill tone={BOOKING_STATUS[booking.status].tone}>
                  {BOOKING_STATUS[booking.status].label}
                </StatusPill>
              </View>
              <Icon as={ChevronRight} className="text-muted-foreground size-4" />
            </Pressable>
          ))}
        </View>
      ) : (
        <View className="border-border rounded-2xl border border-dashed px-4 py-6">
          <Text className="text-muted-foreground text-center text-xs leading-4.5">
            {EMPTY_TEXT}
          </Text>
        </View>
      )}
      <LabBookingSheet booking={open} onClose={() => setOpen(null)} />
    </View>
  );
}

function SectionHeaderInline({
  title,
  action,
  onViewAll,
}: {
  title: string;
  action?: string;
  onViewAll?: () => void;
}) {
  return (
    <View className="-mx-6">
      <SectionHeader title={title} action={action} onActionPress={onViewAll} />
    </View>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between gap-3">
      <Text className="text-muted-foreground flex-1 text-[13px]">{label}</Text>
      <Text className="text-[13px] font-medium">{value}</Text>
    </View>
  );
}

// puts the appointment on the connected calendar; with none connected it says so and offers to connect
function CalendarAction({ booking }: { booking: LabBooking }) {
  const client = useQueryClient();
  const connections = useCalendarConnections();
  const [busy, setBusy] = React.useState(false);
  const [needConnect, setNeedConnect] = React.useState(false);
  if (booking.status === 'cancelled' || booking.status === 'completed') return null;
  if (booking.calendarAdded)
    return (
      <View className="flex-row items-center gap-2">
        <Icon as={CalendarCheck} className="text-success size-4" />
        <Text className="text-success text-[13px] font-medium">Added to your calendar</Text>
      </View>
    );
  const connected = (connections.data?.connections ?? []).some(
    (entry) => entry.status === 'active'
  );
  const google = connections.data?.available.google ?? false;

  async function add() {
    if (!connected) {
      setNeedConnect(true);
      return;
    }
    setBusy(true);
    try {
      await addLabBookingToCalendar(booking.id, client);
      Alert.alert('Added', 'Added to your calendar.');
    } catch (error) {
      Alert.alert("Couldn't add it", error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function connect() {
    setBusy(true);
    try {
      await connectGoogleCalendar();
      const fresh = await connections.refetch();
      if (fresh.data?.connections.some((entry) => entry.status === 'active')) {
        setNeedConnect(false);
        await addLabBookingToCalendar(booking.id, client);
        Alert.alert('Added', 'Added to your calendar.');
      }
    } catch (error) {
      Alert.alert("Couldn't connect", error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View className="gap-2">
      <ActionButton
        size="md"
        variant="outline"
        icon={CalendarPlus}
        label={busy ? 'Adding…' : 'Add to calendar'}
        disabled={busy || connections.isPending}
        onPress={add}
      />
      {needConnect && !connected ? (
        <View className="bg-warning-soft gap-2 rounded-xl px-4 py-3">
          <View className="flex-row items-center gap-2">
            <Icon as={CalendarPlus} className="text-warning size-4" />
            <Text className="text-warning flex-1 text-[13px] leading-5">
              Connect a calendar first, then add this appointment.
            </Text>
          </View>
          {google ? (
            <ActionButton size="md" label="Connect calendar" disabled={busy} onPress={connect} />
          ) : (
            <Text className="text-warning text-xs leading-4.5">
              Calendar connection isn't set up yet. Please try again later.
            </Text>
          )}
        </View>
      ) : null}
    </View>
  );
}

export function LabBookingSheet({
  booking,
  onClose,
}: {
  booking: LabBooking | null;
  onClose: () => void;
}) {
  const [busy, setBusy] = React.useState(false);
  return (
    <Sheet
      open={Boolean(booking)}
      onClose={onClose}
      title={booking?.labName ?? 'Lab booking'}
      subtitle={booking ? `Lab booking ${booking.reference} · ${booking.branchName}` : undefined}>
      {booking ? (
        <>
          <View className="gap-2">
            <StatusPill tone={BOOKING_STATUS[booking.status].tone}>
              {BOOKING_STATUS[booking.status].label}
            </StatusPill>
            <View className="flex-row items-center gap-1.5">
              <Icon
                as={booking.collection === 'home' ? House : Building2}
                className="text-muted-foreground size-4"
              />
              <Text className="text-muted-foreground flex-1 text-xs leading-4.5">
                {`${bookingWhen(booking)} · ${
                  booking.collection === 'home' ? 'Sample collected at home' : booking.address
                }`}
              </Text>
            </View>
          </View>
          <View className="bg-muted gap-2.5 rounded-3xl p-4">
            <Text className="text-sm font-bold">Tests</Text>
            {booking.items.map((item) => (
              <Line
                key={item.id}
                label={`${item.name}${item.released ? ' · result ready' : ''}`}
                value={formatNaira(item.priceKobo)}
              />
            ))}
            {booking.homeFeeKobo ? (
              <Line label="Home collection" value={formatNaira(booking.homeFeeKobo)} />
            ) : null}
            {booking.deliveryFeeKobo ? (
              <Line label="Result delivery" value={formatNaira(booking.deliveryFeeKobo)} />
            ) : null}
            {booking.serviceFeeKobo ? (
              <Line label="Service fee" value={formatNaira(booking.serviceFeeKobo)} />
            ) : null}
            <View className="bg-border h-px" />
            <View className="flex-row justify-between">
              <Text className="text-[13px] font-bold">Total</Text>
              <Text className="text-[13px] font-bold">{formatNaira(booking.totalKobo)}</Text>
            </View>
          </View>
          <CalendarAction booking={booking} />
          {booking.history.length ? (
            <View className="gap-2.5">
              <Text className="text-sm font-bold">Booking progress</Text>
              {booking.history.map((entry, index) => (
                <View key={`${entry.at}-${index}`} className="flex-row gap-3">
                  <View className="items-center">
                    <View className="border-border bg-card mt-1 size-4 items-center justify-center rounded-full border">
                      <View className="bg-primary size-2 rounded-full" />
                    </View>
                    {index < booking.history.length - 1 ? (
                      <View className="bg-border w-px flex-1" />
                    ) : null}
                  </View>
                  <View className="min-w-0 flex-1 pb-3">
                    <Text className="text-[13px] font-semibold">{entry.title}</Text>
                    <Text className="text-muted-foreground text-xs">{`${formatWhen(entry.at)} WAT`}</Text>
                    {entry.detail ? (
                      <Text className="text-muted-foreground mt-1 text-xs leading-4.5">
                        {entry.detail}
                      </Text>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          ) : null}
          {booking.collector ? (
            <Text className="text-muted-foreground text-[13px]">
              {`Collector: ${[booking.collector.name, booking.collector.phone].filter(Boolean).join(' · ')}`}
            </Text>
          ) : null}
          {booking.status === 'cancelled' && booking.cancelReason ? (
            <Text className="text-muted-foreground text-[13px] leading-5">
              {booking.cancelReason}
            </Text>
          ) : null}
          {booking.paid ? (
            <ActionButton
              size="md"
              variant="outline"
              label={busy ? 'Opening…' : 'Receipt'}
              disabled={busy}
              onPress={async () => {
                setBusy(true);
                const receipt = await attempt("Couldn't open the receipt", () =>
                  bookingReceipt(booking.id)
                );
                setBusy(false);
                if (receipt) Linking.openURL(receipt.url);
              }}
            />
          ) : null}
          {booking.status === 'pending_payment' || booking.canCancel ? (
            <View className="gap-2">
              {booking.status === 'pending_payment' ? (
                <ActionButton
                  size="md"
                  label={busy ? 'Paying…' : `Pay ${formatNaira(booking.totalKobo)}`}
                  disabled={busy}
                  onPress={async () => {
                    setBusy(true);
                    const outcome = await attempt("Couldn't start the payment", () =>
                      payBooking(booking.id)
                    );
                    setBusy(false);
                    if (!outcome) return;
                    if (outcome.paid) onClose();
                    else Alert.alert('Payment not confirmed', outcome.message);
                  }}
                />
              ) : null}
              {booking.canCancel ? (
                <ActionButton
                  size="md"
                  variant="outline"
                  label="Cancel booking"
                  disabled={busy}
                  onPress={() =>
                    Alert.alert(
                      'Cancel this booking?',
                      booking.paid
                        ? 'Your money goes back to your NairaClinic wallet.'
                        : 'The slot is released.',
                      [
                        { text: 'Keep it', style: 'cancel' },
                        {
                          text: 'Cancel booking',
                          style: 'destructive',
                          onPress: async () => {
                            setBusy(true);
                            await attempt("Couldn't cancel the booking", () =>
                              cancelBooking(booking.id)
                            );
                            setBusy(false);
                            onClose();
                          },
                        },
                      ]
                    )
                  }
                />
              ) : null}
            </View>
          ) : null}
          {booking.results.length ? (
            <View className="gap-2.5">
              <Text className="text-sm font-bold">Results</Text>
              {booking.results.map((result) => (
                <View
                  key={result.id}
                  className="bg-muted flex-row items-center gap-3 rounded-2xl p-3">
                  <View className="min-w-0 flex-1">
                    <Text className="text-[13px] font-semibold" numberOfLines={1}>
                      {result.testNames.join(', ')}
                    </Text>
                    <Text className="text-muted-foreground text-[11px]">
                      {result.releasedAt
                        ? `Released ${formatDay(result.releasedAt)}`
                        : result.fileName}
                    </Text>
                  </View>
                  {result.url ? (
                    <ActionButton
                      label="Open"
                      icon={ExternalLink}
                      onPress={() => Linking.openURL(result.url as string)}
                    />
                  ) : null}
                </View>
              ))}
            </View>
          ) : null}
        </>
      ) : null}
    </Sheet>
  );
}

// the one lab booking a notification or another screen asked to show
export function OpenedLabBookingSheet() {
  const { bookingId } = useLabBookingOpener();
  const booking = useLabBooking(bookingId);
  return (
    <LabBookingSheet
      booking={bookingId ? (booking.data ?? null) : null}
      onClose={closeLabBooking}
    />
  );
}

// a walk-in lab visit has no set time, only the last day to come in
function bookingWhen(booking: LabBooking) {
  return booking.walkIn
    ? `Walk in until ${new Date(booking.slotEnd).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' })}`
    : formatWhen(booking.slotStart);
}
