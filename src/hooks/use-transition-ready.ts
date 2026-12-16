import { useNavigation } from 'expo-router';
import * as React from 'react';
import { Platform } from 'react-native';

const FALLBACK_MS = 600;

// iOS plays the push in the system animator, so the body can build while it slides; Android slides on the
// main thread, so the body waits for the slide to finish
export function useTransitionReady() {
  const navigation = useNavigation();
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    if (ready) return;
    const event = Platform.OS === 'ios' ? 'transitionStart' : 'transitionEnd';
    const unsubscribe = navigation.addListener(event as never, () => setReady(true));
    const timer = setTimeout(() => setReady(true), FALLBACK_MS);
    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, [navigation, ready]);

  return ready;
}
