import { ScrollContext } from '@/components/common/scroll-context';
import { ActionButton } from '@/components/shared/action-button';
import { Sheet } from '@/components/shared/sheet';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { LinearGradient } from 'expo-linear-gradient';
import { Award, BedDouble, Briefcase, CircleCheck, HeartPulse, Stethoscope, Users } from 'lucide-react-native';
import * as React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { DoctorProfile, OrgLandingPage } from '../types';
import { useUniwind } from 'uniwind';
import { withSample } from '../org-sample';
import { naira } from '../utils';
import { DoctorAvatar } from './doctor-avatar';

const HEADER_SPACE = 110;
const SERVICES_SHOWN = 5;

type Expert = OrgLandingPage['experts']['items'][number];
const yearsText = (count: number) => `${count} ${count === 1 ? 'year' : 'years'} of experience`;

function statIcon(label: string) {
  if (/bed|ward|room|theatre/i.test(label)) return BedDouble;
  if (/doctor|nurse|staff|specialist|surgeon|expert/i.test(label)) return Stethoscope;
  if (/patient|people|famil|client/i.test(label)) return Users;
  if (/year|award|experience|open/i.test(label)) return Award;
  return HeartPulse;
}

// An organization's own page above the booking steps, with the same sections as its web address.
export function OrgLanding({ doctor, page: saved }: { doctor: DoctorProfile; page: OrgLandingPage }) {
  const { page, bio } = withSample(saved, doctor.bio ?? '');
  const { theme: mode } = useUniwind();
  const { theme } = page;
  const side = theme[mode === 'dark' ? 'dark' : 'light'];
  const primary = { color: side.primary };
  const [all, setAll] = React.useState(false);
  const [picked, setPicked] = React.useState<Expert | null>(null);
  const scroll = React.useContext(ScrollContext);
  const end = React.useRef<React.ComponentRef<typeof View>>(null);
  const aboutRef = React.useRef<React.ComponentRef<typeof View>>(null);
  const { hero, stats, about, services, experts } = page;
  const rates = [...doctor.videoRates, ...doctor.inPersonRates].map((rate) => rate.amountNgn);
  const fromPrice = rates.length ? `From ${naira(Math.min(...rates))}` : null;
  const hasAbout = Boolean(bio || about.points.length || about.photoUrl);

  const showAt = (ref: typeof end) =>
    ref.current?.measureInWindow((_x, y) => scroll?.scrollTo(Math.max(0, scroll.scrollY.get() + y - HEADER_SPACE)));
  const book = () => showAt(end);

  return (
    <View className="gap-8 pb-4">
      <View className="gap-3">
        <Hero theme={theme} name={doctor.name} hero={hero} photoUrl={hero.photoUrl || doctor.photoUrl} onBook={book} onMore={hasAbout ? () => showAt(aboutRef) : undefined} />
        {stats.length ? (
          <View className="flex-row flex-wrap gap-y-4 rounded-3xl bg-card px-2 py-5">
            {stats.map((stat, i) => (
              <View key={i} className="items-center gap-0.5 px-2" style={{ width: stats.length === 1 ? '100%' : stats.length === 3 ? '33.33%' : '50%' }}>
                <Icon as={statIcon(stat.label)} color={side.accent} className="mb-1 size-6" />
                <Text className="text-2xl font-extrabold" style={primary} numberOfLines={1} adjustsFontSizeToFit>
                  {stat.value}
                </Text>
                <Text className="text-center text-xs text-muted-foreground">{stat.label}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      {hasAbout ? (
        <View ref={aboutRef} collapsable={false} className="gap-4">
          {about.photoUrl ? <Photo uri={about.photoUrl} label={`Inside ${doctor.name}`} /> : null}
          <Text className="text-xl font-extrabold tracking-tight">{about.title || 'About our hospital'}</Text>
          {bio ? <Text className="text-[14px] leading-6 text-muted-foreground">{bio}</Text> : null}
          {about.points.length ? (
            <View className="gap-2.5">
              {about.points.map((point, i) => (
                <View key={i} className="flex-row gap-2.5">
                  <Icon as={CircleCheck} color={side.accent} className="mt-0.5 size-4.5" />
                  <Text className="flex-1 text-[14px] font-semibold">{point}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      {services.items.length ? (
        <View className="gap-4">
          <Heading title={services.title || 'Our medical services'} text={services.text} />
          <Shelf>
            {(all ? services.items : services.items.slice(0, SERVICES_SHOWN)).map((item, i) => (
              <View key={i} className="min-h-44 w-56 rounded-3xl bg-card p-4">
                <Text className="text-5xl font-light opacity-25" style={primary} accessible={false}>
                  {String(i + 1).padStart(2, '0')}
                </Text>
                <Text className="mt-3 text-[15px] font-bold">{item.name}</Text>
                {item.text ? <Text className="mt-1 text-[13px] leading-5 text-muted-foreground">{item.text}</Text> : null}
                <View className="mt-auto gap-1 pt-3">
                  {fromPrice ? <Text className="text-xs text-muted-foreground">{fromPrice}</Text> : null}
                  <Pressable role="button" accessibilityLabel={`Make an appointment for ${item.name}`} hitSlop={12} onPress={book} className="self-start active:opacity-60">
                    <Text className="text-[13px] font-bold underline" style={primary}>Make an appointment</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </Shelf>
          {services.items.length > SERVICES_SHOWN ? (
            <Pressable role="button" hitSlop={12} onPress={() => setAll((now) => !now)} className="self-start active:opacity-60">
              <Text className="text-[13px] font-bold underline" style={primary}>{all ? 'Show fewer services' : 'See all services'}</Text>
            </Pressable>
          ) : null}
          {services.photoUrl ? <Photo uri={services.photoUrl} label={`Care at ${doctor.name}`} /> : null}
        </View>
      ) : null}

      {experts.items.length ? (
        <View className="gap-4">
          <Heading title={experts.title || 'Meet our expert doctors'} text={experts.text} />
          <Shelf>
            {experts.items.map((expert, i) => (
              <View key={i} className="w-48 items-center rounded-3xl bg-card p-4">
                <DoctorAvatar name={expert.name} size={96} photoUrl={expert.photoUrl ?? null} />
                <Text className="mt-3 text-center text-[14px] font-bold">{expert.name}</Text>
                {expert.role ? <Text className="mt-0.5 text-center text-xs font-semibold" style={{ color: side.accent }}>{expert.role}</Text> : null}
                {expert.years ? (
                  <View className="mt-1.5 flex-row items-center gap-1">
                    <Icon as={Briefcase} color={side.accent} className="size-3" />
                    <Text className="text-xs text-muted-foreground">{yearsText(expert.years)}</Text>
                  </View>
                ) : null}
                <View className="mt-auto pt-3">
                  <ActionButton
                    variant="outline"
                    label="View profile"
                    accessibilityLabel={`View ${expert.name}'s profile`}
                    tint={{ text: side.primary }}
                    onPress={() => setPicked(expert)}
                  />
                </View>
              </View>
            ))}
          </Shelf>
        </View>
      ) : null}
      <View ref={end} collapsable={false} />
      <Sheet
        open={Boolean(picked)}
        onClose={() => setPicked(null)}
        title={picked?.name ?? ''}
        subtitle={[picked?.role, picked?.years ? yearsText(picked.years) : null].filter(Boolean).join(' · ') || undefined}
        footer={
          <ActionButton
            size="md"
            label="Get appointment"
            tint={{ box: side.primary, text: side.onPrimary }}
            onPress={() => {
              setPicked(null);
              book();
            }}
          />
        }>
        {picked ? (
          <View className="items-center gap-4 pb-4">
            <DoctorAvatar name={picked.name} size={120} photoUrl={picked.photoUrl ?? null} />
            {picked.about ? <Text className="self-stretch text-[14px] leading-6">{picked.about}</Text> : null}
          </View>
        ) : null}
      </Sheet>
    </View>
  );
}

type HeroProps = { theme: OrgLandingPage['theme']; name: string; hero: OrgLandingPage['hero']; photoUrl?: string | null; onBook: () => void; onMore?: () => void };

function Hero({ theme: { main, onMain }, name, hero, photoUrl, onBook, onMore }: HeroProps) {
  const text = { color: onMain };
  const cutout = /\.png(\?|$)/i.test(photoUrl ?? '');
  return (
    <View className="overflow-hidden rounded-3xl" style={{ backgroundColor: main }}>
      {hero.background.photoUrl ? (
        <>
          <Image source={{ uri: hero.background.photoUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors />
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: main, opacity: 0.85 }]} />
        </>
      ) : null}
      <View className="gap-2 p-5 pt-7">
        {hero.title ? <Text className="text-[13px] font-semibold" style={text}>{name}</Text> : null}
        <Text className="text-2xl font-extrabold tracking-tight" style={text}>{hero.title || name}</Text>
        <Text className="text-[14px] leading-5" style={text}>
          {hero.text || 'Choose a time that suits you and book your visit online.'}
        </Text>
        <View className="mt-2 flex-row flex-wrap gap-2">
          <ActionButton size="md" label={hero.bookLabel || 'Get appointment'} tint={{ box: onMain, text: main }} onPress={onBook} />
          {onMore ? (
            <ActionButton size="md" variant="outline" label={hero.moreLabel || 'Learn more'} className="bg-transparent" tint={{ border: onMain, text: onMain }} onPress={onMore} />
          ) : null}
        </View>
      </View>
      {photoUrl ? (
        <View className="h-56">
          <Image source={{ uri: photoUrl }} style={StyleSheet.absoluteFill} resizeMode={cutout ? 'contain' : 'cover'} accessibilityIgnoresInvertColors />
          {cutout ? null : (
            <LinearGradient pointerEvents="none" colors={[main, `${main}00`]} locations={[0, 0.4]} style={StyleSheet.absoluteFill} />
          )}
        </View>
      ) : null}
    </View>
  );
}

function Heading({ title, text }: { title: string; text?: string }) {
  return (
    <View className="gap-1.5">
      <Text className="text-xl font-extrabold tracking-tight">{title}</Text>
      {text ? <Text className="text-[13px] leading-5 text-muted-foreground">{text}</Text> : null}
    </View>
  );
}

const Shelf = ({ children }: { children: React.ReactNode }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
    {children}
  </ScrollView>
);

function Photo({ uri, label }: { uri: string; label: string }) {
  const [failed, setFailed] = React.useState(false);
  if (failed) return null;
  return (
    <View className="aspect-[8/6] overflow-hidden rounded-3xl bg-secondary">
      <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityLabel={label} accessibilityIgnoresInvertColors onError={() => setFailed(true)} />
    </View>
  );
}
