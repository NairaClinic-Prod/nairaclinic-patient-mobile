const id = (value: string) => encodeURIComponent(value);

// The calendar accounts a patient connects, the same ones the website uses.
export const CALENDAR_ENDPOINTS = {
  connections: '/calendar/connections',
  connect: (provider: string) => `/calendar/${id(provider)}/connect`,
  disconnect: (provider: string) => `/calendar/connections/${id(provider)}`,
  labBooking: (bookingId: string) => `/labs/bookings/${id(bookingId)}/calendar`,
} as const;
