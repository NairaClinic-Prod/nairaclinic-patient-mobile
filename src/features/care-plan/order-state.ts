import { useOrdersQuery } from '@/api/orders';
import { OPEN_STATUSES } from '@/features/orders/constants';
import * as React from 'react';
import type { CareMedication } from './types';

export type MedicineOrderState = {
  isOpen: (med: CareMedication) => boolean;
  isPaymentPending: (med: CareMedication) => boolean;
};

const keyOf = (med: CareMedication) => med.prescriptionId ?? (med.external ? med.encounterId : null);

// which prescriptions already have an open order, and which of those wait for payment
export function useMedicineOrderState(): MedicineOrderState {
  const orders = useOrdersQuery();
  return React.useMemo(() => {
    const open = new Set<string>();
    const pending = new Set<string>();
    for (const order of orders.data ?? []) {
      const key = order.prescriptionId ?? order.externalRecordId;
      if (!key || !OPEN_STATUSES.includes(order.status)) continue;
      open.add(key);
      if (order.paymentPending) pending.add(key);
    }
    return {
      isOpen: (med) => {
        const key = keyOf(med);
        return Boolean(key && open.has(key));
      },
      isPaymentPending: (med) => {
        const key = keyOf(med);
        return Boolean(key && pending.has(key));
      },
    };
  }, [orders.data]);
}
