import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as WebBrowser from 'expo-web-browser';
import { request } from '../client';
import { labKeys } from '../labs';
import { CALENDAR_ENDPOINTS } from './endpoints';
import type { CalendarConnections } from './type';

export * from './type';

export const calendarKeys = { connections: ['calendar', 'connections'] as const };

export const useCalendarConnections = () =>
  useQuery({
    queryKey: calendarKeys.connections,
    queryFn: () => request<CalendarConnections>(CALENDAR_ENDPOINTS.connections),
    staleTime: 0,
  });

// Opens the provider's sign-in page; the server stores the connection when the patient allows it.
export async function connectGoogleCalendar() {
  const reply = await request<{ url?: string }>(CALENDAR_ENDPOINTS.connect('google'));
  if (!reply.url) throw new Error("Couldn't start the connection.");
  await WebBrowser.openBrowserAsync(reply.url, { dismissButtonStyle: 'close' });
}

// Puts the booking on the patient's connected calendar.
export async function addLabBookingToCalendar(
  bookingId: string,
  client: ReturnType<typeof useQueryClient>
) {
  await request<unknown>(CALENDAR_ENDPOINTS.labBooking(bookingId), { body: {} });
  await client.invalidateQueries({ queryKey: labKeys.bookings });
  await client.invalidateQueries({ queryKey: labKeys.booking(bookingId) });
}
