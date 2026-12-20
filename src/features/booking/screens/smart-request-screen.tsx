import { ActionButton } from '@/components/shared/action-button';
import { Reveal } from '@/components/shared/reveal';
import { SubScreen } from '@/components/shared/sub-screen';
import { Text } from '@/components/ui/text';
import * as Haptics from 'expo-haptics';
import * as React from 'react';
import { HeartPulse, Stethoscope } from 'lucide-react-native';
import { View } from 'react-native';
import { useSmartQuote, useSpecialties, type SmartCategory } from '@/api/booking';
import { usePlanAllowance } from '@/api/membership';
import { AddressField } from '@/features/make-order/components/address-field';
import { isLocationComplete, toDeliveryLocation } from '@/features/make-order/location';
import { EMPTY_LOCATION, type LocationDraft } from '@/features/make-order/types';
import { useLocalSearchParams } from 'expo-router';
import { Pressable } from 'react-native';
import {
  bookingMessage,
  payForBooking,
  payWithPlan,
  sendSmartRequest,
  toDocuments,
  toPhotos,
  type LocalDocument,
} from '../book';
import { BookingSuccess } from '../components/booking-success';
import { DetailsCard } from '../components/details-card';
import { KindPicker, type KindOption } from '../components/kind-picker';
import { PaymentOptions, usePayment } from '../components/payment-options';
import { PriceSummary, totalOf } from '../components/price-summary';
import { ScheduleSteps } from '../components/schedule-steps';
import { SpecialtyField, specialtyName } from '../components/specialty-field';
import { SMART_DURATION_MINS } from '../constants';
import { useEarliestBooking } from '../earliest';
import { useBookingIdentity } from '../identity';
import type { PayChoice } from '../types';
import { clock, longDay, naira, requestDays } from '../utils';

const CATEGORY_OPTIONS: KindOption<SmartCategory>[] = [
  {
    value: 'general',
    title: 'General',
    text: 'See an available doctor. No need to pick a specialist.',
    icon: Stethoscope,
  },
  {
    value: 'specialist',
    title: 'Specialist',
    text: 'Choose the kind of specialist you need.',
    icon: HeartPulse,
  },
];

export function SmartRequestScreen() {
  const params = useLocalSearchParams<{ visit?: string; specialty?: string; referral?: string }>();
  // a doctor's referral fixes the specialist and the reason
  const referralId =
    typeof params.referral === 'string' && params.referral ? params.referral : null;
  // a home visit is sent to NairaClinic, who finds the doctor; the patient only picks the time and address
  const inPerson = params.visit === 'in_person';
  const initialSpecialty = typeof params.specialty === 'string' ? params.specialty : null;
  const identity = useBookingIdentity();
  const earliest = useEarliestBooking();
  const [category, setCategory] = React.useState<SmartCategory>(
    initialSpecialty || inPerson || referralId ? 'specialist' : 'general'
  );
  const [specialty, setSpecialty] = React.useState<string | null>(initialSpecialty);
  const [visitLocation, setVisitLocation] = React.useState<LocationDraft>(EMPTY_LOCATION);
  const allowance = usePlanAllowance();
  const { isSpecialistSubscriber, planSpecialties } = allowance;
  // subscribers start on their first specialist; the picker stays locked until they ask to change it
  const [changingSpecialist, setChangingSpecialist] = React.useState(false);
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [startedOnPlan, setStartedOnPlan] = React.useState(false);
  React.useEffect(() => {
    if (!isSpecialistSubscriber || startedOnPlan || inPerson) return;
    setStartedOnPlan(true);
    setCategory('specialist');
    setSpecialty((current) => current || initialSpecialty || planSpecialties[0] || null);
  }, [isSpecialistSubscriber, startedOnPlan, inPerson, initialSpecialty, planSpecialties]);
  // Specialist plan subscribers always book a specialist, so the choice is not shown; it also stays
  // hidden while the plan is still loading so it does not flash
  const hideKinds = inPerson || Boolean(referralId) || isSpecialistSubscriber || allowance.loading;
  const specialties = useSpecialties();
  const [dayKey, setDayKey] = React.useState<string | null>(null);
  const [slotId, setSlotId] = React.useState<string | null>(null);
  const [reason, setReason] = React.useState(referralId ? 'referral' : '');
  const [symptoms, setSymptoms] = React.useState('');
  const [photos, setPhotos] = React.useState<string[]>([]);
  const [documents, setDocuments] = React.useState<LocalDocument[]>([]);
  const [picked, setPicked] = React.useState<PayChoice | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [created, setCreated] = React.useState<{ key: string; id: string } | null>(null);
  const [sent, setSent] = React.useState<[string, string][] | null>(null);

  const days = React.useMemo(() => requestDays(SMART_DURATION_MINS, earliest), [earliest]);
  const day = days.find((item) => item.key === dayKey);
  const slot = day?.slots.find((item) => item.id === slotId);
  // The prices are set by NairaClinic admins; what is shown here is what is charged.
  const quote = useSmartQuote().data;
  const rateNgn = quote
    ? category === 'specialist'
      ? quote.specialistNgn
      : quote.generalNgn
    : null;
  // the plan pays while the chosen specialist still has seats this month; after that the patient pays
  const seat =
    !inPerson && category === 'specialist' && specialty ? allowance.seats[specialty] : undefined;
  // a specialist the plan doesn't include is never covered; that visit is paid
  const offPlan =
    !inPerson &&
    category === 'specialist' &&
    Boolean(specialty) &&
    !planSpecialties.includes(specialty ?? '');
  const seatsLeft = offPlan ? 0 : Math.min(seat?.remaining ?? 0, allowance.poolLeft);
  const planCovers = inPerson
    ? isSpecialistSubscriber && allowance.planHasInPerson && allowance.inPersonLeft > 0
    : isSpecialistSubscriber && Boolean(specialty) && category === 'specialist' && seatsLeft > 0;
  const planExhausted = inPerson
    ? isSpecialistSubscriber && allowance.planHasInPerson && allowance.inPersonLeft === 0
    : isSpecialistSubscriber &&
      Boolean(specialty) &&
      category === 'specialist' &&
      !offPlan &&
      seatsLeft === 0;
  const total =
    quote && rateNgn !== null
      ? planCovers
        ? 0
        : totalOf(rateNgn, quote.serviceFeeNgn, false)
      : null;
  const payment = usePayment(total, picked);
  const categoryOptions = CATEGORY_OPTIONS.map((option) => {
    const price = quote
      ? option.value === 'specialist'
        ? quote.specialistNgn
        : quote.generalNgn
      : null;
    return price === null ? option : { ...option, text: `${option.text} ${naira(price)}.` };
  });
  const needsSpecialty = category === 'specialist' && !inPerson && !specialty;
  const missing = [
    ...(needsSpecialty ? ['Specialist'] : []),
    ...(inPerson && !isLocationComplete(visitLocation) ? ['Address for the visit'] : []),
    ...(!slot ? ['A time'] : []),
    ...(slot && !reason ? ['Reason for visit'] : []),
  ];

  async function send() {
    if (!slot) return;
    setBusy(true);
    setError(null);
    const key = `${slot.id}|${category}|${specialty ?? ''}|${inPerson ? visitLocation.address : ''}`;
    try {
      let id = created?.key === key ? created.id : null;
      if (!id) {
        const reply = await sendSmartRequest({
          type: 'video',
          category,
          specialty: category === 'specialist' ? specialty : null,
          ...(inPerson
            ? { visit: 'in_person' as const, visitAddress: toDeliveryLocation(visitLocation) }
            : {}),
          durationMins: SMART_DURATION_MINS,
          scheduledAtUtc: slot.startsAt,
          reason,
          ...(referralId ? { referralId } : {}),
          symptoms,
          photos: toPhotos(photos),
          documents: toDocuments(documents),
          identity: { name: identity.name, age: identity.age, sex: identity.sex },
        });
        id = reply.consultationId;
        setCreated({ key, id });
      }
      // the plan's seats cover it, so there is nothing to pay
      const result = planCovers
        ? await payWithPlan(id)
        : await payForBooking(id, { paymentMethodId: payment.paymentMethodId });
      if (result.status === 'booked') {
        setSent([
          ['Doctor', 'Next available'],
          [
            'Type',
            inPerson
              ? 'Home visit'
              : category === 'specialist'
                ? `Specialist · ${specialtyName(specialty, specialties.data)}`
                : 'General consultation',
          ],
          ['Date', longDay(new Date(slot.startsAt))],
          ['Time', `${clock(slot.startsAt)} – ${clock(slot.endsAt)}`],
        ]);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        setError(result.message);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } catch (failure) {
      setError(bookingMessage(failure));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <SubScreen title="Request sent">
        <BookingSuccess
          title="Request sent"
          text="Approved doctors who match your request can now accept it. We'll tell you the moment one does."
          rows={sent}
        />
      </SubScreen>
    );
  }

  const retrying = Boolean(
    slot &&
    created?.key ===
      `${slot.id}|${category}|${specialty ?? ''}|${inPerson ? visitLocation.address : ''}` &&
    error
  );
  const footer = (
    <View className="gap-2 rounded-3xl bg-card p-3">
      {error ? (
        <Text role="alert" className="text-center text-xs leading-4.5 text-destructive">
          {error}
        </Text>
      ) : null}
      {missing.length ? (
        <Text className="text-center text-xs text-muted-foreground">{`Still needed: ${missing.join(', ')}`}</Text>
      ) : null}
      <ActionButton
        size="md"
        label={
          busy
            ? 'Processing…'
            : slot
              ? retrying
                ? 'Try payment again'
                : planCovers
                  ? 'Send request · covered by your plan'
                  : 'Send request'
              : 'Choose a time'
        }
        disabled={busy || missing.length > 0}
        onPress={send}
      />
    </View>
  );

  return (
    <SubScreen
      title={inPerson ? 'Book a home visit' : 'Next available doctor'}
      description={
        inPerson
          ? 'Have a NairaClinic specialist visit you at home. Choose the time and address and we take care of the rest.'
          : "Tell us what's going on and we'll route it to approved doctors who can attend to you."
      }
      footer={footer}>
      <View className="gap-4">
        {inPerson ? (
          <View className="gap-3 rounded-2xl bg-card p-4">
            <Text className="text-[15px] font-bold">Where should the doctor come?</Text>
            <AddressField
              label="Address for the visit"
              value={visitLocation}
              onChange={setVisitLocation}
            />
            {isSpecialistSubscriber ? (
              <Text className="text-xs leading-4.5 text-muted-foreground">
                {planCovers
                  ? `Covered by your plan: ${allowance.inPersonLeft} home visit${allowance.inPersonLeft === 1 ? '' : 's'} left this month.`
                  : planExhausted
                    ? 'You have used your included home visits this month. This visit is paid.'
                    : 'This visit is paid.'}
              </Text>
            ) : null}
          </View>
        ) : (
          <View className="gap-3 rounded-2xl bg-card p-4">
            {hideKinds ? null : (
              <>
                <Text className="text-[15px] font-bold">What kind of consultation?</Text>
                <KindPicker<SmartCategory>
                  options={categoryOptions}
                  value={category}
                  onChange={(next) => {
                    setCategory(next);
                    if (next === 'general') setSpecialty(null);
                  }}
                />
              </>
            )}
            {category === 'specialist' ? (
              <SpecialtyField
                value={specialty}
                onChange={setSpecialty}
                planSpecialties={isSpecialistSubscriber ? planSpecialties : null}
                disabled={Boolean(referralId) || (isSpecialistSubscriber && !changingSpecialist)}
                open={pickerOpen}
                onOpenChange={setPickerOpen}
              />
            ) : null}
            {isSpecialistSubscriber && category === 'specialist' ? (
              <View className="flex-row items-start justify-between gap-3">
                <Text className="flex-1 text-xs leading-4.5 text-muted-foreground">
                  {offPlan
                    ? "Not covered by your plan: you didn't pay for this specialist, so this visit is paid separately."
                    : seat
                      ? planCovers
                        ? `Covered by your plan: ${seat.remaining} of ${seat.included} consultation${seat.included === 1 ? '' : 's'} left with this specialist this month.`
                        : 'You have used your included consultations with this specialist this month. This visit is paid.'
                      : 'Choose the specialist you need.'}
                </Text>
                {changingSpecialist || referralId ? null : (
                  <Pressable
                    hitSlop={8}
                    accessibilityRole="button"
                    disabled={allowance.loading || !specialties.data?.length}
                    onPress={() => {
                      setChangingSpecialist(true);
                      setPickerOpen(true);
                    }}>
                    <Text className="text-[13px] font-semibold text-primary">
                      Change specialist
                    </Text>
                  </Pressable>
                )}
              </View>
            ) : null}
          </View>
        )}

        <ScheduleSteps
          days={days}
          durationMins={SMART_DURATION_MINS}
          dayKey={dayKey}
          slotId={slotId}
          firstNumber={1}
          onDay={(key) => {
            setDayKey(key);
            setSlotId(null);
          }}
          onSlot={setSlotId}
        />

        {slot ? (
          <>
            <Reveal>
              <DetailsCard
                identity={identity}
                reason={reason}
                onReason={setReason}
                reasonLocked={Boolean(referralId)}
                symptoms={symptoms}
                onSymptoms={setSymptoms}
                photos={photos}
                onPhotos={setPhotos}
                documents={documents}
                onDocuments={setDocuments}
              />
            </Reveal>
            {quote && rateNgn !== null ? (
              <PriceSummary
                label={
                  inPerson
                    ? 'Home visit'
                    : category === 'specialist'
                      ? 'Specialist consultation'
                      : 'General consultation'
                }
                feeNgn={rateNgn}
                serviceFeeNgn={quote.serviceFeeNgn}
                included={planCovers}
                promo=""
                onPromo={() => undefined}
                allowPromo={false}
              />
            ) : null}
            {planCovers ? null : <PaymentOptions payment={payment} onChoice={setPicked} />}
            <Text className="px-1 text-center text-xs leading-4.5 text-muted-foreground">
              {inPerson && planCovers
                ? "No payment needed. Your plan covers this home visit. We'll confirm a doctor for you."
                : inPerson && planExhausted
                  ? "You have used your included home visits this month, so this visit is paid. After payment we'll confirm a doctor for you."
                  : inPerson
                    ? "After payment we'll confirm a doctor for your visit."
                    : planCovers
                      ? "No payment needed. Your plan covers this visit, and you only pay once a specialist's included consultations run out."
                      : offPlan && isSpecialistSubscriber
                        ? "This specialist isn't part of your plan, so this visit is paid. After payment, approved doctors who match your request can accept it and attend to you."
                        : planExhausted
                          ? 'Your included consultations with this specialist are used up for the month, so this visit is paid. After payment, approved doctors who match your request can accept it and attend to you.'
                          : 'Your wallet is used first, and you only pay the rest. Approved doctors who match can then accept your request and attend to you.'}
            </Text>
          </>
        ) : null}
      </View>
    </SubScreen>
  );
}
