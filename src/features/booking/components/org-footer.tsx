import { Text } from '@/components/ui/text';
import { SITE_URL } from '@/lib/env';
import * as WebBrowser from 'expo-web-browser';
import { Image, Pressable, View } from 'react-native';
import type { DoctorProfile } from '../types';

const LOGO = require('@assets/images/logo.png');

export function OrgFooter({ doctor }: { doctor: DoctorProfile }) {
  if (!doctor.landing) return null;
  const { main, onMain } = doctor.landing.theme;
  const text = { color: onMain };
  const { business } = doctor;
  const address = business ? [...new Set([business.address, business.city, business.state])].filter(Boolean).join(', ') : '';
  return (
    <View className="mt-4 gap-4 rounded-3xl p-5" style={{ backgroundColor: main }}>
      <View className="gap-1">
        <Text className="text-[16px] font-extrabold" style={text}>{doctor.name}</Text>
        {address ? <Text className="text-[13px] leading-5" style={text}>{address}</Text> : null}
        {business?.openingHours ? <Text className="text-[13px] leading-5" style={text}>{business.openingHours}</Text> : null}
      </View>
      <Pressable
        role="link"
        accessibilityLabel="Powered by NairaClinic"
        hitSlop={8}
        onPress={() => WebBrowser.openBrowserAsync(SITE_URL)}
        className="min-h-9 flex-row items-center gap-2 self-start active:opacity-60">
        <View className="size-7 items-center justify-center rounded-lg bg-white">
          <Image source={LOGO} style={{ width: 20, height: 20 }} resizeMode="contain" accessibilityIgnoresInvertColors />
        </View>
        <Text className="text-[13px]" style={text}>
          Powered by <Text className="text-[13px] font-bold" style={text}>NairaClinic</Text>
        </Text>
      </Pressable>
    </View>
  );
}
