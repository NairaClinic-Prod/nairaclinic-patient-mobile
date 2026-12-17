import type { PriceReply, PriceRequest } from '@/api/labs';
import { PressableScale } from '@/components/shared/pressable-scale';
import { StatusPill } from '@/components/shared/status-pill';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { formatDay, formatNaira } from '@/features/orders/utils';
import { cn } from '@/lib/utils';
import { Check, ChevronRight, Clock, FlaskConical, House, MapPin, X } from 'lucide-react-native';
import { View } from 'react-native';

const nameKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// the replies to one lab price request, compared like pharmacy offers; tapping one books it
export function LabOffers({
  request,
  onBook,
}: {
  request: PriceRequest;
  onBook: (reply: PriceReply) => void;
}) {
  const home = request.collection === 'home';
  const lowest =
    request.replies.length > 1
      ? request.replies.reduce((a, b) => (b.totalKobo < a.totalKobo ? b : a)).id
      : null;
  return (
    <View className="gap-4">
      <View className="border-primary/15 bg-secondary/40 flex-row items-center gap-3.5 rounded-2xl border p-4">
        <View className="bg-secondary size-11 items-center justify-center rounded-xl">
          <Icon as={home ? House : FlaskConical} className="text-primary size-5" />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="text-muted-foreground text-xs">
            {home ? 'Sample collected at home' : 'You visit the laboratory'}
          </Text>
          <Text className="text-[15px] font-bold" numberOfLines={1}>
            {request.tests.join(', ')}
          </Text>
          <Text className="text-muted-foreground text-xs">{`${request.reference} · ${request.area}`}</Text>
        </View>
      </View>
      {request.replies.length ? (
        request.replies.map((reply) => {
          const rows = request.tests.map((name) => {
            const line = reply.lines.find(
              (l) => nameKey(l.name) === nameKey(name) || nameKey(l.testName ?? '') === nameKey(name)
            );
            return { name, priceKobo: line ? Number(line.priceKobo) : null };
          });
          const has = rows.filter((row) => row.priceKobo !== null).length;
          const fee = home && reply.homeCollection ? reply.homeFeeKobo : 0;
          return (
            <PressableScale
              key={reply.id}
              scaleTo={0.985}
              role="button"
              accessibilityLabel={`Book ${reply.labName}`}
              onPress={() => onBook(reply)}
              className="border-border bg-card gap-3 rounded-2xl border-2 p-4">
              <View className="flex-row items-start justify-between gap-3">
                <View className="min-w-0 flex-1 gap-2">
                  <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
                    <Text className="text-[15px] font-bold">{reply.labName}</Text>
                    {reply.branchName ? (
                      <View className="border-border rounded-full border px-2 py-0.5">
                        <Text className="text-muted-foreground text-[11px] font-medium">{`${reply.branchName} branch`}</Text>
                      </View>
                    ) : null}
                  </View>
                  {reply.address ? (
                    <View className="flex-row items-center gap-1">
                      <Icon as={MapPin} className="text-muted-foreground size-3" />
                      <Text className="text-muted-foreground flex-1 text-xs" numberOfLines={1}>
                        {reply.address}
                      </Text>
                    </View>
                  ) : null}
                  <View className="flex-row flex-wrap items-center gap-1.5">
                    {reply.id === lowest ? <StatusPill tone="active">Lowest price</StatusPill> : null}
                    <StatusPill tone={has === rows.length ? 'active' : 'pending'}>
                      {has === rows.length ? 'Has everything' : `Has ${has} of ${rows.length}`}
                    </StatusPill>
                  </View>
                  {reply.note ? <Text className="text-muted-foreground text-xs">{reply.note}</Text> : null}
                </View>
                <Icon as={ChevronRight} className="text-muted-foreground mt-0.5 size-5" />
              </View>
              <View className="gap-1.5">
                {rows.map((row, index) => (
                  <View key={`${row.name}-${index}`} className="flex-row items-center justify-between gap-3">
                    <View className="min-w-0 flex-1 flex-row items-center gap-2">
                      <Icon
                        as={row.priceKobo !== null ? Check : X}
                        className={cn('size-4', row.priceKobo !== null ? 'text-success' : 'text-muted-foreground')}
                      />
                      <Text numberOfLines={1} className={cn('flex-1 text-[13px]', row.priceKobo === null && 'text-muted-foreground')}>
                        {row.name}
                      </Text>
                    </View>
                    <Text className="text-muted-foreground text-[13px]">
                      {row.priceKobo !== null ? formatNaira(row.priceKobo) : 'Not offered'}
                    </Text>
                  </View>
                ))}
              </View>
              <View className="border-border flex-row items-end justify-between gap-4 border-t pt-3">
                {fee ? (
                  <View className="gap-0.5">
                    <Text className="text-muted-foreground text-[13px]">Home collection fee</Text>
                    <Text className="text-primary text-lg font-bold">{formatNaira(fee)}</Text>
                  </View>
                ) : (
                  <View />
                )}
                <View className="items-end gap-0.5">
                  <Text className="text-muted-foreground text-[13px]">
                    {has < rows.length ? 'Total for what it has' : 'Total'}
                  </Text>
                  <Text className="text-[28px] font-extrabold tracking-tight">{formatNaira(reply.totalKobo + fee)}</Text>
                </View>
              </View>
            </PressableScale>
          );
        })
      ) : (
        <View className="border-border items-center gap-3 rounded-2xl border border-dashed px-6 py-10">
          <View className="bg-muted size-12 items-center justify-center rounded-full">
            <Icon as={Clock} className="text-muted-foreground size-6" />
          </View>
          <Text className="font-bold">No replies yet</Text>
          <Text className="text-muted-foreground text-center text-[13px] leading-5">
            {`We sent your request to the laboratories around you. Offers show up here as they reply, until ${formatDay(request.expiresAt)}.`}
          </Text>
        </View>
      )}
    </View>
  );
}
