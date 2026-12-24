import { PressableScale } from '@/components/shared/pressable-scale';
import { StatusPill } from '@/components/shared/status-pill';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { formatNaira } from '@/features/orders/utils';
import { cn } from '@/lib/utils';
import { Check, ChevronDown, Clock, Info, MapPin, X } from 'lucide-react-native';
import * as React from 'react';
import { Pressable, View } from 'react-native';

// one offer card for both kinds of request; only the words and a few extras change
export type OfferVariant = 'medicine' | 'test';

export type OfferRow = {
  id: string;
  name: string;
  // null when this one can't supply it
  priceText: string | null;
  missingText?: string;
};

const WORDS = {
  medicine: {
    noun: 'medicine',
    nouns: 'medicines',
    nothing: 'None of your medicines yet',
    leaves: (n: number) => `This offer leaves out ${n} medicines.`,
    excludes: (names: string) => `This offer excludes ${names}.`,
    partial: 'Compare it as a partial basket, not a total for all your medicines.',
  },
  test: {
    noun: 'test',
    nouns: 'tests',
    nothing: 'None of your tests yet',
    leaves: (n: number) => `This laboratory leaves out ${n} tests.`,
    excludes: (names: string) => `This laboratory doesn't list ${names}.`,
    partial: 'Compare it as a partial order, not the full request.',
  },
} as const;

const NAMES_SHOWN = 3;
const MISSING_INLINE = 2;

type OfferCardProps = {
  variant: OfferVariant;
  heading: React.ReactNode;
  address?: string | null;
  lowest: boolean;
  recommended?: boolean;
  waiting?: boolean;
  accepted?: boolean;
  hasCount: number;
  wantedCount: number;
  extraTags?: string[];
  travel?: string | null;
  rows: OfferRow[];
  picked: boolean;
  disabled?: boolean;
  onSelect: () => void;
  fees: {
    totalKobo: number;
    totalLabel: string;
    // "Delivery fee" or "Home collection fee"; with 0 the left side stays empty
    feeLabel: string;
    feeKobo: number;
    feeNote: string;
    discountKobo?: number;
    discountPercent?: number;
  } | null;
};

export function OfferCard({
  variant,
  heading,
  address,
  lowest,
  recommended = false,
  waiting = false,
  accepted = false,
  hasCount,
  wantedCount,
  extraTags = [],
  travel,
  rows,
  picked,
  disabled = false,
  onSelect,
  fees,
}: OfferCardProps) {
  const words = WORDS[variant];
  const [missingOpen, setMissingOpen] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);
  const has = rows.filter((row) => row.priceText !== null);
  const missing = waiting ? [] : rows.filter((row) => row.priceText === null).map((row) => row.name);
  const showMissing = missing.length > 0 && missing.length < rows.length;
  const missingMany = missing.length > MISSING_INLINE;
  const shownNames = has.slice(0, NAMES_SHOWN).map((row) => row.name);
  const moreCount = rows.length - shownNames.length;
  const full = hasCount >= wantedCount;
  const blocked = disabled && !waiting;
  const summary = shownNames.length
    ? shownNames.join(' · ')
    : waiting
      ? "Waiting for this one's prices"
      : words.nothing;

  return (
    <PressableScale
      scaleTo={0.985}
      role="checkbox"
      accessibilityState={{ checked: picked, disabled: blocked }}
      disabled={blocked}
      onPress={onSelect}
      className={cn(
        'gap-3 rounded-2xl border-2 p-4',
        picked ? 'border-primary bg-secondary/40' : 'border-border bg-card',
        blocked && 'opacity-60'
      )}>
      <View className="flex-row items-start justify-between gap-3">
        <View className="min-w-0 flex-1 gap-2">
          {heading}
          {address ? (
            <View className="flex-row items-center gap-1">
              <Icon as={MapPin} className="text-muted-foreground size-3" />
              <Text className="text-muted-foreground flex-1 text-xs" numberOfLines={1}>
                {address}
              </Text>
            </View>
          ) : null}
          <View className="flex-row flex-wrap items-center gap-1.5">
            {recommended ? <StatusPill tone="info">Recommended</StatusPill> : null}
            {lowest ? <StatusPill tone="active">Lowest price</StatusPill> : null}
            {waiting ? (
              <StatusPill tone="pending">Waiting for price quote</StatusPill>
            ) : wantedCount ? (
              <StatusPill tone={full ? 'active' : 'pending'}>
                {full ? 'Has everything' : `Has ${hasCount} of ${wantedCount}`}
              </StatusPill>
            ) : null}
            {accepted ? <StatusPill tone="info">Accepted</StatusPill> : null}
            {extraTags.map((tag) => (
              <View key={tag} className="bg-accent rounded-full px-2 py-0.5">
                <Text className="text-accent-foreground text-xs">{tag}</Text>
              </View>
            ))}
          </View>
          {travel ? (
            <View className="flex-row items-center gap-1">
              <Icon as={MapPin} className="text-muted-foreground size-3" />
              <Text className="text-muted-foreground text-xs">{travel}</Text>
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

      {rows.length ? (
        <>
          <View className="flex-row items-start justify-between gap-3">
            <Text className="text-muted-foreground min-w-0 flex-1 text-[13px] leading-5">
              {summary}
              {shownNames.length && moreCount > 0 ? (
                <Text className="text-foreground text-[13px] font-medium">
                  {` + ${moreCount} more ${moreCount === 1 ? words.noun : words.nouns}`}
                </Text>
              ) : null}
            </Text>
            <Pressable
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={
                expanded
                  ? `Hide ${words.nouns}`
                  : `Show all ${rows.length} ${rows.length === 1 ? words.noun : words.nouns}`
              }
              onPress={() => setExpanded((value) => !value)}
              className="flex-row items-center gap-1">
              <Text className="text-muted-foreground text-xs">
                {expanded ? 'Hide' : `All ${rows.length}`}
              </Text>
              <Icon
                as={ChevronDown}
                className={cn('text-muted-foreground size-4', expanded && 'rotate-180')}
              />
            </Pressable>
          </View>
          {expanded ? (
            <View className="gap-1.5">
              {rows.map((row) => (
                <View key={row.id} className="flex-row items-center justify-between gap-3">
                  <View className="min-w-0 flex-1 flex-row items-center gap-2">
                    <Icon
                      as={row.priceText !== null ? Check : X}
                      className={cn('size-4', row.priceText !== null ? 'text-success' : waiting ? 'text-muted-foreground' : 'text-warning')}
                    />
                    <Text
                      numberOfLines={1}
                      className={cn('flex-1 text-[13px]', row.priceText === null && (waiting ? 'text-muted-foreground' : 'text-warning'))}>
                      {row.name}
                    </Text>
                  </View>
                  <Text
                    className={cn(
                      'text-[13px]',
                      row.priceText === null && !waiting ? 'text-warning font-medium' : 'text-muted-foreground'
                    )}>
                    {row.priceText ?? (waiting ? 'Waiting for price' : (row.missingText ?? 'Not available'))}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </>
      ) : null}

      {showMissing ? (
        <View className="bg-warning-soft gap-2 rounded-xl px-3 py-2.5">
          <View className="flex-row items-start gap-2">
            <Icon as={Info} className="text-warning mt-0.5 size-4" />
            <Text className="text-warning flex-1 text-[13px] leading-5">
              {`${missingMany ? words.leaves(missing.length) : words.excludes(missing.join(' and '))} ${words.partial}`}
            </Text>
            {missingMany ? (
              <Pressable
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={
                  missingOpen
                    ? `Hide left-out ${words.nouns}`
                    : `Show the ${missing.length} left-out ${words.nouns}`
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

      {fees && fees.totalKobo > 0 ? (
        <View className="border-border gap-2 border-t pt-3">
          {fees.discountKobo ? (
            <View className="flex-row justify-between">
              <Text className="text-success text-[13px]">
                {`Partner discount (${fees.discountPercent}% off)`}
              </Text>
              <Text className="text-success text-[13px] font-semibold">{`−${formatNaira(fees.discountKobo)}`}</Text>
            </View>
          ) : null}
          <View className="flex-row items-end justify-between gap-4">
            {fees.feeKobo > 0 ? (
              <View className="gap-0.5">
                <Text className="text-muted-foreground text-[13px]">{fees.feeLabel}</Text>
                <Text className="text-primary text-xl font-bold">{formatNaira(fees.feeKobo)}</Text>
                <Text className="text-muted-foreground text-xs">Included in total</Text>
              </View>
            ) : (
              <View />
            )}
            <View className="items-end gap-0.5">
              <Text className="text-muted-foreground text-[13px]">{fees.totalLabel}</Text>
              <Text className="text-[26px] leading-8 font-extrabold tracking-tight">
                {formatNaira(fees.totalKobo)}
              </Text>
              {fees.feeKobo > 0 ? (
                <Text className="text-muted-foreground text-xs">{fees.feeNote}</Text>
              ) : null}
            </View>
          </View>
        </View>
      ) : null}
    </PressableScale>
  );
}
