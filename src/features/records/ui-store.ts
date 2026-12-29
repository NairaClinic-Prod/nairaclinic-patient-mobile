import { createStore } from '@/lib/store';

const store = createStore({ visitId: null as string | null });

export const useVisitOpener = store.useValue;
export const clearVisitOpener = () => store.set({ visitId: null });

// Asks the Health records tab to open one visit in the care plan.
export const showVisit = (visitId: string) => store.set({ visitId });
