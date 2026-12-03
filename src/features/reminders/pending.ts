import { createStore } from '@/lib/store';
import { router } from 'expo-router';
import type { ReminderDraft } from './types';

const store = createStore({ draft: null as ReminderDraft | null });

// Opens the Reminders screen with the form already filled in, e.g. from a medicine in the care plan.
export function openReminderEditor(draft: ReminderDraft) {
  store.set({ draft });
  router.push('/reminders');
}

export function takePendingDraft(): ReminderDraft | null {
  const { draft } = store.get();
  if (draft) store.set({ draft: null });
  return draft;
}
