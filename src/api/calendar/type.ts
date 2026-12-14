export type CalendarProvider = 'google' | 'microsoft' | 'icloud';

export type CalendarConnection = {
  provider: CalendarProvider;
  accountEmail: string | null;
  status: string;
  lastError: string | null;
};

export type CalendarConnections = {
  connections: CalendarConnection[];
  available: { google: boolean; microsoft: boolean; icloud: boolean };
};
