import { SectionHeader } from '@/components/shared/section-header';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { SCREEN_PADDING_X } from '@/constants/ui';
import { CalendarDays } from 'lucide-react-native';
import { View } from 'react-native';
import type { DashboardAppointment, DashboardReferral } from '../types';
import { openConsultation } from '@/features/consultations/ui-store';
import { AppointmentRow } from './appointment-row';
import { ReferralRow } from './referral-row';

type AppointmentsSectionProps = {
  title: string;
  appointments: DashboardAppointment[];
  ready?: boolean;
  onSeeAll?: () => void;
  onOpen?: (appointment: DashboardAppointment) => void;
  onBook?: () => void;
  // e.g. "3 visits left" from the patient's plan
  badge?: string | null;
  // referrals from a doctor that are not booked yet
  referrals?: DashboardReferral[];
  onBookReferral?: (referral: DashboardReferral) => void;
};

export function AppointmentsSection({
  title,
  appointments,
  ready = false,
  onSeeAll,
  onOpen = (appointment) => openConsultation(appointment.id),
  onBook,
  badge,
  referrals = [],
  onBookReferral,
}: AppointmentsSectionProps) {
  return (
    <View className="gap-3">
      <SectionHeader
        title={
          appointments.length + referrals.length
            ? `${title} · ${appointments.length + referrals.length}`
            : title
        }
        action="See all"
        onActionPress={onSeeAll}
      />
      {badge ? (
        <View className="-mt-1 flex-row" style={{ paddingHorizontal: SCREEN_PADDING_X }}>
          <View className="rounded-full bg-secondary px-2.5 py-1">
            <Text className="text-xs font-medium text-primary">{badge}</Text>
          </View>
        </View>
      ) : null}
      <View
        className="overflow-hidden rounded-2xl bg-card"
        style={{ marginHorizontal: SCREEN_PADDING_X }}>
        {appointments.length || referrals.length ? (
          <>
            {referrals.map((referral, index) => (
              <ReferralRow
                key={referral.id}
                referral={referral}
                last={!appointments.length && index === referrals.length - 1}
                onBook={() => onBookReferral?.(referral)}
              />
            ))}
            {appointments.map((appointment, index) => (
            <AppointmentRow
              key={appointment.id}
              appointment={appointment}
              ready={ready}
              last={index === appointments.length - 1}
              onPress={() => onOpen?.(appointment)}
            />
            ))}
          </>
        ) : (
          <View className="items-center gap-2.5 p-5">
            <View className="size-10 items-center justify-center rounded-full bg-secondary">
              <Icon as={CalendarDays} className="size-4 text-primary" />
            </View>
            <Text className="text-xs text-muted-foreground">No upcoming consultations.</Text>
            <Button variant="default" size="sm" className="rounded-xl" onPress={onBook}>
              <Text className="text-xs">Book a doctor</Text>
            </Button>
          </View>
        )}
      </View>
    </View>
  );
}
