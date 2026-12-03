import { useReminders } from '@/features/reminders/hooks/use-reminders';
import type { ReminderDraft } from '@/features/reminders/types';
import { addDays, stateOf, todayKey } from '@/features/reminders/utils';
import * as React from 'react';
import { orderKeyOf, useMedicineOrderState } from './order-state';
import type { CareMedication, Encounter } from './types';
import { formatDate } from './utils';

export type MedicineReminderState = 'allowed' | 'needs-medicine' | 'already-set';

const WAT_OFFSET = 60 * 60 * 1000;
const dateKeyOf = (iso: string) =>
  new Date(new Date(iso).getTime() + WAT_OFFSET).toISOString().slice(0, 10);
const later = (a: string, b: string) => (a > b ? a : b);

// how many doses a day a frequency like "twice daily" or "every 8 hours" means
export function timesFromFrequency(frequency: string): number | null {
  const text = frequency.toLowerCase();
  const every = text.match(/every\s+(\d{1,2})\s*(?:hours?|hrs?|h)\b/);
  if (every) return Math.max(1, Math.min(6, Math.floor(24 / Number(every[1]))));
  const count = text.match(/(\d)\s*(?:x|times?)/);
  if (count) return Math.min(6, Number(count[1]));
  if (
    /\b(once|daily|od|qd|nocte|mane|at night|every day)\b/.test(text) &&
    !/twice|thrice/.test(text)
  )
    return 1;
  if (/\b(twice|bd|bid|two times)\b/.test(text)) return 2;
  if (/\b(thrice|tds|tid|three times)\b/.test(text)) return 3;
  if (/\b(qds|qid|four times)\b/.test(text)) return 4;
  return null;
}

function defaultTimes(count: number): string[] {
  const presets: Record<number, string[]> = {
    1: ['08:00'],
    2: ['08:00', '20:00'],
    3: ['08:00', '14:00', '20:00'],
    4: ['06:00', '12:00', '18:00', '22:00'],
  };
  if (presets[count]) return presets[count];
  const step = Math.floor(14 / Math.max(1, count - 1));
  return Array.from(
    { length: count },
    (_, index) => `${String(7 + index * step).padStart(2, '0')}:00`
  );
}

const sourceLine = (encounter: Encounter) =>
  encounter.external
    ? `External prescription · ${encounter.clinic || 'External prescriber'} · ${formatDate(encounter.dateIso)}`
    : `Consultation #${encounter.ref} · ${encounter.doctor} · ${formatDate(encounter.dateIso)}`;

export function draftFromMedication(med: CareMedication, encounter: Encounter): ReminderDraft {
  const startDate = later(todayKey(), dateKeyOf(med.startIso));
  const endDate = med.endIso ? later(startDate, dateKeyOf(med.endIso)) : addDays(startDate, 6);
  return {
    kind: 'medication',
    title: [med.name, med.strength].filter(Boolean).join(' '),
    dose: med.dose,
    frequency: med.frequency,
    sourceLine: sourceLine(encounter),
    times: defaultTimes(timesFromFrequency(med.frequency) ?? 1),
    repeat: 'daily',
    weekdays: [],
    startDate,
    endDate,
    note: '',
  };
}

const reminderKey = (item: { title: string; sourceLine: string }) =>
  `${item.title.trim().toLowerCase()}|${item.sourceLine.trim().toLowerCase()}`;

// medicine reminders only once the patient has the medicine, and never twice for the same one
export function useMedicineReminderState() {
  const orders = useMedicineOrderState();
  const { groups } = useReminders();
  const active = React.useMemo(
    () =>
      new Set(
        groups
          .filter((group) => stateOf(group) === 'active')
          .map((group) => reminderKey(group.meta))
      ),
    [groups]
  );
  return React.useCallback(
    (med: CareMedication, encounter: Encounter): MedicineReminderState => {
      const hasIt =
        med.state === 'owned' || (med.state === 'ordered' && orders.isDelivered(orderKeyOf(med)));
      if (!hasIt) return 'needs-medicine';
      if (active.has(reminderKey(draftFromMedication(med, encounter)))) return 'already-set';
      return 'allowed';
    },
    [orders, active]
  );
}
