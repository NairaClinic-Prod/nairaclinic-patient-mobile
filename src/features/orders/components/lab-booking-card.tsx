import { ActionButton } from '@/components/shared/action-button';
import { StatusPill } from '@/components/shared/status-pill';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { CalendarDays } from 'lucide-react-native';
import { View } from 'react-native';
import { BOOKING_STATUS } from '../constants';
import type { LabBooking } from '../types';
import { OrderedBy } from './ordered-by';
import {
  formatNaira,
  labCollectionText,
  labReleasedCount,
  labSourceText,
  labWhenText,
} from '../utils';

// a lab booking in every list: lab, tests, when, results, price and the two ways in, like the website
export function LabBookingCard({
  booking,
  onOpen,
}: {
  booking: LabBooking;
  onOpen: (booking: LabBooking) => void;
}) {
  const released = labReleasedCount(booking);
  const status = BOOKING_STATUS[booking.status];
  return (
    <View className="gap-4 rounded-3xl border border-border bg-card p-5">
      <View className="flex-row items-start justify-between gap-3">
        <View className="min-w-0 flex-1 gap-1">
          <Text className="text-xl leading-6 font-extrabold tracking-tight">
            {booking.labName}
          </Text>
          <OrderedBy by={booking.orderedBy} startedBy={booking.startedBy} />
          <Text className="text-[13px] leading-5 text-muted-foreground">
            {`${booking.reference} · ${labSourceText(booking)}`}
          </Text>
        </View>
        <StatusPill tone={status.tone}>{status.label}</StatusPill>
      </View>
      <Text className="text-[15px] leading-6 text-foreground/80">
        {booking.items.map((item) => item.name).join(' · ')}
      </Text>
      <View className="flex-row flex-wrap items-center gap-x-4 gap-y-1">
        <View className="flex-row items-center gap-2">
          <Icon as={CalendarDays} className="size-4 text-muted-foreground" />
          <Text className="text-[13px] text-muted-foreground">{labWhenText(booking)}</Text>
        </View>
        <Text className="text-[13px] text-muted-foreground">{labCollectionText(booking)}</Text>
      </View>
      {released > 0 ? (
        <Text className="text-[13px] leading-5 text-muted-foreground">
          <Text className="text-[13px] font-bold">
            {`${released} of ${booking.items.length} test result${booking.items.length === 1 ? '' : 's'} released.`}
          </Text>
          {' Review your files in Health records.'}
        </Text>
      ) : null}
      <View className="flex-row items-center justify-between gap-3 border-t border-border pt-4">
        <Text className="text-xl font-extrabold">{booking.orderedBy ? '' : formatNaira(booking.totalKobo)}</Text>
        <View className="flex-row gap-2">
          {booking.results.length ? (
            <ActionButton
              size="md"
              variant="outline"
              label="View results"
              onPress={() => onOpen(booking)}
            />
          ) : null}
          <ActionButton size="md" label="View booking" onPress={() => onOpen(booking)} />
        </View>
      </View>
    </View>
  );
}
