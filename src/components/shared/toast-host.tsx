import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { toast, toastStore } from '@/lib/toast';
import { CircleAlert, CircleCheck } from 'lucide-react-native';
import * as React from 'react';
import { Pressable } from 'react-native';
import Animated, { FadeOut, ReduceMotion, SlideInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const SHOW_MS = 3200;

// Mounted once at the root: shows the latest toast under the status bar, then removes it.
export function ToastHost() {
  const current = toastStore.useValue();
  const insets = useSafeAreaInsets();

  React.useEffect(() => {
    if (!current) return;
    const timer = setTimeout(toast.dismiss, SHOW_MS);
    return () => clearTimeout(timer);
  }, [current]);

  if (!current) return null;
  const failed = current.kind === 'error';
  return (
    <Animated.View
      key={current.id}
      entering={SlideInUp.duration(220).reduceMotion(ReduceMotion.System)}
      exiting={FadeOut.duration(160).reduceMotion(ReduceMotion.System)}
      pointerEvents="box-none"
      style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, zIndex: 1000 }}>
      <Pressable
        role="alert"
        onPress={toast.dismiss}
        className="flex-row items-center gap-3 rounded-2xl bg-foreground px-4 py-3.5 shadow-lg shadow-black/20">
        <Icon
          as={failed ? CircleAlert : CircleCheck}
          className={failed ? 'size-5 text-destructive' : 'size-5 text-success'}
        />
        <Text className="min-w-0 flex-1 text-[13px] font-medium text-background" numberOfLines={3}>
          {current.message}
        </Text>
      </Pressable>
    </Animated.View>
  );
}
