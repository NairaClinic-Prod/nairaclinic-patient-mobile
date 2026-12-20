import { PressableScale } from '@/components/shared/pressable-scale';
import { HScroll } from '@/components/shared/h-scroll';
import { SectionHeader } from '@/components/shared/section-header';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { CalendarPlus, Plus } from 'lucide-react-native';
import { router } from 'expo-router';
import { Image, View } from 'react-native';
import type { CareTeamDoctor } from '../types';
import { displaySpecialty, drName, initials } from '../utils';

type CareTeamStripProps = {
  members: CareTeamDoctor[];
  onSelect?: (member: CareTeamDoctor) => void;
  onSeeAll?: () => void;
  onBook?: () => void;
};

const IN_PERSON_CARD_ID = 'nairaclinic:in-person';

const NAIRACLINIC_LOGO = require('@assets/images/logo.png');

// NairaClinic cards book through a request: the general doctor starts a new one, a plan specialist
// starts one for that specialty, and the home visit card books a visit
export function careTeamHref(member: CareTeamDoctor) {
  if (member.doctorUserId === IN_PERSON_CARD_ID) return '/book/smart?visit=in_person';
  if (member.kind === 'specialty' && member.specialtySlug)
    return `/book/smart?specialty=${encodeURIComponent(member.specialtySlug)}`;
  if (member.kind === 'nairaclinic') return '/book/smart';
  return member.bookingSlug ? `/book/doctor/${member.bookingSlug}` : '/book';
}

const openDoctor = (member: CareTeamDoctor) => router.push(careTeamHref(member) as never);
const openBooking = () => router.push('/book');
const findDoctor = () => router.push('/book/find');

// Works the same on every screen: a doctor opens their booking page, "See all" opens booking and "Add a doctor" finds one.
export function CareTeamStrip({
  members,
  onSelect = openDoctor,
  onSeeAll = openBooking,
  onBook = findDoctor,
}: CareTeamStripProps) {
  return (
    <View className="gap-3">
      <SectionHeader title="Your care team" action="View all" onActionPress={onSeeAll} />
      <HScroll>
        {members.map((member) => (
          <View
            key={member.doctorUserId}
            className="h-[188px] w-36 gap-1.5 rounded-2xl bg-card p-2.5">
            <PressableScale
              scaleTo={0.98}
              role="button"
              onPress={() => onSelect?.(member)}
              className="flex-1 items-center justify-center gap-2 rounded-xl bg-secondary/40 p-2.5">
              {member.kind || member.doctorUserId.startsWith('nairaclinic') ? (
                <Image
                  source={NAIRACLINIC_LOGO}
                  className="size-12 rounded-full"
                  resizeMode="cover"
                />
              ) : member.photoUrl ? (
                <Image source={{ uri: member.photoUrl }} className="size-12 rounded-full" />
              ) : (
                <View className="size-12 items-center justify-center rounded-full bg-secondary">
                  <Text className="text-base font-bold text-secondary-foreground">
                    {initials(member.name)}
                  </Text>
                </View>
              )}
              <View className="h-8 justify-center">
                <Text className="text-center text-xs leading-4 font-bold" numberOfLines={2}>
                  {member.kind ? member.name : drName(member.name)}
                </Text>
              </View>
              <View className="h-4 justify-center">
                <Text className="text-center text-[11px] text-muted-foreground" numberOfLines={1}>
                  {member.kind === 'nairaclinic' ? 'NairaClinic' : displaySpecialty(member.specialty)}
                </Text>
              </View>
            </PressableScale>
            <View className="h-9">
              {member.hasOpenSlots || member.kind ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1 rounded-xl px-1.5"
                  accessibilityLabel={
                    member.doctorUserId === IN_PERSON_CARD_ID
                      ? 'Book a home visit'
                      : member.kind === 'nairaclinic'
                        ? 'Book the next available doctor again'
                        : `Book ${drName(member.name)} again`
                  }
                  onPress={() => onSelect?.(member)}>
                  <Icon as={CalendarPlus} className="size-3.5 text-primary" />
                  <Text className="text-xs text-primary" numberOfLines={1}>
                    {member.doctorUserId === IN_PERSON_CARD_ID ? 'Book home visit' : 'Book again'}
                  </Text>
                </Button>
              ) : null}
            </View>
          </View>
        ))}
        <PressableScale
          scaleTo={0.98}
          role="button"
          onPress={onBook}
          className="h-[188px] w-36 items-center justify-center gap-1.5 rounded-2xl border border-dashed border-primary/40 bg-secondary/40 p-3">
          <View className="size-10 items-center justify-center rounded-full bg-card">
            <Icon as={Plus} className="size-4 text-primary" />
          </View>
          <Text className="text-xs font-bold">Add a doctor</Text>
          {members.length ? null : (
            <Text className="text-center text-[11px] text-muted-foreground">
              Your doctors appear here after a consultation
            </Text>
          )}
        </PressableScale>
      </HScroll>
    </View>
  );
}
