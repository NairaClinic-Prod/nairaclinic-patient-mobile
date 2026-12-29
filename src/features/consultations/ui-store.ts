import { createStore } from '@/lib/store';

// what the button on a message asked for, on top of just seeing the consultation
export type ConsultationAction = 'reschedule' | 'cant_come' | 'coming';

type State = { open: boolean; id: string | null; action: ConsultationAction | null };

const store = createStore<State>({ open: false, id: null, action: null });

export const useConsultationSheet = store.useValue;
export const openConsultation = (id: string, action: ConsultationAction | null = null) =>
  store.set({ open: true, id, action });
export const closeConsultation = () => store.set((state) => ({ ...state, open: false }));
