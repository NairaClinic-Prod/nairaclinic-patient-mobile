import { ActionButton } from '@/components/shared/action-button';
import { StatusPill } from '@/components/shared/status-pill';
import { Text } from '@/components/ui/text';
import { View } from 'react-native';
import { MEDICINES_SHOWN } from '../constants';
import type { ShoppingRequest } from '../types';
import { formatWhen, medicineLine, plural } from '../utils';

type ClosedRequestCardProps = { request: ShoppingRequest; onOpen: () => void };

export function ClosedRequestCard({ request, onOpen }: ClosedRequestCardProps) {
  const expired = request.status === 'expired';
  const timedOut = request.status === 'closed';
  const names = request.items.map(medicineLine);

  return (
    <View className="bg-card gap-3 rounded-2xl p-4">
      <View className="gap-1">
        <Text className="text-base leading-5.5 font-bold">
          {`${request.reference} · ${plural(request.items.length, 'medicine')}`}
        </Text>
        <Text className="text-muted-foreground text-xs">
          {`Requested ${formatWhen(request.createdAt)}`}
        </Text>
      </View>
      <StatusPill tone="inactive">{expired ? 'Expired' : timedOut ? 'Closed' : 'Cancelled'}</StatusPill>
      <Text className="text-[13px] leading-5">
        {`${names.slice(0, MEDICINES_SHOWN).join(' · ')}${names.length > MEDICINES_SHOWN ? ' …' : ''}`}
      </Text>
      <View className="border-border gap-3 border-t pt-3">
        <Text className="text-muted-foreground text-[13px] leading-5">
          {expired
            ? 'This prescription is past its one-month order window.'
            : timedOut
              ? 'No pharmacy replied in time, so this request closed. You can make a new order any time.'
              : 'You cancelled this request.'}
        </Text>
        <ActionButton size="md" label="View request" onPress={onOpen} />
      </View>
    </View>
  );
}
