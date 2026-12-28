import { PressableScale } from '@/components/shared/pressable-scale';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { providerName } from '@/features/home/utils';
import { VerifiedBadge } from '@/components/shared/verified-badge';
import { Check, ChevronRight, Plus, Star } from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';
import type { DoctorSummary } from '../types';
import { DoctorAvatar } from './doctor-avatar';

type CareTeamAction = { added: boolean; adding: boolean; onAdd: () => void };

export function DoctorCard({
  doctor,
  onPress,
  careTeam,
}: {
  doctor: DoctorSummary;
  onPress: () => void;
  careTeam?: CareTeamAction;
}) {
  return (
    <PressableScale
      scaleTo={0.985}
      role="button"
      accessibilityLabel={`${providerName(doctor)}, ${doctor.specialty}`}
      onPress={onPress}
      className="flex-row items-center gap-3.5 rounded-2xl bg-card p-3.5">
      <DoctorAvatar
        name={doctor.name}
        online={Boolean(doctor.isOnline)}
        photoUrl={doctor.photoUrl ?? null}
      />
      <View className="min-w-0 flex-1 gap-0.5">
        <View className="flex-row items-center gap-1.5">
          <Text className="shrink text-[15px] font-bold" numberOfLines={1}>
            {providerName(doctor)}
          </Text>
          <VerifiedBadge size={18} />
        </View>
        <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
          {doctor.specialty}
        </Text>
        <View className="mt-1 flex-row items-center gap-3">
          {doctor.rating ? (
            <View className="flex-row items-center gap-1">
              <Icon as={Star} className="size-3.5 fill-warning text-warning" />
              <Text className="text-xs font-medium">{doctor.rating.toFixed(1)}</Text>
            </View>
          ) : null}
          <Text className="shrink text-xs text-muted-foreground" numberOfLines={1}>
            {doctor.languages.slice(0, 3).join(' · ')}
          </Text>
        </View>
      </View>
      {careTeam ? (
        careTeam.added ? (
          <View
            accessibilityLabel="In your care team"
            className="size-9 items-center justify-center rounded-full bg-primary">
            <Icon as={Check} className="size-4 text-primary-foreground" />
          </View>
        ) : (
          <PressableScale
            scaleTo={0.9}
            role="button"
            disabled={careTeam.adding}
            accessibilityLabel={`Add ${providerName(doctor)} to your care team`}
            onPress={careTeam.onAdd}
            className="size-9 items-center justify-center rounded-full bg-secondary">
            {careTeam.adding ? (
              <ActivityIndicator size="small" />
            ) : (
              <Icon as={Plus} className="size-4 text-primary" />
            )}
          </PressableScale>
        )
      ) : (
        <Icon as={ChevronRight} className="size-4 text-muted-foreground" />
      )}
    </PressableScale>
  );
}
