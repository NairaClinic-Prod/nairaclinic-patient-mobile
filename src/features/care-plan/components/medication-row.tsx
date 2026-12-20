import { openMakeOrder } from '@/features/make-order/store';
import { showOrder, showRequest } from '@/features/orders/ui-store';
import { openReminderEditor } from '@/features/reminders/pending';
import { ActionButton } from '@/components/shared/action-button';
import { Text } from '@/components/ui/text';
import { router } from 'expo-router';
import { BellPlus, BellRing, CreditCard, PackageCheck, ShoppingBag } from 'lucide-react-native';
import * as React from 'react';
import { DEFAULT_MED_NOTE, OWNED_NOTE } from '../constants';
import { orderKeyOf, useMedicineOrderState, type MedicineOrderState } from '../order-state';
import { draftFromMedication, useMedicineReminderState } from '../reminder-state';
import { askOwned } from '../store';
import type { CareMedication, Encounter } from '../types';
import {
  courseEnded,
  daysRemaining,
  formatDate,
  isOrderable,
  plural,
  withinOrderWindow,
  ORDER_WINDOW_NOTE,
} from '../utils';
import { CareItemRow, type ItemTag } from './care-item-row';
import { showWhyNotOrder } from './why-not-order-sheet';

export type MedicationHandlers = {
  onOrder?: (meds: CareMedication[]) => void;
  onRemind?: (med: CareMedication, encounter: Encounter) => void;
};

type MedicationRowProps = {
  med: CareMedication;
  encounter: Encounter;
  handlers?: MedicationHandlers;
  compact?: boolean;
  extra?: React.ReactNode;
};

// opens the Orders tab on the unpaid order so the patient can pay
export function viewOrderPayment(orderId: string) {
  router.navigate('/orders');
  setTimeout(() => showOrder(orderId), 350);
}

// opens the live request's offers, or the live order, on the Orders page
export function viewLiveOrder(target: { requestId: string } | { orderId: string } | null) {
  router.navigate('/orders');
  if (!target) return;
  setTimeout(
    () => ('requestId' in target ? showRequest(target.requestId) : showOrder(target.orderId)),
    350
  );
}

export const remindAbout = (med: CareMedication, encounter: Encounter) =>
  openReminderEditor(draftFromMedication(med, encounter));

// the one tag a medicine shows, most urgent state first, each with the reason behind it
export function medicationTag(
  med: CareMedication,
  encounter: Encounter,
  orders: MedicineOrderState
): ItemTag | null {
  const key = orderKeyOf(med);
  if (med.state === 'owned')
    return {
      tone: 'active',
      label: 'You have this medicine',
      reason: 'You told us you already have it.',
    };
  if (med.state === 'ordered')
    return {
      tone: 'active',
      label: 'Ordered',
      reason: 'A pharmacy order has been placed for this medicine.',
    };
  if (orders.pendingOrder(key))
    return {
      tone: 'pending',
      label: 'Payment pending',
      reason: 'An order is waiting for you to pay.',
    };
  if (orders.isOpen(key))
    return {
      tone: 'pending',
      label: 'Order in progress',
      reason: 'An order for these medicines is still open with a pharmacy.',
    };
  if (orders.isDelivered(key))
    return {
      tone: 'inactive',
      label: 'Collected',
      reason: 'These medicines were already collected, so they can’t be ordered again.',
    };
  if (courseEnded(med))
    return {
      tone: 'inactive',
      label: 'Course ended',
      reason: 'The prescribed number of days is over, so there is nothing left to order.',
    };
  if (!withinOrderWindow(encounter.medicinesFromIso, 'medicine'))
    return {
      tone: 'inactive',
      label: 'Order period passed',
      reason: ORDER_WINDOW_NOTE.medicine,
    };
  if (!isOrderable(med))
    return {
      tone: 'inactive',
      label: 'Not orderable',
      reason: "It was not prescribed or added from another clinic, so it can't be ordered here.",
    };
  return { tone: 'info', label: 'Ready to order', reason: 'You can order this medicine now.' };
}

export function MedicationRow({
  med,
  encounter,
  handlers,
  compact = false,
  extra,
}: MedicationRowProps) {
  const orders = useMedicineOrderState();
  const reminderState = useMedicineReminderState();
  const instruction = med.instruction.trim() || DEFAULT_MED_NOTE;
  const note = compact || med.state === 'available' ? instruction : OWNED_NOTE;
  const ended = courseEnded(med);
  const windowOpen = withinOrderWindow(encounter.medicinesFromIso, 'medicine');
  const left = daysRemaining(med);
  const key = orderKeyOf(med);
  const pending = orders.pendingOrder(key);

  const open = orders.isOpen(key);
  const delivered = orders.isDelivered(key);
  const blocked = !isOrderable(med) || !windowOpen;
  const deactivatedReason = delivered
    ? 'These medicines were already collected, so they can’t be ordered again.'
    : !windowOpen
      ? ORDER_WINDOW_NOTE.medicine
      : ended
        ? 'This course has ended.'
        : "It was not prescribed or added from another clinic, so it can't be ordered here.";
  const deactivated = delivered || blocked;

  let actions: React.ReactNode;
  if (med.state !== 'available') {
    const reminder = reminderState(med, encounter);
    actions =
      reminder === 'already-set' ? (
        <ActionButton label="Reminder set" icon={BellRing} variant="outline" disabled />
      ) : reminder === 'needs-medicine' ? (
        <ActionButton
          label="Reminder after delivery"
          icon={BellPlus}
          variant="outline"
          disabled
          accessibilityLabel="Reminder after delivery. Set a reminder once your order arrives."
        />
      ) : (
        <ActionButton
          label="Set reminder"
          icon={BellPlus}
          onPress={() => (handlers?.onRemind ?? remindAbout)(med, encounter)}
        />
      );
  } else {
    actions = (
      <>
        {pending ? (
          <ActionButton
            label="View payment status"
            icon={CreditCard}
            onPress={() => viewOrderPayment(pending)}
          />
        ) : open ? (
          <ActionButton
            label="View order"
            icon={ShoppingBag}
            onPress={() => viewLiveOrder(orders.liveTarget(key))}
          />
        ) : (
          // the button always shows; a deactivated one explains why when tapped
          <ActionButton
            label="Order"
            icon={ShoppingBag}
            accessibilityLabel={deactivated ? `Order. ${deactivatedReason}` : 'Order'}
            className={deactivated ? 'opacity-45' : undefined}
            onPress={() => {
              if (deactivated) {
                showWhyNotOrder(deactivatedReason, 'medicine');
                return;
              }
              if (handlers?.onOrder) handlers.onOrder([med]);
              else
                openMakeOrder({
                  kind: 'medication',
                  sourceId: med.encounterId,
                  names: [[med.name, med.strength].filter(Boolean).join(' ')],
                });
            }}
          />
        )}
        {ended ? null : (
          <ActionButton
            label="I have this medicine"
            icon={PackageCheck}
            variant="outline"
            onPress={() => askOwned(med)}
          />
        )}
      </>
    );
  }

  return (
    <CareItemRow
      compact={compact}
      badge={`Rx #${med.rx}`}
      title={
        <>
          {med.name}
          {med.strength ? (
            <Text className="text-base font-normal text-muted-foreground">{` ${med.strength}`}</Text>
          ) : null}
        </>
      }
      tag={medicationTag(med, encounter, orders)}
      facts={[
        { label: 'Dose', value: med.dose },
        { label: 'Frequency', value: med.frequency },
        {
          label: 'Duration',
          value: med.durationDays ? plural(med.durationDays, 'day') : 'As prescribed',
        },
        { label: 'Route', value: med.route },
        { label: 'Starts', value: formatDate(med.startIso) },
        { label: 'Ends', value: med.endIso ? formatDate(med.endIso) : '—' },
        ...(left !== null && left > 0 ? [{ label: 'Remaining', value: plural(left, 'day') }] : []),
      ]}
      note={note}
      actions={actions}
      trailing={extra}
    />
  );
}
