import * as React from 'react';
import { useLabBookingsQuery } from '@/api/labs';

// tests covered by a live or completed booking, keyed by encounter and name;
// cancelled bookings free the test up again
export function useBookedTests(): Set<string> {
  const bookings = useLabBookingsQuery();
  return React.useMemo(() => {
    const covered = new Set<string>();
    for (const booking of bookings.data ?? []) {
      if (booking.status === 'cancelled' || !booking.consultationId) continue;
      for (const item of booking.items ?? []) covered.add(`${booking.consultationId}::${item.name}`);
    }
    return covered;
  }, [bookings.data]);
}
