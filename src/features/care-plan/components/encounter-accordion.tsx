import { pdfKeys } from '../documents';
import { PdfButton } from './pdf-button';
import { openMakeOrder } from '@/features/make-order/store';
import { ActionButton } from '@/components/shared/action-button';
import { Reveal } from '@/components/shared/reveal';
import { StatusPill } from '@/components/shared/status-pill';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import {
  BellPlus,
  CalendarDays,
  CreditCard,
  ChevronDown,
  Download,
  FileText,
  FlaskConical,
  HeartPulse,
  KeyRound,
  Lock,
  Pill,
  ShoppingBag,
  Upload,
  UserRound,
} from 'lucide-react-native';
import { ITEM_ENTER, ITEM_EXIT, LIST_LAYOUT } from '@/lib/motion';
import * as React from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { ISSUED_BY } from '../constants';
import type { CareMedication, CarePlanTab, Encounter } from '../types';
import {
  formatDate,
  isOrderable,
  ORDER_WINDOW_NOTE,
  plural,
  withinOrderWindow,
} from '../utils';
import { orderKeyOf, useMedicineOrderState } from '../order-state';
import { useMedicineReminderState } from '../reminder-state';
import {
  MedicationRow,
  remindAbout,
  viewLiveOrder,
  viewOrderPayment,
  type MedicationHandlers,
} from './medication-row';
import { SectionCard } from './section-card';
import { TestRow, type TestHandlers } from './test-row';
import { showWhyNotOrder } from './why-not-order-sheet';

const TURN = {
  damping: 30,
  stiffness: 260,
  mass: 0.7,
  overshootClamping: true,
  reduceMotion: ReduceMotion.System,
};

function Chevron({ expanded }: { expanded: boolean }) {
  const turn = useSharedValue(expanded ? 1 : 0);

  React.useEffect(() => {
    turn.set(withSpring(expanded ? 1 : 0, TURN));
  }, [expanded, turn]);

  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get() * 180}deg` }] }));

  return (
    <Animated.View style={style}>
      <Icon as={ChevronDown} className="size-4 text-muted-foreground" />
    </Animated.View>
  );
}

export type EncounterHandlers = MedicationHandlers &
  TestHandlers & {
    onPrescription?: (encounter: Encounter) => void;
    onRemindEncounter?: (encounter: Encounter) => void;
    onTestForm?: (encounter: Encounter) => void;
    onUploadResults?: (encounter: Encounter) => void;
    onLabLink?: (encounter: Encounter) => void;
    onOrderTests?: (encounter: Encounter) => void;
  };

type EncounterAccordionProps = {
  encounters: Encounter[];
  tab: CarePlanTab;
  open: string | null;
  // scrolls the page to this one
  revealId?: string | null;
  onToggle: (id: string) => void;
  handlers?: EncounterHandlers;
};

// orders only what can still be ordered: open, delivered, and paid-for medicines stay out
function EncounterOrderButton({
  encounter,
  orderable,
  handlers,
}: {
  encounter: Encounter;
  orderable: CareMedication[];
  handlers?: Pick<MedicationHandlers, 'onOrder'>;
}) {
  const orders = useMedicineOrderState();
  const actionable = orderable.filter((med) => {
    const key = orderKeyOf(med);
    return !orders.isOpen(key) && !orders.isDelivered(key) && !orders.pendingOrder(key);
  });
  const windowOpen = withinOrderWindow(encounter.medicinesFromIso, 'medicine');
  const allGone = orderable.length > 0 && actionable.length === 0;
  const blocked = actionable.length === 0 || !windowOpen;
  const reason = allGone
    ? 'Every medicine here is already ordered, delivered, or being paid for.'
    : !windowOpen
      ? ORDER_WINDOW_NOTE.medicine
      : undefined;
  // like a single medicine: unpaid shows its payment, a live request or order opens that one
  const key = orderKeyOf(encounter);
  const pending = orders.pendingOrder(key);
  if (pending)
    return (
      <ActionButton
        label="View payment status"
        icon={CreditCard}
        onPress={() => viewOrderPayment(pending)}
      />
    );
  if (orders.isOpen(key))
    return (
      <ActionButton
        label="View order"
        icon={ShoppingBag}
        onPress={() => viewLiveOrder(orders.liveTarget(key))}
      />
    );
  return (
    <ActionButton
      label="Order medicines"
      icon={ShoppingBag}
      accessibilityLabel={blocked && reason ? `Order medicines. ${reason}` : 'Order medicines'}
      className={blocked ? 'opacity-45' : undefined}
      onPress={() => {
        if (blocked) {
          if (reason) showWhyNotOrder(reason, 'medicine');
          return;
        }
        if (handlers?.onOrder) handlers.onOrder(actionable);
        else
          openMakeOrder({
            kind: 'medication',
            sourceId: encounter.id,
            names: actionable.map((med) => [med.name, med.strength].filter(Boolean).join(' ')),
          });
      }}
    />
  );
}

// a deactivated order button explains why when tapped
function EncounterTestsButton({
  encounter,
  handlers,
}: {
  encounter: Encounter;
  handlers?: { onOrderTests?: (encounter: Encounter) => void };
}) {
  const windowOpen = withinOrderWindow(encounter.testsFromIso, 'test');
  const anyAwaiting = encounter.tests.some((test) => test.status !== 'resulted');
  const blocked = !windowOpen || !anyAwaiting;
  const reason = !windowOpen
    ? ORDER_WINDOW_NOTE.test
    : !anyAwaiting
      ? 'All tests here already have results.'
      : undefined;
  return (
    <ActionButton
      label="Order tests"
      icon={ShoppingBag}
      accessibilityLabel={blocked && reason ? `Order tests. ${reason}` : 'Order tests'}
      className={blocked ? 'opacity-45' : undefined}
      onPress={() => {
        if (blocked) {
          if (reason) showWhyNotOrder(reason, 'test');
          return;
        }
        if (handlers?.onOrderTests) handlers.onOrderTests(encounter);
        else openMakeOrder({ kind: 'lab', sourceId: encounter.id });
      }}
    />
  );
}

export function EncounterAccordion({
  encounters,
  tab,
  open,
  revealId,
  onToggle,
  handlers,
}: EncounterAccordionProps) {
  const orders = useMedicineOrderState();
  const reminderState = useMedicineReminderState();
  return (
    <View className="gap-4">
      {encounters.map((encounter) => {
        const expanded = open === encounter.id;
        const orderable = encounter.medications.filter(isOrderable);
        const prescriptionKey = orderKeyOf(encounter);
        const pendingOrder = orders.pendingOrder(prescriptionKey);
        const remindable = encounter.medications.filter(
          (med) => reminderState(med, encounter) === 'allowed'
        );
        return (
          <Animated.View
            key={encounter.id}
            layout={LIST_LAYOUT}
            className="overflow-hidden rounded-2xl border border-border bg-card">
            <Reveal enabled={revealId === encounter.id}>
              <Pressable
                role="button"
                accessibilityState={{ expanded }}
                onPress={() => onToggle(encounter.id)}
                className="flex-row items-start gap-3 p-5 active:opacity-70">
                <View className="min-w-0 flex-1 gap-2">
                  <View className="flex-row items-center justify-between gap-3">
                    <View className="min-w-0 flex-1 flex-col items-start gap-1.5">
                      <Text className="text-[15px] leading-5 font-bold">{encounter.heading}</Text>
                      <StatusPill tone={encounter.external ? 'pending' : 'active'}>
                        {encounter.external
                          ? 'External record · Added by you'
                          : 'NairaClinic consultation'}
                      </StatusPill>
                    </View>
                    <View className="size-7 items-center justify-center rounded-full border border-border">
                      <Chevron expanded={expanded} />
                    </View>
                  </View>
                  <View className="gap-1.5">
                    {/* Encounter reference and doctor */}
                    <View className="w-full flex-row items-center justify-between gap-3">
                      <View className="min-w-0 flex-1 flex-row items-center gap-1.5">
                        <Icon as={CalendarDays} className="size-3.5 shrink-0 text-muted-foreground" />
                        <Text className="flex-1 text-xs text-muted-foreground" numberOfLines={1}>
                          {`${formatDate(encounter.dateIso)}`}
                        </Text>
                      </View>

                      {/* Doctor/clinic */}
                      <View className="min-w-0 flex-1 flex-row items-center gap-1.5">
                        <Icon as={UserRound} className="size-3.5 shrink-0 text-muted-foreground" />
                        <Text
                          className="shrink text-xs text-muted-foreground"
                          numberOfLines={1}
                          ellipsizeMode="tail">
                          {encounter.external
                            ? encounter.clinic || 'External prescriber'
                            : encounter.doctor}
                        </Text>
                      </View>
                    </View>

                    {/* Diagnosis gets its own full-width line */}
                    <View className="flex-row items-start gap-1.5">
                      <Icon
                        as={HeartPulse}
                        className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
                      />
                      <Text className="min-w-0 flex-1 text-sm leading-5">
                        <Text className="text-sm font-medium text-muted-foreground">Diagnosis: </Text>
                        {encounter.diagnosis ? (
                          <Text className="text-sm text-foreground">{encounter.diagnosis}</Text>
                        ) : (
                          <Text className="text-sm text-muted-foreground italic">Not recorded</Text>
                        )}
                      </Text>
                    </View>

                    {/* Medications and tests */}
                    <View className="w-full flex-row items-center gap-3">
                      {encounter.medications.length > 0 ? (
                        <View className="min-w-0 flex-1 flex-row items-center gap-1.5">
                          <Icon as={Pill} className="size-3.5 text-muted-foreground" />
                          <Text className="text-xs text-muted-foreground">
                            {plural(encounter.medications.length, 'medication')}
                          </Text>
                        </View>
                      ) : null}

                      {encounter.tests.length > 0 ? (
                        <View className="min-w-0 flex-1 flex-row items-center gap-1.5">
                          <Icon as={FlaskConical} className="size-3.5 text-muted-foreground" />
                          <Text className="text-xs text-muted-foreground">
                            {plural(encounter.tests.length, 'test')}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                </View>
              </Pressable>
            </Reveal>

            {expanded ? (
              <Animated.View
                entering={ITEM_ENTER}
                exiting={ITEM_EXIT}
                className="border-t border-border">
                {tab !== 'test' && encounter.medications.length ? (
                  <SectionCard
                    title="Medicines"
                    count={encounter.medications.length}
                    actions={
                      <>
                        {pendingOrder ? (
                          <ActionButton
                            label="View payment status"
                            icon={CreditCard}
                            onPress={() => viewOrderPayment(pendingOrder)}
                          />
                        ) : (
                          <EncounterOrderButton
                            encounter={encounter}
                            orderable={orderable}
                            handlers={handlers}
                          />
                        )}
                        <PdfButton
                          pdfKey={pdfKeys.prescription(encounter.id)}
                          label="Prescription"
                          icon={FileText}
                          variant="outline"
                          onPress={() => handlers?.onPrescription?.(encounter)}
                        />
                        <ActionButton
                          label="Set reminders"
                          icon={BellPlus}
                          variant="outline"
                          disabled={!remindable.length}
                          onPress={() =>
                            handlers?.onRemindEncounter
                              ? handlers.onRemindEncounter(encounter)
                              : remindAbout(remindable[0]!, encounter)
                          }
                        />
                      </>
                    }>
                    {encounter.medications.map((med) => (
                      <MedicationRow
                        key={med.id}
                        med={med}
                        encounter={encounter}
                        handlers={handlers}
                      />
                    ))}
                  </SectionCard>
                ) : null}
                {tab !== 'medication' && encounter.tests.length ? (
                  <SectionCard
                    title="Lab & diagnostic tests"
                    tone="test"
                    count={encounter.tests.length}
                    actions={
                      <>
                        <EncounterTestsButton encounter={encounter} handlers={handlers} />
                        <PdfButton
                          pdfKey={pdfKeys.tests(encounter.id)}
                          label="Download test form"
                          icon={Download}
                          variant="outline"
                          onPress={() => handlers?.onTestForm?.(encounter)}
                        />
                        <ActionButton
                          label="Upload results"
                          icon={Upload}
                          variant="outline"
                          onPress={() => handlers?.onUploadResults?.(encounter)}
                        />
                        <ActionButton
                          label="Lab upload link"
                          icon={KeyRound}
                          variant="outline"
                          onPress={() => handlers?.onLabLink?.(encounter)}
                        />
                      </>
                    }>
                    {encounter.tests.map((test) => (
                      <TestRow
                        key={test.id}
                        test={test}
                        encounter={encounter}
                        handlers={handlers}
                      />
                    ))}
                  </SectionCard>
                ) : null}
                <View className="flex-row items-center gap-1.5 border-t border-border px-4 py-3">
                  <Icon as={Lock} className="size-3.5 text-muted-foreground" />
                  <Text className="flex-1 text-xs text-muted-foreground">
                    {encounter.external
                      ? `Added by you${encounter.clinic ? ` · ${encounter.clinic}` : ''}`
                      : `${ISSUED_BY[tab]} ${encounter.doctor} · Consultation #${encounter.ref}`}
                  </Text>
                </View>
              </Animated.View>
            ) : null}
          </Animated.View>
        );
      })}
    </View>
  );
}
