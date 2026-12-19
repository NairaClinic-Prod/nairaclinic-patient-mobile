import { PressableScale } from '@/components/shared/pressable-scale';
import { Text } from '@/components/ui/text';
import { formatWhen } from '@/features/orders/utils';
import { cn } from '@/lib/utils';
import * as React from 'react';
import { View } from 'react-native';

export type OfferTimelineEntry = { at: string; tone: string; text: string };

const DOT: Record<string, string> = {
  info: 'bg-primary/60',
  good: 'bg-success',
  warn: 'bg-warning',
  bad: 'bg-destructive',
};
const RECENT = 3;

// the "What's happening" list, the same for medicine and test requests
export function OfferTimeline({
  entries,
  pending,
}: {
  entries: OfferTimelineEntry[];
  pending: string | null;
}) {
  const [all, setAll] = React.useState(false);
  const shown = all ? entries : entries.slice(-RECENT);
  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between gap-3">
        <Text className="text-base font-extrabold">What&apos;s happening</Text>
        {entries.length > RECENT ? (
          <PressableScale scaleTo={0.96} role="button" onPress={() => setAll((current) => !current)}>
            <Text className="text-primary text-[13px] font-semibold">
              {all ? 'Show less' : `Show all activity (${entries.length})`}
            </Text>
          </PressableScale>
        ) : null}
      </View>
      <View className="border-border gap-4 rounded-2xl border p-4">
        {shown.map((entry, index) => (
          <View key={`${entry.at}-${index}`} className="flex-row gap-3">
            <View className={cn('mt-1.5 size-2.5 rounded-full', DOT[entry.tone])} />
            <View className="min-w-0 flex-1">
              <Text className="text-[13px] leading-5">{entry.text}</Text>
              <Text className="text-muted-foreground text-xs">{formatWhen(entry.at)}</Text>
            </View>
          </View>
        ))}
        {pending ? (
          <View className="flex-row gap-3">
            <View className="bg-primary mt-1.5 size-2.5 rounded-full" />
            <Text className="text-primary flex-1 text-[13px] font-semibold">{pending}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}
