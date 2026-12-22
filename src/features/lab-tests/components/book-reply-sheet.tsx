import type { LabOption, PriceReply } from '@/api/labs';
import { ActionButton } from '@/components/shared/action-button';
import { Sheet } from '@/components/shared/sheet';
import { Text } from '@/components/ui/text';
import {
  LabCheckoutStep,
  useLabCheckout,
} from '@/features/make-order/steps/lab-checkout';
import { EMPTY_LOCATION } from '@/features/make-order/types';
import { attempt } from '@/features/orders/actions';
import * as React from 'react';
import { Alert, View } from 'react-native';

// A laboratory replied with a price. The patient chooses a time and pays; the price is the one it quoted.
// Inventory bookings carry catalogue test ids on their lines instead of a response id.
const optionOf = (reply: PriceReply, tests: string[]): LabOption => {
  const [labName, branchName = ''] = reply.lab.split(' · ');
  const lineKey = (name: string) =>
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  return {
    id: reply.branchId,
    labName: labName ?? reply.lab,
    branchName,
    address: '',
    distanceKm: null,
    labVisits: true,
    homeCollection: reply.homeCollection,
    homeFeeKobo: 0,
    homeAreas: [],
    turnaroundHours: 0,
    matched: tests.map((requested) => {
      const line = reply.lines.find((l) => lineKey(l.name) === lineKey(requested));
      return {
        requested,
        priceKobo: line?.priceKobo ?? null,
        testId: line?.testId ?? null,
      };
    }),
    matchedCount: tests.length,
    subtotalKobo: reply.totalKobo,
    discountPercent: 0,
    serviceFeeKobo: 0,
  };
};

export function BookReplySheet({
  reply,
  tests,
  collection,
  onClose,
}: {
  reply: PriceReply | null;
  tests: string[];
  collection: 'lab_visit' | 'home';
  onClose: () => void;
}) {
  const lab = React.useMemo(() => (reply ? optionOf(reply, tests) : null), [reply, tests]);
  const checkout = useLabCheckout({
    lab,
    collection,
    location: EMPTY_LOCATION,
    // inventory bookings carry an empty id: price by branch and tests, not by response
    responseId: reply?.id || undefined,
  });

  async function pay(paymentMethodId?: string) {
    const result = await attempt("Couldn't place the booking", () =>
      checkout.submit(undefined, paymentMethodId)
    );
    if (!result) return;
    if (!result.outcome.paid) {
      Alert.alert('Payment not confirmed', result.outcome.message);
      return;
    }
    onClose();
    Alert.alert('Booking confirmed', `${lab?.labName ?? 'The laboratory'} has your booking.`);
  }

  return (
    <>
      <Sheet
        open={Boolean(reply)}
        onClose={onClose}
        showClose
        hideFooterWithKeyboard
        divided
        snapPoints={['94%']}
        eyebrow="Lab tests"
        title="Book this lab."
        subtitle="Choose a time and how you want your results."
        footer={
          <View className="gap-3">
            {checkout.problems.length && checkout.priced ? (
              <Text className="text-muted-foreground text-xs">{`Still needed: ${checkout.problems.join(', ')}.`}</Text>
            ) : null}
            <ActionButton
              size="md"
              label={checkout.busy ? 'Paying…' : checkout.pay.action}
              disabled={checkout.busy || checkout.problems.length > 0 || !checkout.priced || checkout.pay.payment.loading}
              onPress={() => pay(checkout.pay.payment.paymentMethodId)}
            />
          </View>
        }>
        {reply ? <LabCheckoutStep checkout={checkout} /> : null}
      </Sheet>
    </>
  );
}
