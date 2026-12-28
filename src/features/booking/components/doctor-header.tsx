import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { providerName } from '@/features/home/utils';
import { VerifiedBadge } from '@/components/shared/verified-badge';
import { Building2, Clock, MapPin, Plus, Star } from 'lucide-react-native';
import { View } from 'react-native';
import type { DoctorProfile } from '../types';
import { useCareTeamAdd } from '../hooks/use-care-team-add';
import { DoctorAvatar } from './doctor-avatar';

export function DoctorHeader({ doctor }: { doctor: DoctorProfile }) {
  const team = useCareTeamAdd();
  const workplace =
    doctor.workplace?.toLowerCase() === doctor.name.trim().toLowerCase() ? null : doctor.workplace;
  return (
    <View className="gap-4 rounded-2xl bg-card p-4">
      <View className="flex-row items-center gap-3.5">
        <DoctorAvatar
          name={doctor.name}
          size={64}
          online={doctor.isOnline}
          photoUrl={doctor.photoUrl ?? null}
        />
        <View className="min-w-0 flex-1 gap-0.5">
          <View className="flex-row items-center gap-1.5">
            <Text className="shrink text-lg font-extrabold tracking-tight" numberOfLines={1}>
              {providerName(doctor)}
            </Text>
            <VerifiedBadge size={20} />
          </View>
          <Text className="text-[13px] text-muted-foreground">{doctor.specialty}</Text>
          <View className="mt-1 flex-row items-center gap-3">
            {doctor.rating ? (
              <View className="flex-row items-center gap-1">
                <Icon as={Star} className="size-3.5 fill-warning text-warning" />
                <Text className="text-xs font-semibold">{doctor.rating.toFixed(1)}</Text>
                <Text className="text-xs text-muted-foreground">{`(${doctor.ratingCount})`}</Text>
              </View>
            ) : null}
            <Text className="shrink text-xs text-muted-foreground" numberOfLines={1}>
              {doctor.languages.slice(0, 2).join(' · ')}
            </Text>
          </View>
        </View>
      </View>
      {doctor.bio ? (
        <Text className="text-[13px] leading-5 text-muted-foreground">{doctor.bio}</Text>
      ) : null}
      {doctor.business ? (
        <View className="gap-1.5">
          <View className="flex-row gap-1.5">
            <Icon as={MapPin} className="mt-0.5 size-3.5 text-muted-foreground" />
            <Text className="flex-1 text-xs text-muted-foreground">
              {[doctor.business.address, doctor.business.city, doctor.business.state]
                .filter((part, i, all) => part && !all.slice(0, i).some((before) => before.toLowerCase().includes(part.toLowerCase())))
                .join(', ')}
            </Text>
          </View>
          <View className="flex-row gap-1.5">
            <Icon as={Clock} className="mt-0.5 size-3.5 text-muted-foreground" />
            <Text className="flex-1 text-xs text-muted-foreground">{doctor.business.openingHours}</Text>
          </View>
        </View>
      ) : null}
      {!doctor.business && (workplace || doctor.practiceAddress) ? (
        <View className="gap-1.5">
          {workplace ? (
            <View className="flex-row gap-1.5">
              <Icon as={Building2} className="mt-0.5 size-3.5 text-muted-foreground" />
              <Text className="flex-1 text-xs text-muted-foreground">{workplace}</Text>
            </View>
          ) : null}
          {doctor.practiceAddress ? (
            <View className="flex-row gap-1.5">
              <Icon as={MapPin} className="mt-0.5 size-3.5 text-muted-foreground" />
              <Text className="flex-1 text-xs text-muted-foreground">{doctor.practiceAddress}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
      {team.ready && !team.isAdded(doctor.userId) ? (
        <Button
          variant="default"
          size="sm"
          className="self-start rounded-full"
          loading={team.isAdding(doctor.userId)}
          onPress={() => team.add({ userId: doctor.userId, name: doctor.name })}>
          <Text className="text-xs">Add to care team</Text>
          <Icon as={Plus} className="size-4 text-primary-foreground" />
        </Button>
      ) : null}
    </View>
  );
}
