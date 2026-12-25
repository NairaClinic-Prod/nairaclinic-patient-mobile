import { useHomeProfile } from '@/api/home';
import {
  bookAndPay,
  openingHoursRows,
  useLabQuote,
  useLabSlots,
  type LabBooking,
  type LabCollection,
  type LabOption,
  type LabQuote,
  type LabQuoteInput,
  type ResultDelivery,
} from '@/api/labs';
import { Choosable } from '@/components/shared/choosable';
import { TextField } from '@/components/shared/text-field';
import { Text } from '@/components/ui/text';
import { ScheduleSteps } from '@/features/booking/components/schedule-steps';
import type { DayOfSlots } from '@/features/booking/types';
import { formatNaira } from '@/features/orders/utils';
import { cn } from '@/lib/utils';
import { validatePhone } from '@/lib/validation';
import * as React from 'react';
import { ActivityIndicator, View } from 'react-native';
import type { LocationDraft } from '../types';
import { useLastLocation } from '../store';
import { PayBreakdown, PayMethods, usePayChoice, WalletRows, type PayLine } from '@/features/payment/pay-sheet';

const DAYS_AHEAD = 14;
const DAY_MS = 86_400_000;

// The Lagos calendar day, as the server expects it (YYYY-MM-DD).
const dayKey = (date: Date) => new Date(date.getTime() + 3_600_000).toISOString().slice(0, 10);

type CheckoutInput = {
  // Null until a laboratory is chosen; the step only shows once there is one.
  lab: LabOption | null;
  collection: LabCollection;
  location: LocationDraft;
  // Set when booking a price a laboratory replied with.
  responseId?: string;
  // The visit that asked for the tests, so the booking is kept with it.
  consultationId?: string;
  // Set when booking an admin package at one of the labs that do all of it.
  platformPackageId?: string;
};


// how long a paid lab visit stays open for a walk-in; the server holds the same number
const WALK_IN_DAYS = 30;
export type LabCheckout = ReturnType<typeof useLabCheckout>;

// what the pay step lists for a lab booking, the same lines the website shows
export function labPayLines(pricing: LabQuote['pricing'] | undefined): PayLine[] {
  if (!pricing) return [];
  // the same lines and wording as a pharmacy order: the tests at what they cost, then fees, then the discount as a side note
  return [
    { label: 'Tests', kobo: pricing.testsNetKobo },
    { label: 'Home collection', kobo: pricing.collectionFeeKobo },
    { label: 'Delivery', kobo: pricing.deliveryFeeKobo },
    { label: 'Service fee', kobo: pricing.serviceFeeKobo },
    {
      label: `Partner discount (${pricing.discountPercent}% off, already included)`,
      kobo: pricing.discountKobo,
      tone: 'muted' as const,
    },
  ].filter((line, index) => index === 0 || line.kobo > 0);
}

// Everything the checkout step needs: what the server says it costs, the times it can offer, what the
// patient has picked, and what is still missing. The footer button uses the same state.
export function useLabCheckout({
  lab,
  collection: wanted,
  location,
  responseId,
  consultationId,
  platformPackageId,
}: CheckoutInput) {
  const profile = useHomeProfile();
  const [collection, setCollection] = React.useState<LabCollection>(wanted);
  const [resultDelivery, setResultDelivery] = React.useState<ResultDelivery | null>(null);
  const [date, setDate] = React.useState(() => dayKey(new Date()));
  const [slot, setSlot] = React.useState<string | null>(null);
  const [name, setName] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [address, setAddress] = React.useState(location.address);
  const [area, setArea] = React.useState('');
  const [deliveryAddress, setDeliveryAddress] = React.useState('');
  const [started, setStarted] = React.useState<{ key: string; booking: LabBooking } | null>(null);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    const row = profile.data;
    if (!row) return;
    const full = [row.patientProfile?.firstName, row.patientProfile?.lastName]
      .filter(Boolean)
      .join(' ');
    setName((current) => current || full);
    setPhone((current) => current || row.user.phone || '');
  }, [profile.data]);

  // A new laboratory starts the choices over.
  const labId = lab?.id ?? null;
  React.useEffect(() => {
    setCollection(wanted);
    setResultDelivery(null);
    setSlot(null);
    setDate(dayKey(new Date()));
    setAddress(location.address);
    setDeliveryAddress('');
    setStarted(null);
    const guess = location.lga || location.city;
    // the place comes from the previous step; the area is the lab's own when theirs isn't listed
    const listed = lab?.homeAreas ?? [];
    setArea(
      listed.length
        ? (listed.find((entry) => entry.toLowerCase() === guess.toLowerCase()) ?? listed[0])
        : guess || lab?.branchName || ''
    );
    // Only a different laboratory restarts the step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [labId]);

  // with no place picked before, the typed delivery address prices the rider once the patient stops typing
  const [typedTo, setTypedTo] = React.useState('');
  React.useEffect(() => {
    const timer = setTimeout(() => setTypedTo(deliveryAddress.trim()), 700);
    return () => clearTimeout(timer);
  }, [deliveryAddress]);
  const deliveryTo = location.address || (resultDelivery === 'delivery' ? typedTo : '');
  // the address the patient already gave is reused for the hard copy: no asking twice
  const lastLocation = useLastLocation();
  const autoDelivery = (location.address || lastLocation.address || '').trim();
  const hasAutoDelivery = autoDelivery.length >= 5;
  const deliveryToAddress = deliveryAddress.trim() || autoDelivery;

  const input: LabQuoteInput | null = React.useMemo(
    () =>
      lab
        ? {
            branchId: lab.id,
            collection,
            ...(consultationId ? { consultationId } : {}),
            ...(resultDelivery ? { resultDelivery } : {}),
            // the rider is priced from the lab to the place picked before, so the price shows before choosing
            ...(deliveryTo ? { deliveryAddress: deliveryTo } : {}),
            ...(location.point ? { deliveryLat: location.point.lat, deliveryLng: location.point.lng } : {}),
            ...(responseId
              ? { responseId }
              : platformPackageId
                ? { platformPackageId }
                : { testIds: lab.matched.flatMap((entry) => (entry.testId ? [entry.testId] : [])) }),
          }
        : null,
    [lab, collection, resultDelivery, deliveryTo, location.point, responseId, consultationId, platformPackageId]
  );
  const quote = useLabQuote(input);
  const priced = quote.data ?? null;
  // a lab visit is a walk-in during opening hours, so only home collection picks a time
  const slots = useLabSlots(collection === 'home' ? labId : null, date, collection);

  // Keep to what the server allows for these tests.
  React.useEffect(() => {
    if (!priced) return;
    const [first] = priced.allowedCollectionOptions;
    if (first && !priced.allowedCollectionOptions.includes(collection)) setCollection(first);
    if (resultDelivery && !priced.allowedResultDelivery.includes(resultDelivery)) {
      setResultDelivery(null);
    }
  }, [priced, collection, resultDelivery]);

  React.useEffect(() => setSlot(null), [date, collection]);

  // The hard copy goes to the home address unless the patient changes it.
  React.useEffect(() => {
    if (resultDelivery !== 'delivery') return;
    setDeliveryAddress(
      (current) =>
        current ||
        (collection === 'home' && address
          ? `${address}${area ? `, ${area}` : ''}`
          : location.address)
    );
  }, [resultDelivery, collection, address, area, location.address]);

  const days = React.useMemo(
    () =>
      Array.from({ length: DAYS_AHEAD }, (_, index) =>
        dayKey(new Date(Date.now() + index * DAY_MS))
      ),
    []
  );

  const phoneCheck = validatePhone(phone);
  const problems: string[] = [];
  if (!priced) problems.push('Prices');
  if (collection === 'home' && !slot) problems.push('An arrival window');
  if (!resultDelivery) problems.push('How you get your results');
  if (name.trim().length < 2) problems.push('Patient name');
  if (!phoneCheck.valid) problems.push('A valid phone number');
  if (collection === 'home' && address.trim().length < 5) problems.push('Collection address');
  if (collection === 'home' && lab?.homeAreas.length && !area) problems.push('Collection area');
  if (resultDelivery === 'delivery' && deliveryToAddress.length < 5) {
    problems.push('Delivery address');
  }

  async function submit(onReturn?: () => void, paymentMethodId?: string) {
    if (!input || !resultDelivery || problems.length)
      throw new Error(`Still needed: ${problems.join(', ')}.`);
    const body = {
      ...input,
      collection,
      resultDelivery,
      ...(collection === 'home' && slot ? { slotStart: slot } : {}),
      contactName: name.trim(),
      contactPhone: phoneCheck.formatted,
      ...(collection === 'home' ? { address: address.trim(), ...(area ? { area } : {}) } : {}),
      ...(resultDelivery === 'delivery' ? { deliveryAddress: deliveryToAddress } : {}),
    };
    const key = JSON.stringify(body);
    setBusy(true);
    try {
      // A booking already started with these same choices is paid again, never started twice.
      const again = started?.key === key ? started.booking : null;
      const result = await bookAndPay(body, again, onReturn, paymentMethodId);
      setStarted({ key, booking: result.booking });
      return result;
    } finally {
      setBusy(false);
    }
  }

  // tests are paid on the checkout page itself, under the breakdown
  const pay = usePayChoice(priced?.pricing.totalKobo ?? null);

  return {
    lab,
    collection,
    setCollection,
    resultDelivery,
    setResultDelivery,
    date,
    setDate,
    days,
    slot,
    setSlot,
    slots,
    quote,
    priced,
    name,
    setName,
    phone,
    setPhone,
    address,
    setAddress,
    area,
    setArea,
    deliveryAddress,
    setDeliveryAddress,
    autoDelivery,
    hasAutoDelivery,
    problems,
    busy,
    submit,
    pay,
  };
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-2.5">
      <Text className="text-[15px] font-extrabold">{title}</Text>
      {children}
    </View>
  );
}

export function LabCheckoutStep({ checkout }: { checkout: LabCheckout }) {
  const { priced, lab, collection, resultDelivery } = checkout;
  if (!lab) return null;

  if (checkout.quote.isError) {
    return (
      <View className="rounded-2xl bg-muted px-4 py-5">
        <Text className="text-center text-[13px] leading-5 text-muted-foreground">
          {checkout.quote.error instanceof Error
            ? checkout.quote.error.message
            : "We couldn't price these tests. Go back and try again."}
        </Text>
      </View>
    );
  }
  // Only the very first price shows a full-screen spinner. Later re-prices (after changing the
  // sample collection or result delivery) keep the content on screen and spin on the option pressed.
  if (!priced) {
    if (!checkout.quote.isPending) return null;
    return (
      <View className="items-center py-16">
        <ActivityIndicator />
      </View>
    );
  }

  const reprice = Boolean(priced) && checkout.quote.isFetching;

  // The same date and time steps as a consultation booking: each answered step folds to a line.
  const labDays: DayOfSlots[] = checkout.days.map((key) => ({
    key,
    date: new Date(`${key}T12:00:00Z`),
    slots:
      key === checkout.date
        ? (checkout.slots.data ?? [])
            .filter((item) => item.remaining > 0)
            .map((item) => ({ id: item.start, startsAt: item.start, endsAt: item.end }))
        : [],
  }));
  const visibleSlots = labDays.find((day) => day.key === checkout.date)?.slots.length ?? 0;

  return (
    <View className="gap-6">
      <View className="gap-1">
        <Text className="text-[15px] font-bold">{`${lab.labName} · ${lab.branchName}`}</Text>
        <Text className="text-xs leading-4.5 text-muted-foreground">{lab.address}</Text>
        {priced.lines.map((line) => (
          <View key={line.name} className="mt-1 flex-row justify-between gap-3">
            <Text className="min-w-0 flex-1 text-[13px]">{line.name}</Text>
            <Text className="text-[13px] text-muted-foreground">{formatNaira(line.priceKobo)}</Text>
          </View>
        ))}
      </View>

      {collection === 'home' ? (
        <>
          <ScheduleSteps
            days={labDays}
            caption="Showing arrival windows"
            timeLoading={checkout.slots.isPending}
            dayKey={checkout.date}
            slotId={checkout.slot}
            firstNumber={1}
            onDay={checkout.setDate}
            onSlot={checkout.setSlot}
          />
          {!checkout.slots.isPending && visibleSlots === 0 ? (
            <Text className="text-[13px] leading-5 text-muted-foreground">
              No times are open on this day. Try another day.
            </Text>
          ) : null}
        </>
      ) : (
        <Block title="Visit the lab any time it's open">
          <View className="gap-2.5">
            <View className="gap-1 rounded-2xl border border-warning/40 bg-warning-soft p-3.5">
              <Text className="text-[13px] font-medium leading-5 text-warning">
                {`No appointment needed: walk in during opening hours within ${WALK_IN_DAYS} days of paying.`}
              </Text>
            </View>
            <View className="gap-1.5 rounded-2xl border border-border p-3.5">
              <Text className="mb-1 text-[13px] font-semibold">Opening hours</Text>
              {openingHoursRows(priced.facility.hours).map((row) => (
                <View key={row.days} className="flex-row items-baseline justify-between gap-3">
                  <Text className="text-[13px] text-muted-foreground">{row.days}</Text>
                  <Text className={cn('text-[13px]', row.time === 'Closed' && 'text-muted-foreground')}>
                    {row.time}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </Block>
      )}

      <Block title="How do you want your results?">
        <View className="gap-2.5">
          {priced.allowedResultDelivery.includes('collection') ? (
            <Choosable
              selected={resultDelivery === 'collection'}
              loading={reprice}
              label="Soft copy"
              onPress={() => checkout.setResultDelivery('collection')}>
              <Text className="text-[14px] font-bold">Soft copy in the app</Text>
              <Text className="text-xs text-muted-foreground">
                Free. You can collect a printed copy at the lab.
              </Text>
            </Choosable>
          ) : null}
          {priced.allowedResultDelivery.includes('delivery') ? (
            <Choosable
              selected={resultDelivery === 'delivery'}
              loading={reprice}
              label="Hard copy delivered"
              onPress={() => checkout.setResultDelivery('delivery')}>
              <Text className="text-[14px] font-bold">Printed copy delivered</Text>
              <Text className="text-xs text-muted-foreground">
                {`Brought to your address, plus a soft copy in the app${priced.fees.resultDeliveryKobo ? ` · ${formatNaira(priced.fees.resultDeliveryKobo)}` : ''}`}
              </Text>
            </Choosable>
          ) : null}
        </View>
        {resultDelivery === 'delivery' && !checkout.hasAutoDelivery ? (
          <TextField
            sheet
            label="Delivery address"
            value={checkout.deliveryAddress}
            onChangeText={checkout.setDeliveryAddress}
            autoCapitalize="words"
          />
        ) : null}
        {resultDelivery === 'delivery' && checkout.hasAutoDelivery ? (
          <Text className="text-[13px] leading-5 text-muted-foreground">
            {`Your hard copy will be delivered to ${checkout.autoDelivery}.`}
          </Text>
        ) : null}
      </Block>

      <Block title="Who is the test for?">
        <TextField
          sheet
          label="Patient name"
          value={checkout.name}
          onChangeText={checkout.setName}
          autoCapitalize="words"
          textContentType="name"
        />
        <TextField
          sheet
          label="Phone number"
          value={checkout.phone}
          onChangeText={checkout.setPhone}
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
        />
      </Block>

      <View className="gap-2">
        <PayBreakdown lines={labPayLines(priced.pricing)} totalKobo={priced.pricing.totalKobo}>
          <WalletRows pay={checkout.pay} />
        </PayBreakdown>
      </View>

      <View className="gap-3">
        <Text className="text-[15px] font-bold">How do you want to pay?</Text>
        <PayMethods pay={checkout.pay} />
      </View>
    </View>
  );
}
