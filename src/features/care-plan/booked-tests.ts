import * as React from 'react';
import { useLabBookingsQuery, type LabBooking } from '@/api/labs';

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
