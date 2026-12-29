import { linksApi } from '@/api/links';
import { keepLink, openGuestPage } from '@/features/links/message-link';
import { getSession } from '@/lib/auth/session';
import { goToMain } from '@/lib/navigation';
import { toast } from '@/lib/toast';
import { router, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { ActivityIndicator, View } from 'react-native';

// Where a WhatsApp button lands in the app: the same address the website uses, /go/<code>.
export default function MessageLinkScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();

  React.useEffect(() => {
    if (!code) return router.replace('/');
    const { status } = getSession();
    if (status === 'signedIn' || status === 'locked') {
      keepLink(code);
      if (router.canDismiss()) goToMain('/home');
      else router.replace('/home');
      return;
    }
    let left = false;
    linksApi
      .describe(code, false)
      .then(async (link) => {
        if (left) return;
        if (link.mode === 'guest') {
          await openGuestPage(link);
          return router.replace('/');
        }
        keepLink(code);
        router.replace('/auth/login');
      })
      .catch((error: unknown) => {
        if (left) return;
        toast.error(error instanceof Error ? error.message : 'This link has expired or is not valid.');
        router.replace('/');
      });
    return () => {
      left = true;
    };
  }, [code]);

  return (
    <View className="flex-1 items-center justify-center bg-background">
      <ActivityIndicator />
    </View>
  );
}
