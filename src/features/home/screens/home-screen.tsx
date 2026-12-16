import { FadeIn } from '@/components/shared/fade-in';
import { BodyLayout } from '@/components/common/body-layout';
import { openMakeOrder } from '@/features/make-order/store';
import { ActionButton } from '@/components/shared/action-button';
import { EmptyState } from '@/components/shared/empty-state';
import { router } from 'expo-router';
import { CloudOff } from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';
import { AppointmentsSection } from '../components/appointments-section';
import { CareTeamStrip } from '../components/care-team-strip';
import { HealthTips } from '../components/health-tips';
import { HomeHeader } from '../components/home-header';
import { QuickActions } from '../components/quick-actions';
import { ReferralCard } from '../components/referral-card';
import { useHome } from '../hooks/use-home';
import { referralPath } from '../referral-path';
import { usePlanAllowance } from '@/api/membership';
import { PlanInviteBanner } from '@/features/doctor-plans/components/plan-invite-sheet';

type Usage = ReturnType<typeof usePlanAllowance>['usage'];

// what the plan still includes this month: GP and specialist consultations plus home visits
function visitsLeftBadge(usage: Usage) {
  if (!usage) return null;
  const gp = (usage.includedGpConsultations ?? 0) > 0;
  const specialist = (usage.includedSpecialistConsultations ?? 0) > 0;
  const home = (usage.includedInPersonVisits ?? 0) > 0;
  if (!gp && !specialist && !home) return null;
  const left =
    (gp
      ? Math.max(
          0,
          usage.remainingGpConsultations ??
            usage.includedGpConsultations - usage.usedGpConsultations
        )
      : 0) +
    (specialist ? (usage.remainingSpecialistConsultations ?? 0) : 0) +
    (home ? (usage.remainingInPersonVisits ?? 0) : 0);
  return `${left} visit${left === 1 ? '' : 's'} left`;
}

export function HomeScreen() {
  const home = useHome();
  const allowance = usePlanAllowance();
  const { dashboard } = home;

  return (
    <BodyLayout
      scrollView
      padding={false}
      tabBar
      fixedHeader
      className="gap-5"
      onRefresh={home.refresh}>
      <HomeHeader
        firstName={home.firstName}
        unreadCount={home.unreadCount}
        onBellPress={() => router.push('/notifications')}
      />
      <PlanInviteBanner />
      {home.loading ? (
        <View className="items-center py-24">
          <ActivityIndicator />
        </View>
      ) : home.failed ? (
        <EmptyState
          icon={CloudOff}
          title="Can't load your home"
          text="Check your connection and try again."
          action={<ActionButton size="md" label="Try again" onPress={home.refresh} />}
        />
      ) : null}
      {home.loading || home.failed ? null : (
        <>
          {home.referral.code ? (
            <FadeIn index={0}>
              <ReferralCard referral={home.referral} />
            </FadeIn>
          ) : null}
          <FadeIn index={1}>
            <QuickActions
              onBook={() => router.push('/book')}
              onRecords={() => router.navigate('/records')}
              onOrder={() => openMakeOrder()}
            />
          </FadeIn>
          <FadeIn index={2}>
            <CareTeamStrip members={dashboard.careTeam} />
          </FadeIn>
          {dashboard.readyNow.length ? (
            <FadeIn index={3}>
              <AppointmentsSection
                title="It's time — join your meeting"
                appointments={dashboard.readyNow}
                ready
              />
            </FadeIn>
          ) : null}
          <FadeIn index={4}>
            <AppointmentsSection
              title="Upcoming"
              appointments={dashboard.upcoming}
              referrals={dashboard.referrals ?? []}
              onBookReferral={(referral) => router.push(referralPath(referral) as never)}
              badge={visitsLeftBadge(allowance.usage)}
            />
          </FadeIn>
          <FadeIn index={5}>
            <HealthTips tips={dashboard.healthTips} />
          </FadeIn>
        </>
      )}
    </BodyLayout>
  );
}
