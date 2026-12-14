import { useOrdersQuery, useRequestsQuery } from '@/api/orders';
import { OPEN_STATUSES } from '@/features/orders/constants';
import * as React from 'react';
import type { CareMedication, Encounter } from './types';

export type MedicineOrderState = {
  isOpen: (key: string | null) => boolean;
  // the unpaid order's id, or null
  pendingOrder: (key: string | null) => string | null;
  // prescriptions whose order has been delivered
  isDelivered: (key: string | null) => boolean;
  // the live request or order for a prescription, so "View order" opens exactly that one
  liveTarget: (key: string | null) => { requestId: string } | { orderId: string } | null;
};

// the key a prescription's orders are filed under: the prescription, or the record for external ones
export const orderKeyOf = (item: CareMedication | Encounter): string | null =>
  item.prescriptionId ??
  (item.external ? ('encounterId' in item ? item.encounterId : item.id) : null);

export function useMedicineOrderState(): MedicineOrderState {
  const orders = useOrdersQuery();
  const requests = useRequestsQuery();
  return React.useMemo(() => {
    const open = new Set<string>();
    const liveRequest = new Map<string, string>();
    const liveOrder = new Map<string, string>();
    // a request still collecting offers counts as open too, not only placed orders
    for (const request of requests.data ?? []) {
      const key = request.prescriptionId ?? request.externalRecordId;
      if (!key || request.status !== 'open') continue;
      open.add(key);
      if (!liveRequest.has(key)) liveRequest.set(key, request.id);
    }
    const pending = new Map<string, string>();
    const delivered = new Set<string>();
    for (const order of orders.data ?? []) {
      const key = order.prescriptionId ?? order.externalRecordId;
      if (!key) continue;
      if (order.status === 'completed') delivered.add(key);
      if (!OPEN_STATUSES.includes(order.status)) continue;
      open.add(key);
      if (!liveOrder.has(key)) liveOrder.set(key, order.id);
      if (order.paymentPending) pending.set(key, order.id);
    }
    return {
      liveTarget: (key) => {
        if (!key) return null;
        const requestId = liveRequest.get(key);
        if (requestId) return { requestId };
        const orderId = liveOrder.get(key);
        return orderId ? { orderId } : null;
      },
      isOpen: (key) => Boolean(key && open.has(key)),
      pendingOrder: (key) => (key ? (pending.get(key) ?? null) : null),
      isDelivered: (key) => Boolean(key && delivered.has(key)),
    };
  }, [orders.data, requests.data]);
}
