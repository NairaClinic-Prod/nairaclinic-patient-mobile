import { notificationsApi } from '@/api/notifications';
import { send } from '@/api/http';
import { createStore } from '@/lib/store';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export type PushPermission = 'granted' | 'ask' | 'blocked';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// the buttons under a notification; the ids match what the server sends as the category
export async function registerPushCategories() {
  const labels: Record<string, string> = {
    patient_pay: 'Pay now',
    patient_continue: 'Continue',
    patient_reschedule: 'Pick a new time',
    patient_view: 'View',
  };
  for (const [category, buttonTitle] of Object.entries(labels)) {
    await Notifications.setNotificationCategoryAsync(category, [
      { identifier: 'open', buttonTitle, options: { opensAppToForeground: true } },
    ]).catch(() => undefined);
  }
}

const device = createStore<{ token: string | null; askedAt: number }>(
  { token: null, askedAt: 0 },
  { persist: 'push-device', scope: 'device' }
);

export const getPushAskedAt = () => device.get().askedAt;
export const markPushAsked = () => device.set((state) => ({ ...state, askedAt: Date.now() }));

export async function pushPermission(): Promise<PushPermission> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return 'granted';
  return current.canAskAgain ? 'ask' : 'blocked';
}

export async function askForPush(): Promise<PushPermission> {
  const reply = await Notifications.requestPermissionsAsync();
  if (reply.granted) return 'granted';
  return reply.canAskAgain ? 'ask' : 'blocked';
}

// makes the Android channel, gets this phone's token and tells the server about it
export async function registerPush(): Promise<boolean> {
  try {
    await registerPushCategories();
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'NairaClinic',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#0e6264',
      });
    }
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    const { data: token } = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
    await notificationsApi.registerDevice({
      token,
      platform: Platform.OS === 'ios' ? 'ios' : 'android',
    });
    device.set((state) => ({ ...state, token }));
    return true;
  } catch {
    return false;
  }
}

// on sign-out this phone stops getting that patient's alerts
export async function forgetPush(bearer: string) {
  const { token } = device.get();
  if (!token) return;
  await send('/notifications/unregister-device', { bearer, body: { token } }).catch(() => undefined);
  device.set((state) => ({ ...state, token: null }));
}
