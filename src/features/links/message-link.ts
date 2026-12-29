import { linksApi, type MessageLink } from '@/api/links';
import { openWebPath } from '@/lib/deep-link';
import { SITE_URL } from '@/lib/env';
import { createStore } from '@/lib/store';
import { toast } from '@/lib/toast';
import * as WebBrowser from 'expo-web-browser';

// The WhatsApp link waiting to be opened once the patient is signed in and the main pages are showing.
const waiting = createStore<string | null>(null);
export const useWaitingLink = waiting.useValue;
export const keepLink = (code: string) => waiting.set(code);
export const forgetLink = () => waiting.set(null);

const isSitePath = (path: string) =>
  path.startsWith('/') && !path.startsWith('//') && !path.includes('\\');

// A page that needs no account opens on the website, inside the app.
export const openGuestPage = (link: MessageLink) =>
  isSitePath(link.path)
    ? WebBrowser.openBrowserAsync(`${SITE_URL}${link.path}`, { dismissButtonStyle: 'close' })
    : Promise.resolve(null);

export async function openLinkSignedIn(code: string) {
  try {
    const link = await linksApi.describe(code, true);
    if (link.sameUser && isSitePath(link.path)) return openWebPath(link.path);
    if (link.mode === 'guest') return void (await openGuestPage(link));
    toast.error(
      `This link is for another account. Sign out, then sign in with ${link.phoneHint ?? 'the number it was sent to'}.`
    );
  } catch (error) {
    toast.error(error instanceof Error ? error.message : 'This link has expired or is not valid.');
  }
}
