import { PressableScale } from '@/components/shared/pressable-scale';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { SCREEN_PADDING_X } from '@/constants/ui';
import { biometricLabel, biometricSupport, type BiometricKind } from '@/lib/auth/biometrics';
import { signOut, unlockSession } from '@/lib/auth/session';
import { Fingerprint, ScanFace } from 'lucide-react-native';
import * as React from 'react';
import { Image, Keyboard, StyleSheet, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const LOGO = require('@assets/images/logo.png');

// Covers the whole app while it is locked. Asks for Face ID or fingerprint as soon as it shows.
export function UnlockScreen() {
  const insets = useSafeAreaInsets();
  const [kind, setKind] = React.useState<BiometricKind>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const asking = React.useRef(false);
  const pulse = useSharedValue(0);

  const unlock = React.useCallback(async () => {
    if (asking.current) return;
    asking.current = true;
    setBusy(true);
    setError(null);
    const result = await unlockSession();
    asking.current = false;
    setBusy(false);
    if (!result.ok && result.error) setError(result.error);
  }, []);

  React.useEffect(() => {
    Keyboard.dismiss();
    biometricSupport().then((support) => setKind(support.kind));
    unlock();
  }, [unlock]);

  // The ring breathes while the phone is looking for your face, and rests otherwise.
  React.useEffect(() => {
    pulse.set(
      busy
        ? withRepeat(
            withTiming(1, { duration: 1100, reduceMotion: ReduceMotion.System }),
            -1,
            true,
            undefined,
            ReduceMotion.System
          )
        : withTiming(0, { duration: 250 })
    );
  }, [busy, pulse]);

  const ring = useAnimatedStyle(() => ({
    opacity: 0.35 + pulse.get() * 0.45,
    transform: [{ scale: 1 + pulse.get() * 0.1 }],
  }));

  const label = biometricLabel(kind);
  const glyph = kind === 'face' ? ScanFace : Fingerprint;

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20 },
      ]}
      className="bg-background"
      accessibilityViewIsModal>
      <View className="items-center" style={{ paddingHorizontal: SCREEN_PADDING_X }}>
        <Image source={LOGO} style={{ width: 44, height: 44 }} resizeMode="contain" />
      </View>

      <View
        className="flex-1 items-center justify-center gap-8"
        style={{ paddingHorizontal: SCREEN_PADDING_X }}>
        <PressableScale
          scaleTo={0.94}
          role="button"
          accessibilityLabel={`Unlock with ${label}`}
          onPress={unlock}
          className="size-40 items-center justify-center">
          {/* <Animated.View
            style={ring}
            className="absolute size-40 rounded-full border-2 border-primary/50 bg-primary/10"
          /> */}
          {/* <View className="size-28 items-center justify-center rounded-full bg-secondary"> */}
            <Icon as={glyph} className="size-14 text-primary" />
          {/* </View> */}
        </PressableScale>

        <View className="items-center gap-2">
          {/* <Text className="text-center text-[28px] leading-8 font-extrabold tracking-tight">
            NairaClinic is locked
          </Text> */}
          <Text className="text-center text-[15px] leading-6 text-muted-foreground">
            {busy ? `Checking ${label}…` : `Use ${label} to open your account.`}
          </Text>
          {error ? (
            <Text className="pt-1 text-center text-[13px] leading-5 text-destructive">{error}</Text>
          ) : null}
        </View>
      </View>

      <View className="gap-2" style={{ paddingHorizontal: SCREEN_PADDING_X }}>
        <PressableScale
          scaleTo={0.97}
          role="button"
          accessibilityLabel={`Unlock with ${label}`}
          accessibilityState={{ disabled: busy }}
          disabled={busy}
          onPress={unlock}
          className="h-14 flex-row items-center justify-center gap-2.5 rounded-full bg-primary">
          <Icon as={glyph} className="size-5 text-primary-foreground" />
          <Text className="text-[16px] font-bold text-primary-foreground">{`Unlock with ${label}`}</Text>
        </PressableScale>
        <PressableScale
          scaleTo={0.97}
          role="button"
          onPress={() => signOut()}
          className="h-12 items-center justify-center">
          <Text className="text-[15px] font-semibold text-primary">Use your PIN instead</Text>
        </PressableScale>
      </View>
    </View>
  );
}
