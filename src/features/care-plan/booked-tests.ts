import * as React from 'react';
import { useLabBookingsQuery, useLabRequestsQuery, type LabBooking } from '@/api/labs';
import { nameKey } from '@/features/lab-tests/components/lab-offers';
import { isLiveLabRequest } from '@/features/lab-tests/components/lab-request-card';

// tests covered by a live or completed booking, keyed by encounter and name, with that booking;
// cancelled bookings free the test up again
export function useBookedTests(): Map<string, LabBooking> {
  const bookings = useLabBookingsQuery();
  return React.useMemo(() => {
    const covered = new Map<string, LabBooking>();
    for (const booking of bookings.data ?? []) {
      if (booking.status === 'cancelled' || !booking.consultationId) continue;
      for (const item of booking.items ?? [])
        covered.set(`${booking.consultationId}::${item.name}`, booking);
    }
    return covered;
  }, [bookings.data]);
}

// tests inside a lab price request that is still collecting offers: keyed like booked tests, with the request id
export function useRequestedTests(): Map<string, string> {
  const requests = useLabRequestsQuery();
  return React.useMemo(() => {
    const live = new Map<string, string>();
    for (const request of requests.data ?? []) {
      if (!request.consultationId || !isLiveLabRequest(request)) continue;
      for (const name of request.tests) live.set(`${request.consultationId}::${nameKey(name)}`, request.id);
    }
    return live;
  }, [requests.data]);
}
