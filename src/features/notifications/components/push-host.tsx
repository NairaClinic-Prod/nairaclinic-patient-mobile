import { useBiometricsOffer } from '@/lib/auth/offer-biometrics';
import { openPath } from '@/lib/navigation';
import {
  askForPush,
  getPushAskedAt,
  markPushAsked,
  pushPermission,
  registerPush,
} from '@/lib/push';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import * as React from 'react';
import { AppState, Linking } from 'react-native';
import { NotificationPermissionSheet } from './notification-permission-sheet';

const ASK_AGAIN_MS = 3 * 24 * 60 * 60 * 1000;
const BLOCKED_AGAIN_MS = 14 * 24 * 60 * 60 * 1000;

// Lives inside the signed-in app: registers this phone for push, asks once in a while, and opens the right screen when a notification is tapped.
export function PushHost() {
  const [sheet, setSheet] = React.useState<'closed' | 'ask' | 'blocked'>('closed');
  const offering = useBiometricsOffer().open;
  const registered = React.useRef(false);
  const handled = React.useRef<string | null>(null);
  const last = Notifications.useLastNotificationResponse();

  const check = React.useCallback(async () => {
    const state = await pushPermission();
    if (state === 'granted') {
      if (!registered.current) registered.current = await registerPush();
      return;
    }
    const wait = state === 'blocked' ? BLOCKED_AGAIN_MS : ASK_AGAIN_MS;
    if (Date.now() - getPushAskedAt() > wait) setSheet(state === 'blocked' ? 'blocked' : 'ask');
  }, []);

  React.useEffect(() => {
    if (offering) return;
    const timer = setTimeout(check, 2500);
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') check();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [check, offering]);

  React.useEffect(() => {
    if (!last || last.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const id = last.notification.request.identifier;
    if (handled.current === id) return;
    handled.current = id;
    const path = last.notification.request.content.data?.path;
    if (typeof path === 'string' && path) openPath(path);
    else router.navigate('/notifications');
  }, [last]);

  function close() {
    markPushAsked();
    setSheet('closed');
  }

  async function allow() {
    markPushAsked();
    setSheet('closed');
    const result = await askForPush();
    if (result === 'granted') registered.current = await registerPush();
  }

  return (
    <NotificationPermissionSheet
      open={sheet !== 'closed'}
      blocked={sheet === 'blocked'}
      onAllow={allow}
      onOpenSettings={() => {
        close();
        Linking.openSettings();
      }}
      onClose={close}
    />
  );
}
