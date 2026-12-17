import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Check } from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';
import type { OrderKind } from '../types';

type SentStepProps = {
  kind: OrderKind;
  mode: 'all' | 'ask' | 'order' | 'booked' | 'confirming' | 'none';
  name: string | null;
  reference: string;
};

export function SentStep({ kind, mode, name, reference }: SentStepProps) {
  const lab = kind === 'lab';
  const who = lab ? 'laboratories' : 'pharmacies';
  const title =
    mode === 'confirming'
      ? 'Confirming your booking'
      : mode === 'booked'
        ? 'Booking confirmed'
        : mode === 'order'
          ? lab
            ? 'Booking requested'
            : 'Order placed'
          : 'Request sent';
  const text =
    mode === 'confirming'
      ? 'Your payment is being confirmed. This usually takes a few seconds.'
      : mode === 'booked'
        ? `${name ?? 'The laboratory'} has your booking. We'll remind you before it's time, and your results appear on your record.`
        : mode === 'none'
          ? `No laboratory near you lists ${name ?? 'these tests'} yet, so we sent your request to the laboratories around you. They'll reply with their price for each test.`
          : mode === 'all'
          ? `Sent to every nearby ${who === 'pharmacies' ? 'pharmacy' : 'laboratory'} around you. The first one to accept takes your request and sends its price.`
          : mode === 'ask'
            ? `${name ?? 'The pharmacy'} will send you an itemised price.`
            : lab
              ? `${name ?? 'The laboratory'} will confirm your booking and send you a time.`
              : `${name ?? 'The pharmacy'} will accept or reject your order. If it rejects, you are refunded in full.`;

  return (
    <View className="items-center gap-3 pt-6 pb-2">
      <View className="size-16 items-center justify-center rounded-full bg-primary">
        {mode === 'confirming' ? (
          <ActivityIndicator size={28} color="#ffffff" />
        ) : (
          <Icon as={Check} strokeWidth={2.5} className="size-8 text-primary-foreground" />
        )}
      </View>
      <Text className="text-[22px] font-extrabold tracking-tight">{title}</Text>
      <Text className="max-w-xs text-center text-[13px] leading-5 text-muted-foreground">
        {`${text}${mode === 'order' || mode === 'booked' || mode === 'confirming' ? '' : ' You only pay once you accept the price.'}`}
      </Text>
      {reference ? <Text className="text-xs text-muted-foreground">{reference}</Text> : null}
    </View>
  );
}
