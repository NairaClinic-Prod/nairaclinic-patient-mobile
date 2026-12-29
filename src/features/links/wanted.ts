import { createStore } from '@/lib/store';

export type WantedKind = 'medicines' | 'tests' | 'referral';

// One medicine order, test order or referral a link asked for, waiting for the lists it is found in.
const store = createStore<{ kind: WantedKind; id: string; nonce: number } | null>(null);

export const useWanted = store.useValue;
export const forgetWanted = () => store.set(null);
export const openWanted = (kind: WantedKind, id: string) =>
  store.set((current) => ({ kind, id, nonce: (current?.nonce ?? 0) + 1 }));
