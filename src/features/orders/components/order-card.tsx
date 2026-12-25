import { ActionButton } from '@/components/shared/action-button';
import { StatusPill } from '@/components/shared/status-pill';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Lock, MapPin, Pill, Truck } from 'lucide-react-native';
import { View } from 'react-native';
import { OrderedBy } from './ordered-by';
import type { PharmacyOrder } from '../types';
import {
  canReorderOrder,
  formatWhen,
  orderStatusLabel,
  orderTone,
  paymentLabel,
  primaryLabel,
  statusLine,
} from '../utils';

type OrderCardProps = {
  order: PharmacyOrder;
  onOpen: () => void;
  onCancel: () => void;
  onReorder: () => void;
};

export function OrderCard({ order, onOpen, onCancel, onReorder }: OrderCardProps) {
  const reorder = canReorderOrder(order);
  const place = [order.deliveryArea, order.pharmacyState].filter(Boolean).join(', ');

  return (
    <View className="bg-card gap-3 rounded-2xl p-4">
      <View className="flex-row gap-3">
        {/* <View className="bg-secondary size-10 items-center justify-center rounded-full">
          <Icon as={Pill} className="text-primary size-5" />
        </View> */}
        <View className="min-w-0 flex-1 gap-1.5">
          <StatusPill tone={orderTone(order.status)}>{orderStatusLabel(order)}</StatusPill>
          <Text className="text-[15px] leading-5 font-bold">
            {order.items.map((item) => item.name).join(', ')}
          </Text>
          <OrderedBy by={order.orderedBy} startedBy={order.startedBy} />
          <Text className="text-[13px]">{statusLine(order)}</Text>
          <Text className="text-muted-foreground text-xs leading-4.5">
            {`${order.reference} · ${order.pharmacyName} · ${formatWhen(order.createdAt)}`}
          </Text>
        </View>
      </View>
      <View className="flex-row flex-wrap gap-x-4 gap-y-1.5">
        {place ? (
          <View className="flex-row items-center gap-1.5">
            <Icon as={MapPin} className="text-muted-foreground size-3.5" />
            <Text className="text-muted-foreground text-xs">{place}</Text>
          </View>
        ) : null}
        <View className="flex-row items-center gap-1.5">
          <Icon as={Truck} className="text-muted-foreground size-3.5" />
          <Text className="text-muted-foreground text-xs">
            {order.fulfilment === 'delivery' ? 'Home delivery' : 'Pick up'}
          </Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          <Icon as={Lock} className="text-muted-foreground size-3.5" />
          <Text className="text-muted-foreground text-xs">{paymentLabel(order)}</Text>
        </View>
      </View>
      {reorder ? (
        <View className="flex-row gap-2">
          <ActionButton size="md" label="Reorder" onPress={onReorder} className="flex-[3]" />
          <ActionButton
            size="md"
            label="View order"
            variant="outline"
            onPress={onOpen}
            className="flex-[2]"
          />
        </View>
      ) : (
      <View className="flex-row gap-2">
        <ActionButton size="md" label={primaryLabel(order)} onPress={onOpen} className="flex-[3]" />
        {order.cancellable ? (
          <ActionButton
            size="md"
            label="Cancel request"
            variant="outline"
            onPress={onCancel}
            className="flex-[2]"
          />
        ) : null}
      </View>
      )}
    </View>
  );
}
