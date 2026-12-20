import { createStore } from '@/lib/store';

export type ToastState = { id: number; kind: 'success' | 'error'; message: string } | null;

export const toastStore = createStore<ToastState>(null);

let counter = 0;
const show = (kind: 'success' | 'error', message: string) =>
  toastStore.set({ id: ++counter, kind, message });

// A short notice at the top of the screen. A newer one replaces the one showing.
export const toast = {
  success: (message: string) => show('success', message),
  error: (message: string) => show('error', message),
  dismiss: () => toastStore.set(null),
};
