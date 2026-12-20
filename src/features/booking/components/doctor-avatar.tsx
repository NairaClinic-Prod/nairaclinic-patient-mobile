import { useState } from 'react';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { initials } from '@/features/home/utils';
import { Image, View } from 'react-native';

type DoctorAvatarProps = {
  name: string;
  size?: number;
  online?: boolean;
  className?: string;
  photoUrl?: string | null;
};

export function DoctorAvatar({ name, size = 56, online, className, photoUrl }: DoctorAvatarProps) {
  const [failed, setFailed] = useState(false);
  const uri = photoUrl?.trim() ? photoUrl : null;
  return (
    <View
      className={cn(
        'items-center justify-center overflow-hidden rounded-full bg-secondary',
        className
      )}
      style={{ width: size, height: size }}>
      {uri && !failed ? (
        <Image
          source={{ uri }}
          style={{ width: size, height: size }}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
          onError={() => setFailed(true)}
        />
      ) : (
        <Text className="font-bold text-secondary-foreground" style={{ fontSize: size * 0.34 }}>
          {initials(name)}
        </Text>
      )}
      {online ? (
        <View className="absolute right-0 bottom-0 size-3.5 rounded-full border-2 border-card bg-success" />
      ) : null}
    </View>
  );
}
