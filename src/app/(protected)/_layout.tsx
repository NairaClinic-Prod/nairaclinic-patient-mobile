import { ConsultationSheet } from '@/features/consultations/components/consultation-sheet';
import { WhyNotOrderSheet } from '@/features/care-plan/components/why-not-order-sheet';
import { OpenedLabBookingSheet } from '@/features/orders/components/lab-bookings-section';
import { ExternalRecordSheet } from '@/features/care-plan/components/external-record-sheet';
import { PlanInviteHost } from '@/features/doctor-plans/components/plan-invite-sheet';
import { LinkHost } from '@/features/links/components/link-host';
import { WantedHost } from '@/features/links/components/wanted-host';
import { PushHost } from '@/features/notifications/components/push-host';
import { MakeOrderSheet } from '@/features/make-order/components/make-order-sheet';
import { useSession } from '@/lib/auth/session';
import { Redirect, Stack } from 'expo-router';

export const unstable_settings = { initialRouteName: '(entry)' };

export default function ProtectedLayout() {
  const { status } = useSession();

  // Second line of defence behind the root guard: nothing in here renders without a session.
  if (status !== 'signedIn' && status !== 'locked') return <Redirect href="/auth/login" />;

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          freezeOnBlur: true,
          gestureEnabled: true,
          fullScreenGestureEnabled: true,
        }}>
        <Stack.Screen
          name="call/[id]"
          options={{
            presentation: 'fullScreenModal',
            animation: 'fade',
            gestureEnabled: false,
            fullScreenGestureEnabled: false,
            freezeOnBlur: false,
          }}
        />
      </Stack>
      <MakeOrderSheet />
      <ExternalRecordSheet />
      <ConsultationSheet />
      <OpenedLabBookingSheet />
      <WhyNotOrderSheet />
      <PlanInviteHost />
      <PushHost />
      <LinkHost />
      <WantedHost />
    </>
  );
}
