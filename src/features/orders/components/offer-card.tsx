import { PressableScale } from '@/components/shared/pressable-scale';
import { StatusPill } from '@/components/shared/status-pill';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { Check, ChevronDown, Clock, Info, MapPin, X } from 'lucide-react-native';
import * as React from 'react';
import { Pressable, View } from 'react-native';
import type { PharmacyOffer, RequestItem } from '../types';
import { distanceLabel, formatNaira, hasLine } from '../utils';

const MISSING_INLINE = 2;
const OFFER_NAMES_SHOWN = 3;

type OfferCardProps = {
  offer: PharmacyOffer;
  items: RequestItem[];
  lowest: boolean;
  picked: boolean;
  disabled: boolean;
  onToggle: () => void;
};

export function OfferCard({ offer, items, lowest, picked, disabled, onToggle }: OfferCardProps) {
  const covers = offer.covers;
  const waiting = covers === 0 && !offer.replied && offer.asked;
  const full = covers === items.length;
  const [missingOpen, setMissingOpen] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);
  // a partial offer says which medicines it leaves out, so it isn't compared as a full basket
  const missing = waiting
    ? []
    : items.filter((item) => !hasLine(offer, item)).map((item) => item.name);
  const showMissing = missing.length > 0 && missing.length < items.length;
  const missingMany = missing.length > MISSING_INLINE;
  // collapsed, the card says in one line what the pharmacy has; "All N" opens every medicine
  const hasNames = items
    .filter((item) => hasLine(offer, item))
    .map((item) => `${item.name} × ${item.quantity} ${item.quantity === 1 ? 'pack' : 'packs'}`);
  const shownNames = hasNames.slice(0, OFFER_NAMES_SHOWN);
  const moreCount = items.length - shownNames.length;
  const summary = shownNames.length
    ? shownNames.join(' · ')
    : waiting
      ? "Waiting for this pharmacy's prices"
      : 'None of your medicines yet';

  return (
    <PressableScale
      scaleTo={0.985}
      role="checkbox"
      accessibilityState={{ checked: picked, disabled: disabled && !waiting }}
      disabled={disabled && !waiting}
      onPress={onToggle}
      className={cn(
        'gap-3 rounded-2xl border-2 p-4',
        picked ? 'border-primary bg-secondary/40' : 'border-border bg-card',
        disabled && !waiting && 'opacity-60'
      )}>
      <View className="flex-row items-start justify-between gap-3">
        <View className="min-w-0 flex-1 gap-2">
          <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
            <Text className="text-[15px] font-bold">{offer.name}</Text>
            {offer.branch ? (
              <View className="border-border rounded-full border px-2 py-0.5">
                <Text className="text-muted-foreground text-[11px] font-medium">
                  {`${offer.branch} branch`}
                </Text>
              </View>
            ) : null}
          </View>
          <View className="flex-row flex-wrap items-center gap-1.5">
            {lowest ? <StatusPill tone="active">Lowest price</StatusPill> : null}
            {waiting ? (
              <StatusPill tone="pending">Waiting for price quote</StatusPill>
            ) : (
              <StatusPill tone={full ? 'active' : 'pending'}>
                {full ? 'Has everything' : `Has ${covers} of ${items.length}`}
              </StatusPill>
            )}
            {offer.replied ? <StatusPill tone="info">Accepted</StatusPill> : null}
          </View>
          {offer.distanceMeters !== null ? (
            <View className="flex-row items-center gap-1">
              <Icon as={MapPin} className="text-muted-foreground size-3" />
              <Text className="text-muted-foreground text-xs">
                {`${distanceLabel(offer.distanceMeters)} away${
                  offer.etaMinutes ? ` · about ${offer.etaMinutes} min` : ''
                }`}
              </Text>
            </View>
          ) : null}
        </View>
        <View
          className={cn(
            'mt-0.5 size-6 items-center justify-center rounded-md border-2',
            picked ? 'border-primary bg-primary' : 'border-muted-foreground/40',
            waiting && 'border-transparent'
          )}>
          {picked ? (
            <Icon as={Check} strokeWidth={3} className="text-primary-foreground size-3.5" />
          ) : waiting ? (
            <Icon as={Clock} className="text-warning size-4" />
          ) : null}
        </View>
      </View>

      <View className="flex-row items-start justify-between gap-3">
        <Text className="text-muted-foreground min-w-0 flex-1 text-[13px] leading-5">
          {summary}
          {shownNames.length && moreCount > 0 ? (
            <Text className="text-foreground text-[13px] font-medium">
              {` + ${moreCount} more ${moreCount === 1 ? 'medicine' : 'medicines'}`}
            </Text>
          ) : null}
        </Text>
        <Pressable
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={
            expanded
              ? 'Hide medicines'
              : `Show all ${items.length} ${items.length === 1 ? 'medicine' : 'medicines'}`
          }
          onPress={() => setExpanded((value) => !value)}
          className="flex-row items-center gap-1">
          <Text className="text-muted-foreground text-xs">
            {expanded ? 'Hide' : `All ${items.length}`}
          </Text>
          <Icon
            as={ChevronDown}
            className={cn('text-muted-foreground size-4', expanded && 'rotate-180')}
          />
        </Pressable>
      </View>
      {expanded ? (
        <View className="gap-1.5">
          {items.map((item) => {
            const has = hasLine(offer, item);
            const line = offer.lines.find((entry) => entry.itemId === item.id);
            return (
              <View key={item.id} className="flex-row items-center justify-between gap-3">
                <View className="min-w-0 flex-1 flex-row items-center gap-2">
                  <Icon
                    as={has ? Check : X}
                    className={cn('size-4', has ? 'text-success' : 'text-muted-foreground')}
                  />
                  <Text
                    numberOfLines={1}
                    className={cn('flex-1 text-[13px]', !has && 'text-muted-foreground')}>
                    {item.name}
                  </Text>
                </View>
                <Text className="text-muted-foreground text-[13px]">
                  {has && line?.unitPriceKobo
                    ? `${item.quantity} × ${formatNaira(line.unitPriceKobo)}`
                    : waiting
                      ? 'Waiting for price'
                      : 'Not available'}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}

      {showMissing ? (
        <View className="bg-warning-soft gap-2 rounded-xl px-3 py-2.5">
          <View className="flex-row items-start gap-2">
            <Icon as={Info} className="text-warning mt-0.5 size-4" />
            <Text className="text-warning flex-1 text-[13px] leading-5">
              {`${
                missingMany
                  ? `This offer leaves out ${missing.length} medicines.`
                  : `This offer excludes ${missing.join(' and ')}.`
              } Compare it as a partial basket, not a full-prescription total.`}
            </Text>
            {missingMany ? (
              <Pressable
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={
                  missingOpen
                    ? 'Hide left-out medicines'
                    : `Show the ${missing.length} left-out medicines`
                }
                onPress={() => setMissingOpen((value) => !value)}>
                <Icon
                  as={ChevronDown}
                  className={cn('text-warning size-4', missingOpen && 'rotate-180')}
                />
              </Pressable>
            ) : null}
          </View>
          {missingMany && missingOpen ? (
            <View className="gap-1 pl-6">
              {missing.map((name, index) => (
                <View key={`${name}-${index}`} className="flex-row items-center gap-2">
                  <Icon as={X} className="text-warning size-3.5" />
                  <Text numberOfLines={1} className="text-warning flex-1 text-[13px]">
                    {name}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      {offer.estimatedTotalKobo > 0 ? (
        <View className="border-border gap-0.5 border-t pt-2">
          {offer.discountKobo > 0 ? (
            <View className="flex-row justify-between">
              <Text className="text-success text-[13px]">
                {`Partner discount (${offer.discountPercent}% off)`}
              </Text>
              <Text className="text-success text-[13px] font-bold">{`−${formatNaira(offer.discountKobo)}`}</Text>
            </View>
          ) : null}
          <View className="flex-row justify-between">
            <Text className="text-muted-foreground text-[13px]">Total for what it has</Text>
            <Text className="text-[13px] font-bold">{formatNaira(offer.estimatedTotalKobo)}</Text>
          </View>
          {offer.deliveryFeeKobo > 0 ? (
            <Text className="text-muted-foreground text-xs">
              {`Includes ${formatNaira(offer.deliveryFeeKobo)} delivery`}
            </Text>
          ) : null}
        </View>
      ) : null}
    </PressableScale>
  );
}
