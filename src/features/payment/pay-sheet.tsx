import { ActionButton } from '@/components/shared/action-button';
import { Sheet } from '@/components/shared/sheet';
import { Text } from '@/components/ui/text';
import { PaymentOptions, usePayment } from '@/features/booking/components/payment-options';
import type { PayChoice } from '@/features/booking/types';
import { cn } from '@/lib/utils';
import * as React from 'react';
import { View } from 'react-native';

export type PayLine = {
  label: string;
  kobo: number;
  // a discount shows as a minus in green; muted lines are side notes
  tone?: 'discount' | 'muted';
};

type PaySheetProps = {
  open: boolean;
  // Back and closing both return to the sheet this one opened from
  onBack: () => void;
  title?: string;
  subtitle?: string;
  // e.g. "2 medicines · 1 pharmacy"
  summary?: string;
  totalKobo: number | null;
  lines: PayLine[];
  busy?: boolean;
  error?: string | null;
  // what to say on the pay button before the amount, e.g. "Pay"
  actionVerb?: string;
  // the saved card id when the patient chose their card; the server takes the wallet first either way
  onPay: (paymentMethodId?: string) => void;
  notice?: React.ReactNode;
};

const NAIRA = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const formatNaira = (kobo: number) => NAIRA.format(kobo / 100);

// The one payment step for every order, opened by the order sheet's own Continue once the pharmacy or lab is chosen.
export function PaySheet({
  open,
  onBack,
  title = 'Pay for your order.',
  subtitle = 'Check the total, choose how to pay, then pay.',
  summary,
  totalKobo,
  lines,
  busy = false,
  error,
  actionVerb = 'Pay',
  onPay,
  notice,
}: PaySheetProps) {
  const pay = usePayChoice(totalKobo, actionVerb);
  const { payment, setPicked, ready, action } = pay;

  React.useEffect(() => {
    if (open) setPicked(null);
  }, [open, setPicked]);

  return (
    <Sheet
      open={open}
      onClose={onBack}
      showClose
      divided
      snapPoints={['92%']}
      eyebrow="Payment"
      title={title}
      subtitle={subtitle}
      footer={
        <View className="gap-2">
          {error ? <Text className="text-destructive text-[13px]">{error}</Text> : null}
          <View className="flex-row gap-2">
            <ActionButton
              size="md"
              variant="outline"
              label="Back"
              className="flex-1"
              disabled={busy}
              onPress={onBack}
            />
            <ActionButton
              size="md"
              label={busy ? 'Paying…' : action}
              className="flex-[2]"
              disabled={busy || !ready || payment.loading}
              onPress={() => onPay(payment.paymentMethodId)}
            />
          </View>
        </View>
      }>
      <View className="gap-4 pb-4">
        <View className="border-primary/15 bg-secondary/40 gap-1 rounded-2xl border px-5 py-4">
          <Text className="text-muted-foreground text-xs font-medium tracking-[2px] uppercase">
            You pay
          </Text>
          <Text className="text-4xl font-extrabold">{totalKobo !== null ? formatNaira(totalKobo) : '—'}</Text>
          {summary ? <Text className="text-muted-foreground text-[13px]">{summary}</Text> : null}
        </View>

        <PaymentOptions payment={payment} onChoice={setPicked} />

        <View className="gap-2">
          <PayBreakdown lines={lines} totalKobo={totalKobo}>
            <WalletRows pay={pay} />
          </PayBreakdown>
          {notice}
        </View>
      </View>
    </Sheet>
  );
}

// how the patient pays: the wallet goes first, the chosen card or Paystack pays the rest
export function usePayChoice(totalKobo: number | null, actionVerb = 'Pay') {
  const [picked, setPicked] = React.useState<PayChoice | null>(null);
  const payment = usePayment(totalKobo === null ? null : totalKobo / 100, picked);
  const ready = totalKobo !== null;
  const fromWalletKobo = ready ? Math.min(payment.balanceNgn * 100, totalKobo) : 0;
  const chargedKobo = ready ? (payment.choice === 'wallet' ? 0 : Math.max(0, totalKobo - fromWalletKobo)) : 0;
  const action = !ready
    ? actionVerb
    : payment.choice === 'wallet' || chargedKobo === 0
      ? `${actionVerb} ${formatNaira(totalKobo)} from wallet`
      : payment.choice === 'card'
        ? `${actionVerb} ${formatNaira(chargedKobo)} with card`
        : `${actionVerb} ${formatNaira(chargedKobo)} with Paystack`;
  return { payment, setPicked, ready, fromWalletKobo, chargedKobo, action };
}

export type PayChoiceState = ReturnType<typeof usePayChoice>;

// the payment methods, for checkouts that take payment on the same page
export function PayMethods({ pay }: { pay: PayChoiceState }) {
  return <PaymentOptions payment={pay.payment} onChoice={pay.setPicked} />;
}

// under the total: what the wallet covers and what the card or Paystack is charged
export function WalletRows({ pay }: { pay: PayChoiceState }) {
  if (!pay.ready || pay.fromWalletKobo <= 0) return null;
  return (
    <>
      <View className="flex-row items-baseline justify-between gap-3">
        <Text className="text-muted-foreground text-[13px]">From your wallet and coins</Text>
        <Text className="text-muted-foreground text-[13px] font-semibold">{`−${formatNaira(pay.fromWalletKobo)}`}</Text>
      </View>
      {pay.chargedKobo > 0 ? (
        <View className="flex-row items-baseline justify-between gap-3">
          <Text className="text-[13px] font-bold">
            {pay.payment.choice === 'card' ? 'Charged to your card' : 'Paid on Paystack'}
          </Text>
          <Text className="text-[13px] font-bold">{formatNaira(pay.chargedKobo)}</Text>
        </View>
      ) : null}
    </>
  );
}

// the breakdown every order shows, the pharmacy and the lab alike: each line, then the total; extra rows go after the total
export function PayBreakdown({
  lines,
  totalKobo,
  children,
}: {
  lines: PayLine[];
  totalKobo: number | null;
  children?: React.ReactNode;
}) {
  return (
    <>
      <Text className="text-[15px] font-bold">Breakdown</Text>
      <View className="border-border gap-2.5 rounded-2xl border p-4">
        {lines.map((line, index) => (
          <View key={`${line.label}:${index}`} className="flex-row items-baseline justify-between gap-3">
            <Text
              className={cn(
                'flex-1 text-[13px]',
                line.tone === 'discount'
                  ? 'text-success'
                  : line.tone === 'muted'
                    ? 'text-muted-foreground text-xs'
                    : 'text-muted-foreground'
              )}>
              {line.label}
            </Text>
            <Text
              className={cn(
                'text-[13px] font-semibold',
                line.tone === 'discount' && 'text-success',
                line.tone === 'muted' && 'text-muted-foreground text-xs'
              )}>
              {`${line.tone === 'discount' ? '−' : ''}${formatNaira(Math.abs(line.kobo))}`}
            </Text>
          </View>
        ))}
        <View className="border-border flex-row items-baseline justify-between gap-3 border-t pt-3">
          <Text className="text-base font-bold">Total</Text>
          <Text className="text-base font-bold">{totalKobo !== null ? formatNaira(totalKobo) : '—'}</Text>
        </View>
        {children}
      </View>
    </>
  );
}
