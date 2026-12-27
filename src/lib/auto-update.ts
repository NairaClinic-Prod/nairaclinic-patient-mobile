import { isMainPath } from '@/lib/navigation';
import { THEME } from '@/lib/theme';
import * as Notifications from 'expo-notifications';
import { usePathname } from 'expo-router';
import * as Updates from 'expo-updates';
import * as React from 'react';
import { AppState } from 'react-native';
import { useUniwind } from 'uniwind';

const AWAY_MS = 60 * 1000;
const APPLY_WITHIN_MS = 8 * 1000;

let holds = 0;
let ready = false;

// Keeps an update from restarting the app until the returned function is called, e.g. during a payment.
export function holdUpdates() {
  holds += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    holds -= 1;
  };
}

async function download() {
  if (ready) return true;
  const found = await Updates.checkForUpdateAsync();
  if (!found.isAvailable && !found.isRollBackToEmbedded) return false;
  await Updates.fetchUpdateAsync();
  ready = true;
  return true;
}

// Loads a new version by itself when someone comes back after a minute away. It waits for the next time if they
// have a sheet, payment or inner page open, or came in from a notification. A cold start is handled natively (app.json).
export function useAutoUpdate() {
  const path = React.useRef('');
  path.current = usePathname();
  const { theme } = useUniwind();
  const background = React.useRef('');
  background.current = THEME[theme === 'dark' ? 'dark' : 'light'].background;

  React.useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;
    let leftAt = 0;
    let tappedAt = 0;

    const back = async () => {
      const backAt = Date.now();
      const away = leftAt ? backAt - leftAt : 0;
      const cameFor = leftAt;
      leftAt = 0;
      if (!(await download()) || away < AWAY_MS) return;
      const late = Date.now() - backAt > APPLY_WITHIN_MS;
      if (late || holds > 0 || tappedAt > cameFor || !isMainPath(path.current)) return;
      if (AppState.currentState !== 'active') return;
      await Updates.reloadAsync({
        reloadScreenOptions: { backgroundColor: background.current, fade: true },
      });
    };

    const taps = Notifications.addNotificationResponseReceivedListener(() => {
      tappedAt = Date.now();
    });
    const state = AppState.addEventListener('change', (next) => {
      if (next === 'background') leftAt = Date.now();
      else if (next === 'active') back().catch(() => undefined);
    });
    return () => {
      taps.remove();
      state.remove();
    };
  }, []);
}
