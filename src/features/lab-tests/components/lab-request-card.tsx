import type { PriceRequest } from '@/api/labs';
import { ActionButton } from '@/components/shared/action-button';
import { StatusPill } from '@/components/shared/status-pill';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { OrderedBy } from '@/features/orders/components/ordered-by';
import { MEDICINES_SHOWN } from '@/features/orders/constants';
import { formatDay, formatWhen, plural } from '@/features/orders/utils';
import { labRequestStatus } from '../request-status';
import { Building2, ChevronDown, FlaskConical, House, Lock } from 'lucide-react-native';
import * as React from 'react';
import { Pressable, View } from 'react-native';

// a lab price request still waiting for, or holding, replies
export const isLiveLabRequest = (request: PriceRequest) =>
  ['open', 'responded'].includes(request.status);

// a lab price request in the orders list, drawn like an open medicine request
export function LabRequestCard({
  request,
  onOpen,
  onCancel,
}: {
  request: PriceRequest;
  onOpen: () => void;
  onCancel: () => void;
}) {
  const [expanded, setExpanded] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);
  const replies = request.replies.length;
  const status = labRequestStatus(request);
  const shown = expanded ? request.tests : request.tests.slice(0, MEDICINES_SHOWN);
  const note = replies
    ? `${replies === 1 ? 'A laboratory' : `${replies} laboratories`} replied · choose one`
    : request.noLabsAround
      ? `No laboratory around ${request.area} replied.`
      : request.widenedAt
        ? `We searched wider than ${request.area}. Replies until ${formatDay(request.expiresAt)}.`
        : `Laboratories near ${request.area} are checking their prices. Replies until ${formatDay(request.expiresAt)}.`;

  return (
    <View className="bg-card gap-3 rounded-2xl p-4">
      <View className="gap-1">
        <Text className="text-base leading-5.5 font-bold">
          {`${request.reference} · ${plural(request.tests.length, 'test')}`}
        </Text>
        <OrderedBy startedBy={request.startedBy} />
        {request.createdAt ? (
          <Text className="text-muted-foreground text-xs">{`Requested ${formatWhen(request.createdAt)}`}</Text>
        ) : null}
      </View>
      <StatusPill tone={status.tone}>{status.text}</StatusPill>
      <View className="gap-1.5">
        <Text className="text-[13px] leading-5">
          {`${shown.join(' · ')}${!expanded && request.tests.length > MEDICINES_SHOWN ? ' …' : ''}`}
        </Text>
        {request.tests.length > MEDICINES_SHOWN ? (
          <Pressable
            role="button"
            accessibilityState={{ expanded }}
            onPress={() => setExpanded((current) => !current)}
            className="flex-row items-center gap-1 self-start active:opacity-60">
            <Text className="text-primary text-[13px] font-semibold">
              {expanded ? 'Show less' : `Show all ${request.tests.length} tests`}
            </Text>
            <View style={{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }}>
              <Icon as={ChevronDown} className="text-primary size-3.5" />
            </View>
          </Pressable>
        ) : null}
      </View>
      <View className="flex-row items-center gap-x-4">
        <View className="min-w-0 shrink flex-row items-center gap-1">
          <Icon as={Building2} className="text-muted-foreground size-3.5" />
          <Text className="text-muted-foreground shrink text-[11px]" numberOfLines={1}>
            {request.area}
          </Text>
        </View>
        <View className="flex-row items-center gap-1">
          <Icon as={request.collection === 'home' ? House : FlaskConical} className="text-muted-foreground size-3.5" />
          <Text className="text-muted-foreground text-[11px]">
            {request.collection === 'home' ? 'Home collection' : 'Lab visit'}
          </Text>
        </View>
        <View className="flex-row items-center gap-1">
          <Icon as={Lock} className="text-muted-foreground size-3.5" />
          <Text className="text-muted-foreground text-[11px]">No payment yet</Text>
        </View>
      </View>
      <View className="border-border gap-3 border-t pt-3">
        <Text className="text-primary text-[13px] leading-5">{note}</Text>
        {confirming ? (
          <View className="gap-2.5">
            <Text className="text-[13px] font-semibold">Cancel this request?</Text>
            <View className="flex-row gap-2">
              <ActionButton size="md" label="Keep it" variant="outline" className="flex-1" onPress={() => setConfirming(false)} />
              <ActionButton
                size="md"
                label="Yes, cancel"
                variant="danger"
                className="flex-1"
                onPress={() => {
                  setConfirming(false);
                  onCancel();
                }}
              />
            </View>
          </View>
        ) : (
          <View className="flex-row gap-2">
            <ActionButton
              size="md"
              label={replies ? 'Compare offers' : 'View request'}
              className="flex-[3]"
              onPress={onOpen}
            />
            <ActionButton
              size="md"
              label="Cancel request"
              variant="outline"
              className="flex-[2]"
              onPress={() => setConfirming(true)}
            />
          </View>
        )}
      </View>
    </View>
  );
}
