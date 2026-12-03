import { useOrdersQuery } from '@/api/orders';
import { OPEN_STATUSES } from '@/features/orders/constants';
import * as React from 'react';
import type { CareMedication, Encounter } from './types';

export type MedicineOrderState = {
  isOpen: (key: string | null) => boolean;
  // the unpaid order's id, or null
  pendingOrder: (key: string | null) => string | null;
  // prescriptions whose order has been delivered
  isDelivered: (key: string | null) => boolean;
};

// the key a prescription's orders are filed under: the prescription, or the record for external ones
export const orderKeyOf = (item: CareMedication | Encounter): string | null =>
  item.prescriptionId ??
  (item.external ? ('encounterId' in item ? item.encounterId : item.id) : null);

export function useMedicineOrderState(): MedicineOrderState {
  const orders = useOrdersQuery();
  return React.useMemo(() => {
    const open = new Set<string>();
    const pending = new Map<string, string>();
    const delivered = new Set<string>();
    for (const order of orders.data ?? []) {
      const key = order.prescriptionId ?? order.externalRecordId;
      if (!key) continue;
      if (order.status === 'completed') delivered.add(key);
      if (!OPEN_STATUSES.includes(order.status)) continue;
      open.add(key);
      if (order.paymentPending) pending.set(key, order.id);
    }
    return {
      isOpen: (key) => Boolean(key && open.has(key)),
      pendingOrder: (key) => (key ? (pending.get(key) ?? null) : null),
      isDelivered: (key) => Boolean(key && delivered.has(key)),
    };
  }, [orders.data]);
}
