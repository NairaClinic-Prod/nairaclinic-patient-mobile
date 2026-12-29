import { KEYS, readSecure, removeSecure, writeSecure } from '@/lib/auth/secure-storage';
import { dehydrate, hydrate, type DehydratedState, type Query } from '@tanstack/react-query';
import { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync } from 'expo-crypto';
import { File, Paths } from 'expo-file-system';
import * as Updates from 'expo-updates';
import { AppState } from 'react-native';
import { queryClient } from './query-client';

// The screens people open first. Prices, quotes, free times and forms are left out on purpose: an old copy of those misleads.
const KEEP = [
  ['home', 'dashboard'],
  ['home', 'profile'],
  ['home', 'referral'],
  ['home', 'unread'],
  ['wallet', 'account'],
  ['wallet', 'history'],
  ['transactions', 'list'],
  ['records', 'vitals'],
  ['records', 'consultations'],
  ['records', 'referrals'],
  ['records', 'care-plan'],
  ['orders', 'list'],
  ['orders', 'requests'],
  ['labs', 'bookings'],
  ['labs', 'requests'],
  ['notifications', 'list'],
  ['membership', 'me'],
  ['doctor-plans', 'mine'],
  ['reminders', 'mine'],
];
const SAVE_EVERY_MS = 5_000;
const MAX_AGE_MS = 3 * 24 * 60 * 60_000;
const MAX_CHARS = 1_500_000;
// A new version of the app may expect other fields, so it starts with a clean copy.
const VERSION = Updates.updateId ?? Updates.runtimeVersion ?? 'dev';

type Saved = { user: string; version: string; at: number; state: DehydratedState };

let owner: string | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let queue: Promise<unknown> = Promise.resolve();

const file = () => new File(Paths.cache, 'nc-screens.bin');
const oneByOne = <T>(work: () => Promise<T>): Promise<T | undefined> => {
  const next = queue.then(work).catch(() => undefined);
  queue = next;
  return next;
};

// Icons, dates and other live objects don't survive being saved as text, so answers holding them are skipped.
function isPlain(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (Array.isArray(value)) return value.every(isPlain);
  if (typeof value === 'object') {
    return Object.getPrototypeOf(value) === Object.prototype && Object.values(value).every(isPlain);
  }
  return typeof value !== 'function' && typeof value !== 'symbol' && typeof value !== 'bigint';
}

const worthKeeping = (query: Query) =>
  query.state.status === 'success' &&
  KEEP.some((key) => key.every((part, i) => query.queryKey[i] === part)) &&
  isPlain(query.state.data);

async function encryptionKey(create: boolean) {
  const known = await readSecure<string>(KEYS.screens);
  if (known) return AESEncryptionKey.import(known, 'base64');
  if (!create) return null;
  const made = await AESEncryptionKey.generate();
  await writeSecure(KEYS.screens, await made.encoded('base64'));
  return made;
}

async function save() {
  const user = owner;
  if (!user) return;
  const state = dehydrate(queryClient, { shouldDehydrateQuery: worthKeeping });
  const text = JSON.stringify({ user, version: VERSION, at: Date.now(), state } satisfies Saved);
  if (text.length > MAX_CHARS) return;
  const key = await encryptionKey(true);
  if (!key) return;
  const sealed = await aesEncryptAsync(new TextEncoder().encode(text), key);
  const bytes = await sealed.combined();
  // signed out while this was being encrypted
  if (owner !== user) return;
  const target = file();
  if (!target.exists) target.create();
  target.write(bytes);
}

function saveSoon() {
  if (timer || !owner) return;
  timer = setTimeout(() => {
    timer = null;
    void oneByOne(save);
  }, SAVE_EVERY_MS);
}

queryClient.getQueryCache().subscribe((event) => {
  if (owner && event.type === 'updated' && event.action.type === 'success') saveSoon();
});
AppState.addEventListener('change', (state) => {
  if (state === 'background' && owner) void oneByOne(save);
});

// Puts the last screens back so they show at once; each one is then refreshed from the server as usual.
export function restoreScreens(user: string) {
  return oneByOne(async () => {
    owner = user;
    const source = file();
    if (!source.exists) return;
    const key = await encryptionKey(false);
    if (!key) return source.delete();
    try {
      const plain = await aesDecryptAsync(AESSealedData.fromCombined(await source.bytes()), key);
      const saved = JSON.parse(new TextDecoder().decode(plain)) as Saved;
      const usable =
        saved.user === user && saved.version === VERSION && Date.now() - saved.at < MAX_AGE_MS;
      if (!usable) return source.delete();
      if (owner !== user) return;
      hydrate(queryClient, saved.state, { defaultOptions: { queries: { gcTime: MAX_AGE_MS } } });
    } catch {
      source.delete();
    }
  });
}

export const keepScreensFor = (user: string) => {
  owner = user;
};

// On sign-out nothing is left behind, not even the key.
export async function forgetScreens() {
  owner = null;
  if (timer) clearTimeout(timer);
  timer = null;
  await oneByOne(async () => {
    const saved = file();
    if (saved.exists) saved.delete();
    await removeSecure(KEYS.screens);
  });
}
