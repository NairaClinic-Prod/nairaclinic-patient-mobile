import { useDashboard } from '@/api/home';
import { useLabBookingsQuery, useLabRequestsQuery } from '@/api/labs';
import { useOrdersQuery, useRequestsQuery } from '@/api/orders';
import { useBookedTests, useRequestedTests } from '@/features/care-plan/booked-tests';
import { viewLiveOrder, viewOrderPayment } from '@/features/care-plan/components/medication-row';
import { showWhyNotOrder } from '@/features/care-plan/components/why-not-order-sheet';
import { useMedicineOrderState } from '@/features/care-plan/order-state';
import { useCarePlan } from '@/features/care-plan/store';
import { isOrderable, ORDER_WINDOW_NOTE, withinOrderWindow } from '@/features/care-plan/utils';
import { referralPath } from '@/features/home/referral-path';
import { nameKey } from '@/features/lab-tests/components/lab-offers';
import { openMakeOrder } from '@/features/make-order/store';
import { showLabBooking, showLabRequest } from '@/features/orders/ui-store';
import { toast } from '@/lib/toast';
import { router, type Href } from 'expo-router';
import * as React from 'react';
import { forgetWanted, useWanted } from '../wanted';

const NOT_FOUND = "We couldn't find this on your account. It may have been removed.";

// Lives inside the signed-in app: opens the exact medicines, tests or referral a message button was about.
export function WantedHost() {
  const wanted = useWanted();
  if (!wanted) return null;
  if (wanted.kind === 'referral') return <WantedReferral key={wanted.nonce} id={wanted.id} />;
  if (wanted.kind === 'tests') return <WantedTests key={wanted.nonce} id={wanted.id} />;
  return <WantedMedicines key={wanted.nonce} id={wanted.id} />;
}

// Runs once, as soon as there is something to act on.
function useOnce(ready: boolean, run: () => void) {
  const done = React.useRef(false);
  React.useEffect(() => {
    if (!ready || done.current) return;
    done.current = true;
    run();
    forgetWanted();
  });
}

function WantedMedicines({ id }: { id: string }) {
  const plan = useCarePlan();
  const ordersQuery = useOrdersQuery();
  const requestsQuery = useRequestsQuery();
  const orders = useMedicineOrderState();
  const encounter = plan.encounters.find(
    (item) => item.prescriptionId === id || item.medications.some((med) => med.prescriptionId === id)
  );

  const ready = !ordersQuery.isFetching && !requestsQuery.isFetching && (Boolean(encounter) || plan.settled);
  useOnce(ready, () => {
    if (!encounter) return toast.error(NOT_FOUND);
    const pending = orders.pendingOrder(id);
    if (pending) return viewOrderPayment(pending);
    if (orders.isOpen(id)) return viewLiveOrder(orders.liveTarget(id));
    if (orders.isDelivered(id)) return showWhyNotOrder('These medicines were already collected, so they can’t be ordered again.');
    if (!withinOrderWindow(encounter.medicinesFromIso, 'medicine')) return showWhyNotOrder(ORDER_WINDOW_NOTE.medicine);
    if (!encounter.medications.some(isOrderable)) return showWhyNotOrder('You already have these medicines, or the course has ended.');
    openMakeOrder({ kind: 'medication', sourceId: encounter.id });
  });
  return null;
}

function WantedTests({ id }: { id: string }) {
  const plan = useCarePlan();
  const bookings = useLabBookingsQuery();
  const requests = useLabRequestsQuery();
  const booked = useBookedTests();
  const requested = useRequestedTests();
  const encounter = plan.encounters.find((item) => item.id === id);

  const ready = !bookings.isFetching && !requests.isFetching && (Boolean(encounter) || plan.settled);
  useOnce(ready, () => {
    if (!encounter) return toast.error(NOT_FOUND);
    const waiting = encounter.tests.filter((test) => test.status !== 'resulted');
    if (!waiting.length) return showWhyNotOrder('All tests here already have results.', 'test');
    const bookingOf = (name: string) => booked.get(`${encounter.id}::${name}`);
    const requestOf = (name: string) => requested.get(`${encounter.id}::${nameKey(name)}`);
    const free = waiting.filter((test) => !bookingOf(test.name) && !requestOf(test.name));
    if (free.length) {
      if (!withinOrderWindow(encounter.testsFromIso, 'test')) return showWhyNotOrder(ORDER_WINDOW_NOTE.test, 'test');
      return openMakeOrder({ kind: 'lab', sourceId: encounter.id, names: free.map((test) => test.name) });
    }
    const booking = waiting.map((test) => bookingOf(test.name)).find(Boolean);
    if (booking) return showLabBooking(booking.id);
    const requestId = waiting.map((test) => requestOf(test.name)).find(Boolean);
    if (requestId) showLabRequest(requestId);
  });
  return null;
}

function WantedReferral({ id }: { id: string }) {
  const dashboard = useDashboard();
  const referral = dashboard.data?.referrals?.find((item) => item.id === id);
  useOnce(Boolean(referral) || (!dashboard.isFetching && !dashboard.isPending), () => {
    if (referral) return router.push(referralPath(referral) as Href);
    toast.error(dashboard.isError ? "Can't reach NairaClinic. Check your connection and try again." : 'This referral is already booked or no longer open.');
  });
  return null;
}
