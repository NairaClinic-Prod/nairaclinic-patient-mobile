import { PAYMENT_ENDPOINTS, pay } from '@/api/payments';
import { doctorPlanKeys, usePlanInvites, type PlanInvite } from '@/api/doctor-plans';
import { ActionButton } from '@/components/shared/action-button';
import { PressableScale } from '@/components/shared/pressable-scale';
import { Sheet } from '@/components/shared/sheet';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { formatNaira } from '@/features/orders/utils';
import { PaySheet } from '@/features/payment/pay-sheet';
import { createStore } from '@/lib/store';
import { useQueryClient } from '@tanstack/react-query';
import { HeartPulse } from 'lucide-react-native';
import * as React from 'react';
import { Alert, View } from 'react-native';

const store = createStore({ openId: null as string | null, seen: [] as string[] });

const total = (invite: PlanInvite) => invite.plan.priceKobo + invite.plan.serviceFeeKobo;
const visitLabel = (row: PlanInvite['plan']['included'][number]) =>
  `${row.durationMins} min ${row.type === 'in_person' ? 'in-person visit' : 'video call'}`;

export const openPlanInvite = (id: string) => store.set((state) => ({ ...state, openId: id }));

// Pays an invited plan: the wallet goes first on the server, a card or Paystack covers the rest.
export function usePayInvite() {
  const client = useQueryClient();
  const [busy, setBusy] = React.useState(false);

  async function payInvite(invite: PlanInvite, paymentMethodId?: string) {
    setBusy(true);
    try {
      const outcome = await pay({
        endpoint: PAYMENT_ENDPOINTS.doctorPlan(invite.plan.id),
        body: paymentMethodId ? { paymentMethodId } : undefined,
        unconfirmed:
          "We couldn't confirm your payment. If you were charged, your plan will appear shortly.",
      });
      await client.invalidateQueries({ queryKey: doctorPlanKeys.all });
      if (!outcome.paid) {
        Alert.alert('Payment not confirmed', outcome.message);
        return false;
      }
      Alert.alert(
        'Plan started',
        `Your ${invite.plan.name} plan with ${invite.doctor.name} is active.`
      );
      return true;
    } catch (error) {
      Alert.alert(
        "Couldn't start the payment",
        error instanceof Error ? error.message : 'Check your connection and try again.'
      );
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { payInvite, busy };
}

// The popup for a plan a doctor added the patient to. It opens once a session; the banner stays until the plan is paid.
export function PlanInviteHost() {
  const invites = usePlanInvites();
  const { openId, seen } = store.useValue();
  const { payInvite, busy } = usePayInvite();
  const [paying, setPaying] = React.useState(false);

  const list = invites.data ?? [];
  const unseen = list.find((invite) => !seen.includes(invite.id));
  React.useEffect(() => {
    if (unseen && !openId) store.set((state) => ({ ...state, openId: unseen.id }));
  }, [unseen, openId]);

  const invite = list.find((item) => item.id === openId) ?? null;
  const close = () => {
    setPaying(false);
    store.set((state) => ({
      openId: null,
      seen: openId && !state.seen.includes(openId) ? [...state.seen, openId] : state.seen,
    }));
  };

  return (
    <>
      <Sheet
        open={Boolean(invite) && !paying}
        onClose={close}
        title={invite ? `${invite.doctor.name} added you to their plan` : 'Doctor plan'}
        subtitle={
          invite ? `Pay the subscription fee to start the ${invite.plan.name} plan.` : undefined
        }
        footer={
          <View className="gap-2">
            <ActionButton
              size="md"
              label={invite ? `Pay ${formatNaira(total(invite))}` : 'Pay'}
              disabled={busy}
              onPress={() => setPaying(true)}
            />
            <ActionButton size="md" variant="outline" label="Later" onPress={close} />
          </View>
        }>
        {invite ? (
          <View className="gap-2 rounded-2xl bg-muted p-4">
            {invite.plan.included.map((row) => (
              <View
                key={`${row.type}-${row.durationMins}`}
                className="flex-row justify-between gap-3">
                <Text className="text-[13px] text-muted-foreground">{visitLabel(row)}</Text>
                <Text className="text-[13px] font-semibold">{`× ${row.count} a month`}</Text>
              </View>
            ))}
            <View className="flex-row justify-between gap-3 border-t border-border pt-2">
              <Text className="flex-1 text-xs text-muted-foreground">
                {`${formatNaira(invite.plan.priceKobo)} plan + ${formatNaira(invite.plan.serviceFeeKobo)} service fee`}
              </Text>
              <Text className="text-[13px] font-bold">{formatNaira(total(invite))}</Text>
            </View>
          </View>
        ) : null}
      </Sheet>
      <PaySheet
        open={Boolean(invite) && paying}
        onBack={() => setPaying(false)}
        title="Pay for your plan."
        subtitle="Check the total, choose how to pay, then pay."
        summary={invite ? `${invite.plan.name} · ${invite.doctor.name}` : undefined}
        totalKobo={invite ? total(invite) : null}
        lines={
          invite
            ? [
                { label: invite.plan.name, kobo: invite.plan.priceKobo },
                { label: 'Service fee', kobo: invite.plan.serviceFeeKobo },
              ]
            : []
        }
        busy={busy}
        onPay={(paymentMethodId) => {
          if (!invite) return;
          void payInvite(invite, paymentMethodId).then((paid) => {
            if (paid) close();
          });
        }}
      />
    </>
  );
}

// Pinned at the top of the home screen and the plans page until the plan is paid.
export function PlanInviteBanner({ flush = false }: { flush?: boolean }) {
  const invites = usePlanInvites();
  const list = invites.data ?? [];
  const first = list[0];
  if (!first) return null;
  return (
    <PressableScale
      scaleTo={0.99}
      role="button"
      onPress={() => openPlanInvite(first.id)}
      className={`flex-row items-center gap-3 rounded-2xl bg-warning-soft px-4 py-3 ${flush ? '' : 'mx-4'}`}>
      <Icon as={HeartPulse} className="size-5 text-warning" />
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="text-[13px] font-semibold text-warning" numberOfLines={2}>
          {`${first.doctor.name} added you to their ${first.plan.name} plan.`}
        </Text>
        <Text className="text-xs text-warning">
          {`Pay ${formatNaira(total(first))} to start it${list.length > 1 ? ` (${list.length - 1} more waiting)` : ''}.`}
        </Text>
      </View>
      <Text className="text-[13px] font-bold text-warning">Pay now</Text>
    </PressableScale>
  );
}
