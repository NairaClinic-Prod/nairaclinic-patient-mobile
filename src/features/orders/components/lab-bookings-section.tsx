import { bookingReceipt, cancelBooking, payBooking, useLabBooking } from '@/api/labs';
import { closeLabBooking, useLabBookingOpener } from '../ui-store';
import { useQueryClient } from '@tanstack/react-query';
import {
  addLabBookingToCalendar,
  connectGoogleCalendar,
  useCalendarConnections,
} from '@/api/calendar';
import { attempt } from '../actions';
import { goToMain } from '@/lib/navigation';
import { ButtonRow } from '@/components/shared/button-row';
import { ActionButton } from '@/components/shared/action-button';
import { Sheet } from '@/components/shared/sheet';
import { SectionHeader } from '@/components/shared/section-header';
import { SegmentedControl } from '@/components/shared/segmented-control';
import { StatusPill } from '@/components/shared/status-pill';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import {
  CalendarCheck,
  CalendarPlus,
  ExternalLink,
} from 'lucide-react-native';
import * as React from 'react';
import { Alert, Linking, View } from 'react-native';
import { BOOKING_STATUS, LABS_SHOWN } from '../constants';
import { LabBookingCard } from './lab-booking-card';
import type { LabBooking } from '../types';
import {
  formatNaira,
  formatWhen,
  isUpcomingLab,
  labCollectionText,
  labReleasedCount,
  labSourceText,
  labWhenText,
} from '../utils';

const EMPTY_TEXT =
  'Tests you book from a consultation appear here, with results once the laboratory releases them.';

type LabBookingsSectionProps = {
  bookings: LabBooking[];
  title?: string;
  action?: string;
  limit?: number;
  onViewAll?: () => void;
  // splits the list into "Upcoming & in progress" and "Results & history", with no heading
  tabs?: boolean;
};

export function LabBookingsSection({
  bookings,
  title = 'Lab tests',
  action = 'Book or view all',
  limit = LABS_SHOWN,
  onViewAll,
  tabs = false,
}: LabBookingsSectionProps) {
  const [open, setOpen] = React.useState<LabBooking | null>(null);
  const [tab, setTab] = React.useState<'upcoming' | 'history'>('upcoming');
  // An unpaid booking only stays useful while its slot (or walk-in window) is still ahead.
  const shown = bookings.filter(
    (booking) =>
      booking.status !== 'pending_payment' ||
      new Date(booking.walkIn ? booking.slotEnd : booking.slotStart).getTime() > Date.now()
  );
  const upcoming = shown.filter(isUpcomingLab);
  const history = shown.filter((booking) => !isUpcomingLab(booking));
  const list = (tabs ? (tab === 'upcoming' ? upcoming : history) : shown).slice(0, limit);
  const empty = tabs
    ? tab === 'upcoming'
      ? 'No upcoming lab bookings. Choose a package or order a test to book one.'
      : 'Finished and cancelled bookings appear here, with their results.'
    : EMPTY_TEXT;

  return (
    <View className="gap-3">
      {tabs ? (
        <SegmentedControl
          value={tab}
          onChange={setTab}
          options={[
            { value: 'upcoming', label: 'Upcoming & in progress', count: upcoming.length },
            { value: 'history', label: 'Results & history', count: history.length },
          ]}
        />
      ) : (
        <SectionHeaderInline title={title} action={action} onViewAll={onViewAll} />
      )}
      {list.length ? (
        <View className="gap-4">
          {list.map((booking) => (
            <LabBookingCard key={booking.id} booking={booking} onOpen={setOpen} />
          ))}
        </View>
      ) : (
        <View className="border-border rounded-2xl border border-dashed px-4 py-6">
          <Text className="text-muted-foreground text-center text-xs leading-4.5">{empty}</Text>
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

const WAT_DAY = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'Africa/Lagos',
});
const WAT_TIME = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'Africa/Lagos',
});

function Stat({
  label,
  value,
  sub,
  first,
}: {
  label: string;
  value: string;
  sub: string;
  first?: boolean;
}) {
  return (
    <View className={`border-border flex-1 gap-0.5 p-3 ${first ? '' : 'border-l'}`}>
      <Text className="text-muted-foreground text-[11px]">{label}</Text>
      <Text className="text-[13px] font-bold">{value}</Text>
      <Text className="text-muted-foreground text-[11px]">{sub}</Text>
    </View>
  );
}

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View className="border-border bg-card gap-2.5 rounded-2xl border p-4">
      <Text className="text-base font-extrabold">{title}</Text>
      {children}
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
  const [confirming, setConfirming] = React.useState(false);

  React.useEffect(() => {
    setConfirming(false);
  }, [booking?.id]);

  const packaged = Boolean(booking?.packageName && booking.isFullPackage);
  const released = booking ? labReleasedCount(booking) : 0;
  const hardCopy = booking?.resultDelivery === 'delivery';

  async function cancel() {
    if (!booking) return;
    setBusy(true);
    await attempt("Couldn't cancel the booking", () => cancelBooking(booking.id));
    setBusy(false);
    setConfirming(false);
    onClose();
  }

  const footer =
    booking && (booking.status === 'pending_payment' || booking.canCancel) ? (
      <View className="gap-3">
        {confirming ? (
          <Text className="text-[13px] leading-5">
            {`Cancel ${booking.reference}? ${
              booking.paid ? `${formatNaira(booking.totalKobo)} goes back to your NairaClinic wallet.` : ''
            }`}
          </Text>
        ) : null}
        <ButtonRow>
          {booking.status === 'pending_payment' && !confirming ? (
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
            confirming ? (
              <>
                <ActionButton
                  size="md"
                  variant="danger"
                  label="Yes, cancel booking"
                  disabled={busy}
                  onPress={cancel}
                />
                <ActionButton
                  size="md"
                  variant="outline"
                  label="Keep it"
                  onPress={() => setConfirming(false)}
                />
              </>
            ) : (
              <ActionButton
                size="md"
                variant="outline"
                label="Cancel booking"
                disabled={busy}
                onPress={() => setConfirming(true)}
              />
            )
          ) : null}
        </ButtonRow>
      </View>
    ) : undefined;

  return (
    <Sheet
      open={Boolean(booking)}
      onClose={onClose}
      showClose
      divided
      snapPoints={['92%']}
      eyebrow={booking ? `Orders / ${booking.reference}` : undefined}
      title="Your lab booking"
      subtitle="Your appointment, sample progress and results in one place."
      footer={footer}>
      {booking ? (
        <>
          <Card title={booking.labName}>
            <View className="flex-row items-start justify-between gap-3">
              <Text className="text-muted-foreground flex-1 text-[13px] leading-5">
                {`${booking.reference} · ${labSourceText(booking)}`}
              </Text>
              <StatusPill tone={BOOKING_STATUS[booking.status].tone}>
                {BOOKING_STATUS[booking.status].label}
              </StatusPill>
            </View>

            <View className="border-border bg-secondary/40 gap-1.5 rounded-xl border p-4">
              <Text className="text-lg font-extrabold">{labWhenText(booking)}</Text>
              <Text className="text-muted-foreground text-[13px]">
                {booking.collection === 'home' ? 'A collector comes to you' : 'Visit the laboratory'}
              </Text>
              <Text className="text-muted-foreground text-[13px] leading-5">
                {booking.collection === 'home'
                  ? booking.address || ''
                  : `${booking.branchName} · ${booking.address}`}
              </Text>
              {booking.contactName || booking.contactPhone ? (
                <Text className="text-muted-foreground text-[13px]">
                  {[booking.contactName, booking.contactPhone].filter(Boolean).join(' · ')}
                </Text>
              ) : null}
              {booking.collector ? (
                <Text className="text-muted-foreground text-[13px]">
                  {`Sample collector: ${booking.collector.name}`}
                </Text>
              ) : null}
            </View>

            {booking.sampleIssue ? (
              <View className="border-border rounded-xl border p-3">
                <Text className="text-[13px] leading-5">
                  {`The laboratory reported a sample issue: ${booking.sampleIssue}`}
                </Text>
              </View>
            ) : null}
            {booking.cancelReason ? (
              <Text className="text-muted-foreground text-[13px] leading-5">
                {`Cancelled: ${booking.cancelReason}`}
              </Text>
            ) : null}

            <View className="border-border flex-row overflow-hidden rounded-xl border">
              <Stat
                first
                label="Collection"
                value={labCollectionText(booking)}
                sub={booking.collection === 'home' ? 'At your address' : booking.branchName}
              />
              <Stat
                label="Results released"
                value={`${released} of ${booking.items.length}`}
                sub={booking.items.length === 1 ? 'test' : 'tests'}
              />
              <Stat
                label="Result copy"
                value={hardCopy ? 'Hard copy' : 'Soft copy'}
                sub={
                  hardCopy
                    ? booking.deliveryStatus === 'delivered'
                      ? 'Delivered'
                      : booking.deliveryStatus === 'dispatched'
                        ? 'On its way'
                        : 'Not sent yet'
                    : 'In the app'
                }
              />
            </View>
          </Card>

          <Card title="Your result files">
            {booking.results.length ? (
              <View className="border-border overflow-hidden rounded-xl border">
                {booking.results.map((result, index) => (
                  <View
                    key={result.id}
                    className={`border-border flex-row items-center gap-3 p-3 ${index > 0 ? 'border-t' : ''}`}>
                    <View className="min-w-0 flex-1">
                      <Text className="text-[13px] font-semibold">{result.fileName}</Text>
                      <Text className="text-muted-foreground text-xs leading-4.5">
                        {`${result.testNames.join(', ')} · Version ${result.version}${
                          result.releasedAt
                            ? ` · Released ${WAT_DAY.format(new Date(result.releasedAt))}`
                            : ''
                        }`}
                      </Text>
                    </View>
                    {result.url ? (
                      <ActionButton
                        variant="outline"
                        label="View file"
                        icon={ExternalLink}
                        onPress={() => Linking.openURL(result.url as string)}
                      />
                    ) : null}
                  </View>
                ))}
              </View>
            ) : (
              <Text className="text-muted-foreground border-border rounded-xl border border-dashed px-4 py-5 text-center text-[13px] leading-5">
                {booking.status === 'cancelled'
                  ? 'This booking was cancelled.'
                  : 'Results appear here once the laboratory reviews and releases them.'}
              </Text>
            )}
            {booking.results.length ? (
              <View className="flex-row">
                <ActionButton
                  size="md"
                  label="Review results in health records"
                  onPress={() => {
                    onClose();
                    goToMain('/records');
                  }}
                />
              </View>
            ) : null}
          </Card>

          <View className="gap-3">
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
            <CalendarAction booking={booking} />
          </View>

          {booking.history.length ? (
            <Card title="Booking progress">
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
                    <Text className="text-muted-foreground text-xs">
                      {`${WAT_DAY.format(new Date(entry.at))}, ${WAT_TIME.format(new Date(entry.at))} WAT`}
                    </Text>
                    {entry.detail ? (
                      <Text className="text-muted-foreground mt-1 text-xs leading-4.5">
                        {entry.detail}
                      </Text>
                    ) : null}
                  </View>
                </View>
              ))}
            </Card>
          ) : null}

          <Card title={booking.labName}>
            {packaged ? (
              <Line label={booking.packageName ?? 'Package'} value={formatNaira(booking.testsKobo)} />
            ) : null}
            {booking.items.map((item) => (
              <Line
                key={item.id}
                label={item.name}
                value={packaged ? 'Included' : formatNaira(item.priceKobo)}
              />
            ))}
            {booking.homeFeeKobo ? (
              <Line label="Home collection" value={formatNaira(booking.homeFeeKobo)} />
            ) : null}
            {booking.deliveryFeeKobo ? (
              <Line label="Hard-copy delivery" value={formatNaira(booking.deliveryFeeKobo)} />
            ) : null}
            <Line label="Service fee" value={formatNaira(booking.serviceFeeKobo)} />
            <View className="border-border mt-1 flex-row items-baseline justify-between gap-4 border-t pt-3">
              <Text className="font-bold">Booking total</Text>
              <Text className="text-2xl font-extrabold">{formatNaira(booking.totalKobo)}</Text>
            </View>
            <Text className="text-muted-foreground text-xs leading-4.5">
              Your total includes only the selected tests and the listed fees.
            </Text>
          </Card>

          <Card title="Payment summary">
            <Line
              label={
                booking.refundStatus ? 'Refunded to wallet' : booking.paid ? 'Paid' : 'Amount due'
              }
              value={formatNaira(booking.totalKobo)}
            />
            {booking.refundStatus ? <Line label="Refund" value={booking.refundStatus} /> : null}
          </Card>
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
