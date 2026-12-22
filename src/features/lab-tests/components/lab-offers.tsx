import {
  widenRequest,
  type AvailableNowBranch,
  type PriceReply,
  type PriceRequest,
} from '@/api/labs';
import { OfferCard } from '@/components/shared/offer-card';
import { OfferTimeline } from '@/components/shared/offer-timeline';
import { ActionButton } from '@/components/shared/action-button';
import { Sheet } from '@/components/shared/sheet';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { formatDay, formatNaira } from '@/features/orders/utils';
import { cn } from '@/lib/utils';
import { ChevronDown, Clock, FlaskConical, House, RefreshCw } from 'lucide-react-native';
import * as React from 'react';
import { Pressable, View } from 'react-native';

export const nameKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// the replies to one lab price request, compared like pharmacy offers; Continue books the ticked laboratory
export function LabOffersSheet({
  request,
  onClose,
  onBook,
  onRefresh,
}: {
  request: PriceRequest | null;
  onClose: () => void;
  onBook: (reply: PriceReply) => void;
  onRefresh?: () => Promise<unknown>;
}) {
  const [pickedId, setPickedId] = React.useState<string | null>(null);
  const [refreshing, setRefreshing] = React.useState(false);
  const [widening, setWidening] = React.useState(false);
  const [widenError, setWidenError] = React.useState<string | null>(null);
  const [testsOpen, setTestsOpen] = React.useState(false);

  React.useEffect(() => {
    setPickedId(null);
  }, [request?.id]);

  const replies = request?.replies ?? [];
  const available = request?.availableNow ?? [];
  const home = request?.collection === 'home';
  const feeOf = (reply: PriceReply) => (home && reply.homeCollection ? reply.homeFeeKobo : 0);
  // a ticked laboratory is either a reply or a branch whose live price list already
  // covers the tests; the latter books without a response id, priced by branch
  const replyOfAvailable = (entry: AvailableNowBranch): PriceReply => {
    const lines = entry.lines
      .filter((line) => line.priceKobo !== null)
      .map((line) => ({
        name: line.name,
        testId: line.testId,
        priceKobo: line.priceKobo as number,
      }));
    return {
      id: '',
      branchId: entry.branchId,
      lab: entry.branchName ? `${entry.labName} · ${entry.branchName}` : entry.labName,
      labName: entry.labName,
      branchName: entry.branchName,
      address: entry.address,
      note: '',
      lines,
      totalKobo: lines.reduce((sum, line) => sum + line.priceKobo, 0),
      homeCollection: home,
      homeFeeKobo: 0,
      turnaroundHours: null,
      message: null,
      repliedAt: new Date().toISOString(),
    };
  };
  const pickedAvailable = pickedId?.startsWith('now:')
    ? (available.find((entry) => `now:${entry.branchId}` === pickedId) ?? null)
    : null;
  const picked =
    replies.find((reply) => reply.id === pickedId) ??
    (pickedAvailable ? replyOfAvailable(pickedAvailable) : null);
  const lowest =
    replies.length > 1 ? replies.reduce((a, b) => (b.totalKobo < a.totalKobo ? b : a)).id : null;

  async function refresh() {
    setRefreshing(true);
    try {
      await onRefresh?.();
    } finally {
      setRefreshing(false);
    }
  }

  async function searchWider() {
    if (!request) return;
    setWidening(true);
    setWidenError(null);
    try {
      await widenRequest(request.id);
    } catch (error) {
      setWidenError(error instanceof Error ? error.message : 'Could not search wider.');
    } finally {
      setWidening(false);
    }
  }

  const timeline = request
    ? [
        { at: request.createdAt, tone: 'info', text: `Request sent to laboratories near ${request.area}.` },
        ...(request.widenedAt
          ? [
              {
                at: request.widenedAt,
                tone: 'info',
                text: request.widerLabs
                  ? 'We widened the search to laboratories further away.'
                  : 'We looked further out, but found no more laboratories.',
              },
            ]
          : []),
        ...replies.map((reply) => ({
          at: reply.repliedAt,
          tone: 'good',
          text: `${reply.labName} replied with a price.`,
        })),
      ].sort((a, b) => a.at.localeCompare(b.at))
    : [];

  return (
    <Sheet
      open={Boolean(request)}
      onClose={onClose}
      showClose
      divided
      snapPoints={['92%']}
      eyebrow="No payment until you choose"
      title={
        replies.length
          ? 'Compare your laboratory offers.'
          : request?.noLabsAround
            ? 'No laboratory around you.'
            : 'Waiting for laboratories.'
      }
      subtitle={
        request
          ? replies.length
            ? `${request.reference} · Pick a laboratory, then choose a time and pay.`
            : `${request.reference} · Laboratories near ${request.area} reply with their price. You'll get them here and on WhatsApp.`
          : undefined
      }
      footer={
        request ? (
          <View className="gap-3">
            {picked ? (
              <View className="flex-row items-center justify-between gap-3">
                <Text className="text-muted-foreground text-xs">{picked.labName}</Text>
                <Text className="text-lg font-extrabold">
                  {formatNaira(picked.totalKobo + feeOf(picked))}
                </Text>
              </View>
            ) : (
              <Text className="text-muted-foreground text-xs leading-4.5">
                {replies.length ? 'Tick a laboratory to continue.' : 'Nothing to choose yet.'}
              </Text>
            )}
            <View className="flex-row gap-2">
              <ActionButton
                size="md"
                variant="outline"
                icon={RefreshCw}
                label={refreshing ? 'Refreshing…' : 'Refresh offers'}
                className="flex-1"
                disabled={refreshing}
                onPress={refresh}
              />
              {replies.length || available.length ? (
                <ActionButton
                  size="md"
                  label="Continue"
                  className="flex-1"
                  disabled={!picked}
                  onPress={() => picked && onBook(picked)}
                />
              ) : null}
            </View>
          </View>
        ) : undefined
      }>
      {request ? (
        <View className="gap-5">
          <View className="border-primary/15 bg-secondary/40 flex-row items-center gap-3.5 rounded-2xl border p-4">
            <View className="bg-secondary size-11 items-center justify-center rounded-xl">
              <Icon as={home ? House : FlaskConical} className="text-primary size-5" />
            </View>
            <View className="min-w-0 flex-1">
              <Text className="text-muted-foreground text-xs">
                {home ? 'Sample collected at home' : 'You visit the laboratory'}
              </Text>
              <Text className="text-[15px] font-bold" numberOfLines={1}>
                {request.area}
              </Text>
              <Text className="text-muted-foreground text-xs">
                {new Date(request.createdAt).toLocaleDateString('en-NG', {
                  day: 'numeric',
                  month: 'short',
                })}
              </Text>
            </View>
          </View>

          <View className="gap-3">
            <Text className="text-base font-extrabold">
              {replies.length ? 'Laboratories that replied' : 'Laboratories near you'}
            </Text>
            {replies.length || available.length ? (
              replies.map((reply) => {
                const rows = request.tests.map((name) => {
                  const line = reply.lines.find(
                    (l) => nameKey(l.name) === nameKey(name) || nameKey(l.testName ?? '') === nameKey(name)
                  );
                  return {
                    id: name,
                    name,
                    priceText: line ? formatNaira(Number(line.priceKobo)) : null,
                    missingText: 'Not offered',
                  };
                });
                const fee = feeOf(reply);
                return (
                  <OfferCard
                    key={reply.id}
                    variant="test"
                    heading={
                      <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
                        <Text className="text-[15px] font-bold">{reply.labName}</Text>
                        {reply.branchName ? (
                          <View className="border-border rounded-full border px-2 py-0.5">
                            <Text className="text-muted-foreground text-[11px] font-medium">{`${reply.branchName} branch`}</Text>
                          </View>
                        ) : null}
                      </View>
                    }
                    address={reply.address}
                    lowest={reply.id === lowest}
                    hasCount={rows.filter((row) => row.priceText !== null).length}
                    wantedCount={rows.length}
                    extraTags={[
                      ...(reply.turnaroundHours ? [`Results in about ${reply.turnaroundHours} hours`] : []),
                      ...(reply.message ? [reply.message] : []),
                    ]}
                    rows={rows}
                    picked={reply.id === pickedId}
                    onSelect={() => setPickedId(reply.id === pickedId ? null : reply.id)}
                    fees={{
                      totalKobo: reply.totalKobo + fee,
                      totalLabel: 'Total for what it has',
                      feeLabel: 'Home collection fee',
                      feeKobo: fee,
                      feeNote: 'Including collection',
                    }}
                  />
                );
              })
            ) : (
              <View className="border-border items-center gap-3 rounded-2xl border border-dashed px-6 py-10">
                <View className="bg-muted size-12 items-center justify-center rounded-full">
                  <Icon as={Clock} className="text-muted-foreground size-6" />
                </View>
                <Text className="font-bold">
                  {request.noLabsAround ? 'No laboratory around you' : 'No replies yet'}
                </Text>
                <Text className="text-muted-foreground text-center text-[13px] leading-5">
                  {request.noLabsAround
                    ? `We searched near ${request.area} and wider, and no laboratory replied. Try again later or close this request.`
                    : `We sent your request to the laboratories around you. Offers show up here as they reply, until ${formatDay(request.expiresAt)}.`}
                </Text>
                {request.canWiden ? (
                  <ActionButton
                    size="md"
                    variant="outline"
                    label={widening ? 'Searching…' : 'Search wider'}
                    disabled={widening}
                    onPress={searchWider}
                  />
                ) : null}
                {widenError ? <Text className="text-destructive text-sm">{widenError}</Text> : null}
              </View>
            )}
          </View>

          {available.length ? (
            <View className="gap-3">
              <Text className="text-base font-extrabold">Available right now</Text>
              <Text className="text-muted-foreground text-[13px] leading-5">
                These laboratories already list your tests at these prices, even though they
                haven&apos;t replied. Tick one and continue to book it.
              </Text>
              {available.map((entry) => {
                const key = `now:${entry.branchId}`;
                const rows = request.tests.map((name) => {
                  const line = entry.lines.find((l) => nameKey(l.name) === nameKey(name));
                  return {
                    id: name,
                    name,
                    priceText:
                      line?.priceKobo !== null && line?.priceKobo !== undefined
                        ? formatNaira(Number(line.priceKobo))
                        : null,
                    missingText: 'Not listed',
                  };
                });
                return (
                  <OfferCard
                    key={key}
                    variant="test"
                    heading={
                      <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
                        <Text className="text-[15px] font-bold">{entry.labName}</Text>
                        {entry.branchName ? (
                          <View className="border-border rounded-full border px-2 py-0.5">
                            <Text className="text-muted-foreground text-[11px] font-medium">{`${entry.branchName} branch`}</Text>
                          </View>
                        ) : null}
                      </View>
                    }
                    address={entry.address}
                    lowest={false}
                    hasCount={rows.filter((row) => row.priceText !== null).length}
                    wantedCount={rows.length}
                    rows={rows}
                    picked={key === pickedId}
                    onSelect={() => setPickedId(key === pickedId ? null : key)}
                    fees={{
                      totalKobo: rows.length
                        ? entry.lines.reduce((sum, l) => sum + (l.priceKobo ?? 0), 0)
                        : 0,
                      totalLabel: 'Total for what it lists',
                      feeLabel: '',
                      feeKobo: 0,
                      feeNote: '',
                    }}
                  />
                );
              })}
            </View>
          ) : null}

          <OfferTimeline
            entries={timeline}
            pending={
              replies.length || request.noLabsAround
                ? null
                : `Waiting for laboratories ${request.widenedAt ? 'around' : 'near'} ${request.area} to reply.`
            }
          />

          <View className="border-border rounded-2xl border p-4">
            <Pressable
              role="button"
              accessibilityState={{ expanded: testsOpen }}
              onPress={() => setTestsOpen((open) => !open)}
              className="flex-row items-center justify-between active:opacity-70">
              <Text className="text-base font-extrabold">{`Your tests (${request.tests.length})`}</Text>
              <Icon
                as={ChevronDown}
                className={cn('text-muted-foreground size-4', testsOpen && 'rotate-180')}
              />
            </Pressable>
            {testsOpen ? (
              <View className="mt-3 gap-1.5">
                {request.tests.map((name) => (
                  <View key={name} className="flex-row items-center gap-2">
                    <Icon as={FlaskConical} className="text-muted-foreground size-4" />
                    <Text className="flex-1 text-[13px]">{name}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        </View>
      ) : null}
    </Sheet>
  );
}
