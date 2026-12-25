import { ActionButton } from '@/components/shared/action-button';
import { StatusPill } from '@/components/shared/status-pill';
import { Text } from '@/components/ui/text';
import { View } from 'react-native';
import { OrderedBy } from './ordered-by';
import { MEDICINES_SHOWN } from '../constants';
import type { ShoppingRequest } from '../types';
import { canReorderRequest, formatWhen, medicineLine, pastOrderWindow, plural } from '../utils';

type ClosedRequestCardProps = {
  request: ShoppingRequest;
  onOpen: () => void;
  onReorder: () => void;
};

export function ClosedRequestCard({ request, onOpen, onReorder }: ClosedRequestCardProps) {
  const expired = request.status === 'expired' || pastOrderWindow(request);
  const timedOut = request.status === 'closed';
  const reorder = canReorderRequest(request);
  const names = request.items.map(medicineLine);

  return (
    <View className="bg-card gap-3 rounded-2xl p-4">
      <View className="gap-1">
        <Text className="text-base leading-5.5 font-bold">
          {`${request.reference} · ${plural(request.items.length, 'medicine')}`}
        </Text>
        <OrderedBy startedBy={request.startedBy} />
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
            ? "These medicines are past their order window (1 month after they were prescribed or added), so they can't be ordered any more."
            : timedOut
              ? 'No pharmacy replied in time, so this request closed. Tap Reorder to send it again.'
              : 'This request was cancelled. Tap Reorder to send it again.'}
        </Text>
        {reorder ? (
          <View className="flex-row gap-2">
            <ActionButton size="md" label="Reorder" onPress={onReorder} className="flex-[3]" />
            <ActionButton
              size="md"
              variant="outline"
              label="View request"
              onPress={onOpen}
              className="flex-[2]"
            />
          </View>
        ) : (
          <ActionButton size="md" label="View request" onPress={onOpen} />
        )}
      </View>
    </View>
  );
}
