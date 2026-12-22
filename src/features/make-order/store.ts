import { createStore } from '@/lib/store';
import { isLocationComplete } from './location';
import { EMPTY_LOCATION, type LocationDraft, type OrderKind } from './types';

export type MakeOrderRequest = {
  open: boolean;
  nonce: number;
  kind: OrderKind | null;
  sourceId: string | null;
  names: string[] | null;
  // a reorder: the source is found by its prescription, and each medicine starts at its earlier pack count
  prescriptionId: string | null;
  packs: Record<string, number> | null;
};

const store = createStore<MakeOrderRequest>({
  open: false,
  nonce: 0,
  kind: null,
  sourceId: null,
  names: null,
  prescriptionId: null,
  packs: null,
});

export const useMakeOrderRequest = store.useValue;

type OpenOptions = {
  kind?: OrderKind;
  sourceId?: string;
  names?: string[];
  prescriptionId?: string;
  packs?: Record<string, number>;
};

// Anything can start an order: a bare call asks "medicines or a test?", a kind skips that, a source and names preselect.
export function openMakeOrder(options: OpenOptions = {}) {
  store.set((state) => ({
    open: true,
    nonce: state.nonce + 1,
    kind: options.kind ?? null,
    sourceId: options.sourceId ?? null,
    names: options.names ?? null,
    prescriptionId: options.prescriptionId ?? null,
    packs: options.packs ?? null,
  }));
}

export type ReorderSource = {
  prescriptionId: string | null;
  externalRecordId: string | null;
  items: { name: string; quantity: number }[];
};

// "Reorder" starts the medicine order again at its first step, with the earlier medicines and packs ticked.
export function openReorder(from: ReorderSource) {
  const packs: Record<string, number> = {};
  for (const item of from.items) packs[item.name] = (packs[item.name] ?? 0) + Math.max(1, item.quantity);
  openMakeOrder({
    kind: 'medication',
    ...(from.externalRecordId
      ? { sourceId: from.externalRecordId }
      : from.prescriptionId
        ? { prescriptionId: from.prescriptionId }
        : {}),
    names: Object.keys(packs),
    packs,
  });
}

export function closeMakeOrder() {
  store.set((state) => ({ ...state, open: false }));
}

// the last finished delivery address, so repeat orders stop asking for it;
// only a finished pick is kept, never a half-typed one. account-scoped, so it
// leaves with the sign-out.
const lastLocationStore = createStore<LocationDraft>(EMPTY_LOCATION, {
  persist: 'last-location',
  scope: 'account',
});

export function lastLocationNow(): LocationDraft {
  return lastLocationStore.get();
}

export const useLastLocation = lastLocationStore.useValue;

export function rememberLastLocation(next: LocationDraft) {
  if (isLocationComplete(next)) lastLocationStore.set(next);
}
