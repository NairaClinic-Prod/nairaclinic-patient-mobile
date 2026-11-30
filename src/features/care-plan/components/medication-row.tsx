import { openMakeOrder } from '@/features/make-order/store';
import { ActionButton } from '@/components/shared/action-button';
import { Text } from '@/components/ui/text';
import { BellPlus, PackageCheck, Pill, ShoppingBag } from 'lucide-react-native';
import * as React from 'react';
import { DEFAULT_MED_NOTE, OWNED_NOTE } from '../constants';
import { useMedicineOrderState, type MedicineOrderState } from '../order-state';
import { askOwned } from '../store';
import type { CareMedication } from '../types';
import {
  courseEnded,
  daysRemaining,
  formatDate,
  isOrderable,
  ORDER_CLOSED_HINT,
  plural,
  withinOrderWindow,
} from '../utils';
import { CareItemRow, type ItemTag } from './care-item-row';

export type MedicationHandlers = {
  onOrder?: (meds: CareMedication[]) => void;
  onRemind?: (med: CareMedication) => void;
};

type MedicationRowProps = {
  med: CareMedication;
  handlers?: MedicationHandlers;
  compact?: boolean;
  extra?: React.ReactNode;
};

// the one tag a medicine shows, most urgent state first, each with the reason behind it
export function medicationTag(med: CareMedication, orders: MedicineOrderState): ItemTag | null {
  if (med.state === 'owned')
    return { tone: 'active', label: 'You have this medicine', reason: 'You told us you already have it.' };
  if (med.state === 'ordered')
    return { tone: 'active', label: 'Ordered', reason: 'A pharmacy order has been placed for this medicine.' };
  if (orders.isPaymentPending(med))
    return { tone: 'pending', label: 'Payment pending', reason: 'An order is waiting for you to pay.' };
  if (orders.isOpen(med))
    return {
      tone: 'pending',
      label: 'Order in progress',
      reason: 'An order for this prescription is still open with a pharmacy.',
    };
  if (courseEnded(med))
    return {
      tone: 'inactive',
      label: 'Course ended',
      reason: 'The prescribed number of days is over, so there is nothing left to order.',
    };
  if (!withinOrderWindow(med.startIso, 'medicine'))
    return {
      tone: 'inactive',
      label: 'Order period passed',
      reason: 'Medicines can only be ordered for 1 month after the consultation.',
    };
  if (!isOrderable(med))
    return {
      tone: 'inactive',
      label: 'Not orderable',
      reason: "It was not added from a prescription, so it can't be ordered here.",
    };
  return { tone: 'info', label: 'Ready to order', reason: 'You can order this medicine now.' };
}

export function MedicationRow({ med, handlers, compact = false, extra }: MedicationRowProps) {
  const orders = useMedicineOrderState();
  const instruction = med.instruction.trim() || DEFAULT_MED_NOTE;
  const note = compact || med.state === 'available' ? instruction : OWNED_NOTE;
  const ended = courseEnded(med);
  const windowOpen = withinOrderWindow(med.startIso, 'medicine');
  const left = daysRemaining(med);

  const actions =
    med.state !== 'available' ? (
      <ActionButton
        label="Set reminder"
        icon={BellPlus}
        onPress={() => handlers?.onRemind?.(med)}
      />
    ) : (
      <>
        {/* always shown; greyed out when the window has closed, the course ended or an order is open */}
        <ActionButton
          label="Order"
          icon={ShoppingBag}
          disabled={!isOrderable(med) || !windowOpen || orders.isOpen(med)}
          accessibilityLabel={windowOpen ? 'Order' : `Order. ${ORDER_CLOSED_HINT}`}
          onPress={() =>
            handlers?.onOrder
              ? handlers.onOrder([med])
              : openMakeOrder({
                  kind: 'medication',
                  sourceId: med.encounterId,
                  names: [[med.name, med.strength].filter(Boolean).join(' ')],
                })
          }
        />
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
      tag={medicationTag(med, orders)}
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
