import { ordersApi } from '@/api/orders';
import { checkOrderPayment, useDeliveryTrackingQuery } from '@/api/orders';
import { PaySheet } from '@/features/payment/pay-sheet';
import { ActionButton } from '@/components/shared/action-button';
import { ButtonRow } from '@/components/shared/button-row';
import { Sheet } from '@/components/shared/sheet';
import { StatusPill } from '@/components/shared/status-pill';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { toast } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { Clock, MapPin, Package, Phone, Truck } from 'lucide-react-native';
import * as React from 'react';
import { Linking, Pressable, View } from 'react-native';
import { OrderedBy } from './ordered-by';
import { ReceiptButton } from './receipt-button';
import { ORDER_STATUS_LABEL } from '../constants';
import type { DeliveryEta, OrderStatus, PharmacyOrder } from '../types';
import { formatNaira, formatWhen, orderStatusLabel, orderTone } from '../utils';

const EYEBROW: Record<OrderStatus, string> = {
  new: 'No payment until you choose',
  quoted: 'Pay only if the price suits you',
  accepted: 'Paid · waiting for the pharmacy to accept',
  preparing: 'Accepted · being prepared',
  ready: 'Paid · ready for you',
  completed: 'Collected',
  declined: 'Not fulfilled',
  cancelled: 'Cancelled',
  expired: 'Price expired',
};

const heading = (status: OrderStatus, pharmacy: string) =>
  ({
    new: `Your request is with ${pharmacy}.`,
    quoted: `${pharmacy} sent you a price.`,
    accepted: `${pharmacy} will accept or reject your order.`,
    preparing: `${pharmacy} accepted and is preparing your order.`,
    ready: 'Your order is ready.',
    completed: 'You collected this order.',
    declined: `${pharmacy} couldn't fulfil this.`,
    cancelled: 'This order was cancelled.',
    expired: 'The price passed its valid time, so this order was closed.',
  })[status];

const DELIVERY_STATUS_LABEL: Record<string, string> = {
  preparing: 'Rider requested · finding a driver',
  awaiting_pickup: 'Driver on the way to the pharmacy',
  in_transit: 'Driver on the way to you',
  delivered: 'Delivered',
  cancelled: 'Rider cancelled · the pharmacy will rebook',
  failed: 'Delivery problem · the pharmacy will rebook',
};

const PHASE_TEXT: Record<DeliveryEta['phase'], string> = {
  finding_rider: 'Finding a rider for your order',
  rider_to_pharmacy: 'Your rider is going to the pharmacy',
  at_pharmacy: 'Your rider is collecting your order',
  on_the_way: 'Your order is on its way',
  delivered: 'Delivered',
  ended: 'This delivery has ended',
};

const CLOCK = new Intl.DateTimeFormat('en-NG', { hour: 'numeric', minute: '2-digit' });
const RECENT_STEPS = 3;

// minutes left, updated every 30 seconds
function useMinutesLeft(at: string | null, fallback: number | null) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    if (!at) return;
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, [at]);
  if (!at) return fallback;
  return Math.max(0, Math.ceil((new Date(at).getTime() - now) / 60_000));
}

// rough time until the rider arrives
function EtaPanel({ eta }: { eta: DeliveryEta }) {
  const minutesLeft = useMinutesLeft(eta.at, eta.minutesLeft);
  if (eta.phase === 'delivered' || eta.phase === 'ended') return null;
  const headline =
    minutesLeft === null
      ? null
      : minutesLeft === 0
        ? 'Arriving any minute'
        : minutesLeft < 60
          ? `About ${minutesLeft} min away`
          : `About ${Math.floor(minutesLeft / 60)} hr ${minutesLeft % 60} min away`;
  return (
    <View className="bg-secondary/50 mt-3 gap-1 rounded-xl p-3">
      <View className="flex-row items-center gap-2">
        <Icon as={Clock} className="text-primary size-4" />
        <Text className="flex-1 text-[15px] font-bold">{headline ?? PHASE_TEXT[eta.phase]}</Text>
      </View>
      <Text className="text-muted-foreground text-xs leading-4.5">
        {headline ? `${PHASE_TEXT[eta.phase]}. ` : ''}
        {eta.at && minutesLeft !== 0 ? `Expected around ${CLOCK.format(new Date(eta.at))}. ` : ''}
        {headline
          ? eta.rough
            ? 'This is an estimate and may change with traffic.'
            : 'Based on the road route from the pharmacy.'
          : eta.phase === 'finding_rider'
            ? "You'll see the expected arrival time once a rider accepts."
            : 'Use “Track your rider” below for live progress.'}
      </Text>
    </View>
  );
}

function LinkText({ label, url }: { label: string; url: string }) {
  return (
    <Pressable role="link" onPress={() => Linking.openURL(url)} className="active:opacity-60">
      <Text className="text-primary text-sm font-semibold underline">{label}</Text>
    </Pressable>
  );
}

function Dot() {
  return <View className="bg-primary absolute top-1.5 -left-[21px] size-2 rounded-full" />;
}

function DeliverySection({ order }: { order: PharmacyOrder }) {
  const delivery = order.delivery!;
  const tracking = useDeliveryTrackingQuery(delivery.reference);
  const live = tracking.data?.delivery;
  const status = live?.status ?? delivery.status;
  const rider = live?.rider ?? order.rider;
  const trackingUrl = live?.trackingUrl ?? order.trackingUrl;
  const waybillUrl = live?.waybillUrl ?? delivery.waybillUrl;
  const timeline = tracking.data?.timeline ?? [];
  const eta = live?.eta ?? delivery.eta;

  return (
    <View className="border-border rounded-2xl border p-4">
      <Text className="text-sm font-bold">Delivery</Text>
      <Text className="text-muted-foreground mt-1 text-sm">
        {DELIVERY_STATUS_LABEL[status] ?? status}
      </Text>
      {eta ? <EtaPanel eta={eta} /> : null}
      {rider?.name || rider?.phone ? (
        <View className="mt-2 flex-row flex-wrap items-center gap-x-3 gap-y-1">
          {rider.name ? <Text className="text-sm font-semibold">{rider.name}</Text> : null}
          {rider.phone ? (
            <Pressable
              role="link"
              onPress={() => Linking.openURL(`tel:${rider.phone?.replace(/\s/g, '')}`)}
              className="flex-row items-center gap-1.5 active:opacity-60">
              <Icon as={Phone} className="text-primary size-4" />
              <Text className="text-primary text-sm font-semibold">Call rider</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {trackingUrl || waybillUrl ? (
        <View className="mt-2 flex-row flex-wrap gap-x-4 gap-y-1">
          {trackingUrl ? <LinkText label="Track your rider" url={trackingUrl} /> : null}
          {waybillUrl ? <LinkText label="Delivery waybill" url={waybillUrl} /> : null}
        </View>
      ) : null}
      {timeline.length ? (
        <View className="border-border mt-3 ml-1 gap-3 border-l pl-4">
          {timeline.map((entry, index) => (
            <View key={`${entry.status}-${entry.at}-${index}`}>
              <Dot />
              <Text className="text-sm font-semibold">
                {DELIVERY_STATUS_LABEL[entry.status] ?? entry.status}
              </Text>
              <Text className="text-muted-foreground text-xs">
                {`${formatWhen(entry.at)}${entry.note ? ` · ${entry.note}` : ''}`}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

// the last few steps, with the full history one tap away
function OrderProgress({ timeline }: { timeline: PharmacyOrder['timeline'] }) {
  const [all, setAll] = React.useState(false);
  const shown = all ? timeline : timeline.slice(-RECENT_STEPS);
  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between gap-3">
        <Text className="text-sm font-bold">Progress</Text>
        {timeline.length > RECENT_STEPS ? (
          <Pressable role="button" onPress={() => setAll((value) => !value)} className="active:opacity-60">
            <Text className="text-primary text-[13px] font-semibold">
              {all ? 'Show less' : `Show all activity (${timeline.length})`}
            </Text>
          </Pressable>
        ) : null}
      </View>
      <View className="border-border ml-1 gap-3 border-l pl-4">
        {shown.map((entry, index) => (
          <View key={`${entry.status}-${entry.at}-${index}`}>
            <Dot />
            <Text className="text-sm font-semibold">{ORDER_STATUS_LABEL[entry.status]}</Text>
            <Text className="text-muted-foreground text-xs">
              {`${formatWhen(entry.at)}${entry.note ? ` · ${entry.note}` : ''}`}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function Notice({
  title,
  tone = 'plain',
  children,
}: {
  title: string;
  tone?: 'plain' | 'bad';
  children: React.ReactNode;
}) {
  return (
    <View
      className={cn(
        'gap-1 rounded-2xl border p-4',
        tone === 'bad' ? 'border-destructive/30 bg-destructive/5' : 'border-border bg-card'
      )}>
      <Text className={cn('text-sm font-bold', tone === 'bad' && 'text-destructive')}>{title}</Text>
      {children}
    </View>
  );
}

const NoticeText = ({ children }: { children: React.ReactNode }) => (
  <Text className="text-muted-foreground text-[13px] leading-5">{children}</Text>
);

function Row({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <View className="flex-row items-baseline justify-between gap-3">
      <Text className={cn(big ? 'text-base font-bold' : 'text-muted-foreground text-[13px]')}>
        {label}
      </Text>
      <Text className={cn(big ? 'text-base font-bold' : 'text-[13px] font-semibold')}>{value}</Text>
    </View>
  );
}

type OrderDetailSheetProps = {
  order: PharmacyOrder | null;
  startCancelling: boolean;
  onClose: () => void;
  onCancel: (id: string) => void;
  onPay?: (id: string, paymentMethodId?: string) => void;
  busy?: boolean;
};

export function OrderDetailSheet({
  order,
  startCancelling,
  onClose,
  onCancel,
  onPay,
  busy,
}: OrderDetailSheetProps) {
  const [confirming, setConfirming] = React.useState(startCancelling);
  const [payOpen, setPayOpen] = React.useState(false);
  const [checking, setChecking] = React.useState(false);

  React.useEffect(() => {
    setConfirming(startCancelling);
    setPayOpen(false);
  }, [startCancelling, order?.id]);

  const delivery = order?.fulfilment === 'delivery';
  const quoteExpired = order?.quoteValidUntil
    ? new Date(order.quoteValidUntil).getTime() < Date.now()
    : false;
  const canPay = order ? order.status === 'quoted' && order.totalKobo !== null && !quoteExpired : false;
  const unconfirmed = Boolean(order?.paymentPending);
  const count = order?.items.length ?? 0;
  const paidTotal = formatNaira(order?.totalKobo ?? 0);
  const where = order
    ? delivery && order.deliveryArea
      ? ` · Delivery to ${order.deliveryArea}`
      : order.fulfilment === 'pickup'
        ? ' · Pick up'
        : ''
    : '';

  async function checkPayment() {
    if (!order?.paymentReference) return;
    setChecking(true);
    try {
      const paid = await checkOrderPayment(order.paymentReference);
      if (paid) toast.success('Payment confirmed');
      else toast.error("Payment not confirmed yet. Paystack hasn't received it. You can pay again.");
    } catch {
      toast.error('Could not check the payment. Try again.');
    } finally {
      setChecking(false);
    }
  }

  const footer = order ? (
    <View className="gap-3">
      {confirming ? (
        <View className="gap-3">
          <Text className="text-[13px] leading-5">
            {order.cancelToWallet
              ? `Cancel ${order.reference}? The pharmacy hasn't started it and no rider is booked, so the full ${paidTotal} goes straight to your NairaClinic wallet. You can use it for your next order or consultation.`
              : `Cancel ${order.reference}? The pharmacy will stop working on it.`}
          </Text>
          <View className="flex-row gap-2">
            <ActionButton
              size="md"
              variant="outline"
              label="Keep order"
              className="flex-1"
              onPress={() => setConfirming(false)}
            />
            <ActionButton
              size="md"
              variant="danger"
              label="Cancel order"
              className="flex-1"
              disabled={busy}
              onPress={() => {
                onCancel(order.id);
                onClose();
              }}
            />
          </View>
        </View>
      ) : (
        <>
          <Text className="text-muted-foreground text-xs leading-4.5">
            {order.status === 'quoted' && order.quoteValidUntil && !quoteExpired
              ? `Price held until ${formatWhen(order.quoteValidUntil)}.`
              : order.status === 'new'
                ? 'Pharmacies confirm current prices and availability.'
                : `Sent ${formatWhen(order.createdAt)}.`}
          </Text>
          <ButtonRow>
            {order.cancellable ? (
              <ActionButton
                size="md"
                variant="danger"
                label={order.status === 'new' ? 'Cancel request' : 'Cancel order'}
                onPress={() => setConfirming(true)}
              />
            ) : null}
            {order.receipt ? <ReceiptButton getLink={() => ordersApi.receipt(order.id)} /> : null}
            <ActionButton size="md" variant="outline" label="Close" onPress={onClose} />
            {canPay ? (
              <ActionButton
                size="md"
                label="Continue"
                disabled={busy}
                onPress={() => setPayOpen(true)}
              />
            ) : null}
          </ButtonRow>
        </>
      )}
    </View>
  ) : undefined;

  const total = order?.totalKobo ?? 0;
  const medicinesKobo = Math.max(
    0,
    total - (order?.deliveryFeeKobo ?? 0) - (order?.serviceFeeKobo ?? 0)
  );
  const priced = order?.totalKobo !== null;

  return (
    <>
      <Sheet
        open={Boolean(order)}
        onClose={onClose}
        showClose
        divided
        snapPoints={['92%']}
        eyebrow={order ? EYEBROW[order.status] : undefined}
        title={
          order
            ? order.sentToAll
              ? order.sentToAll.waiting
                ? `Your request went to ${order.sentToAll.waiting} ${order.sentToAll.waiting === 1 ? 'pharmacy' : 'pharmacies'}. The first to accept sends you a price.`
                : 'No pharmacy could take this request.'
              : heading(order.status, order.pharmacyName)
            : 'Your medicine order.'
        }
        subtitle={
          order
            ? `${order.reference} · ${count} ${count === 1 ? 'medicine' : 'medicines'}${where}`
            : undefined
        }
        footer={footer}>
        {order ? (
          <>
            <OrderedBy by={order.orderedBy} startedBy={order.startedBy} />
            <View className="flex-row flex-wrap items-center gap-2">
              <StatusPill tone={orderTone(order.status)}>{orderStatusLabel(order)}</StatusPill>
              {order.urgent ? <StatusPill tone="pending">Urgent</StatusPill> : null}
            </View>

            {order.collectionCode ? (
              <View className="border-primary/20 bg-secondary items-center gap-1 rounded-2xl border p-4">
                <Text className="text-secondary-foreground text-sm">Collection code</Text>
                <Text className="text-foreground text-[40px] leading-[48px] font-extrabold tracking-[10px]">
                  {order.collectionCode}
                </Text>
                <Text className="text-muted-foreground text-center text-xs leading-4.5">
                  {delivery
                    ? 'Give this to the rider when your order arrives.'
                    : 'Show this at the counter. Only share it when you have your medicines.'}
                </Text>
              </View>
            ) : null}

            {delivery && order.status === 'accepted' ? (
              <Text className="text-muted-foreground border-border bg-muted/30 rounded-2xl border px-4 py-3 text-[13px] leading-5">
                A rider is booked automatically as soon as the pharmacy accepts your order. If it
                rejects the order, {order.orderedBy ? `${order.orderedBy.name} is` : 'you are'} refunded in full.
              </Text>
            ) : null}

            {order.delivery ? <DeliverySection order={order} /> : null}

            {order.status === 'new' ? (
              <View className="border-border bg-muted/30 items-center gap-2 rounded-2xl border border-dashed px-6 py-8">
                <Icon as={Package} className="text-primary/60 size-7" />
                <Text className="text-center text-base font-bold">
                  The pharmacy is checking stock and prices.
                </Text>
                <Text className="text-muted-foreground text-center text-[13px] leading-5">
                  Their offer will appear here as soon as they reply, and we&apos;ll notify you. No
                  payment has been made.
                </Text>
              </View>
            ) : null}

            {order.status === 'cancelled' && order.refundStatus === 'refunded_to_wallet' ? (
              <Notice title={order.orderedBy ? 'Payment refunded' : 'Money added to your wallet'}>
                <NoticeText>{`${paidTotal} from this order is in ${order.orderedBy ? `${order.orderedBy.name}'s` : 'your'} NairaClinic wallet.`}</NoticeText>
              </Notice>
            ) : null}
            {order.status === 'cancelled' && order.refundStatus === 'refunded_to_org' ? (
              <Notice title={order.orderedBy ? 'Payment refunded' : 'Returned to your health plan'}>
                <NoticeText>
                  {`${paidTotal} from this order went back to ${order.orderedBy ? `${order.orderedBy.name}'s health plan` : "your organisation's credit"}.`}
                </NoticeText>
              </Notice>
            ) : null}

            {order.status === 'declined' ? (
              <Notice title="The pharmacy declined this order" tone="bad">
                <NoticeText>
                  {`${order.declineReason ?? 'No reason given.'}${
                    order.refundStatus === 'refunded'
                      ? ` ${order.orderedBy ? 'The' : 'Your'} payment has been refunded.`
                      : order.refundStatus
                        ? ` ${order.orderedBy ? 'The' : 'Your'} refund is being processed.`
                        : ''
                  }`}
                </NoticeText>
              </Notice>
            ) : null}

            {unconfirmed && !quoteExpired ? (
              <Notice title="Payment pending">
                <NoticeText>
                  {`We haven't confirmed your payment yet, so ${order.pharmacyName} can see this order but will only start once it is paid. If you already paid, check the status. If you cancelled or it didn't go through, you can pay again.`}
                </NoticeText>
                {order.paymentReference ? (
                  <View className="mt-2 flex-row">
                    <ActionButton
                      size="md"
                      variant="outline"
                      label={checking ? 'Checking…' : 'Check payment status'}
                      disabled={checking}
                      onPress={checkPayment}
                    />
                  </View>
                ) : null}
              </Notice>
            ) : null}

            {order.status === 'quoted' && quoteExpired ? (
              <Notice title="This price has expired">
                <NoticeText>
                  {unconfirmed
                    ? 'The price for this order is no longer held. Cancel it and order again.'
                    : 'Prices are held for 48 hours. Cancel and send your medicines again for a fresh price.'}
                </NoticeText>
              </Notice>
            ) : null}

            <View className="gap-3">
              <Text className="text-sm font-bold">Medicines</Text>
              {order.items.map((item) => (
                <View key={item.id} className="flex-row items-start justify-between gap-3">
                  <View className="min-w-0 flex-1">
                    <Text
                      className={cn(
                        'text-sm font-semibold',
                        priced && !item.available && 'text-muted-foreground line-through'
                      )}>
                      {[item.name, item.strength].filter(Boolean).join(' ')}
                    </Text>
                    <Text className="text-muted-foreground text-xs">
                      {[`× ${item.quantity}`, item.form, item.instructions]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                    {priced && !item.available ? (
                      <Text className="text-warning text-xs">Not in stock at this pharmacy</Text>
                    ) : null}
                  </View>
                  {priced && item.available && item.unitPriceKobo !== null ? (
                    <Text className="text-sm">{formatNaira(item.unitPriceKobo * item.quantity)}</Text>
                  ) : null}
                </View>
              ))}

              {priced ? (
                <>
                  <View className="bg-border h-px" />
                  <View className="gap-1">
                    {delivery ? (
                      <Row label="Delivery" value={formatNaira(order.deliveryFeeKobo)} />
                    ) : null}
                    {order.serviceFeeKobo > 0 ? (
                      <Row label="Service fee" value={formatNaira(order.serviceFeeKobo)} />
                    ) : null}
                    <Row big label="Total" value={formatNaira(total)} />
                  </View>
                  {order.quoteNote ? (
                    <Text className="bg-muted text-muted-foreground rounded-xl p-3 text-[13px] leading-5">
                      {`“${order.quoteNote}”`}
                    </Text>
                  ) : null}
                </>
              ) : null}
            </View>

            <View className="gap-2">
              <Text className="text-sm font-bold">{delivery ? 'Delivery' : 'Pick up from'}</Text>
              {delivery ? (
                <View className="flex-row items-start gap-2">
                  <Icon as={Truck} className="text-muted-foreground mt-0.5 size-4" />
                  <Text className="text-muted-foreground flex-1 text-sm leading-5">
                    {[order.deliveryAddress, order.deliveryArea].filter(Boolean).join(', ') ||
                      'Delivery address on file'}
                  </Text>
                </View>
              ) : null}
              <View className="flex-row items-start gap-2">
                <Icon as={MapPin} className="text-muted-foreground mt-0.5 size-4" />
                <Text className="text-muted-foreground flex-1 text-sm leading-5">
                  {[order.pharmacyName, order.pharmacyAddress, order.pharmacyState]
                    .filter(Boolean)
                    .join(', ')}
                </Text>
              </View>
              {order.pharmacyPhone && order.paid ? (
                <Pressable
                  role="link"
                  onPress={() => Linking.openURL(`tel:${order.pharmacyPhone}`)}
                  className="flex-row items-center gap-2 active:opacity-60">
                  <Icon as={Phone} className="text-primary size-4" />
                  <Text className="text-primary text-sm">{order.pharmacyPhone}</Text>
                </Pressable>
              ) : null}
            </View>

            {order.timeline.length ? <OrderProgress timeline={order.timeline} /> : null}
          </>
        ) : null}
      </Sheet>
      <PaySheet
        open={payOpen && canPay}
        onBack={() => setPayOpen(false)}
        subtitle={order ? `Check the total, then pay ${order.pharmacyName}.` : undefined}
        summary={
          order
            ? `${order.reference} · ${order.items.length} ${order.items.length === 1 ? 'medicine' : 'medicines'}`
            : undefined
        }
        totalKobo={canPay ? total : null}
        lines={[
          { label: 'Medicines', kobo: medicinesKobo },
          { label: 'Delivery', kobo: order?.deliveryFeeKobo ?? 0 },
          { label: 'Service fee', kobo: order?.serviceFeeKobo ?? 0 },
        ].filter((line, index) => index === 0 || line.kobo > 0)}
        busy={busy}
        onPay={(paymentMethodId) => {
          if (order) onPay?.(order.id, paymentMethodId);
        }}
      />
    </>
  );
}
