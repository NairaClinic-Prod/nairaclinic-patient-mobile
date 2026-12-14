import { useSpecialties, type SpecialtyOption } from '@/api/booking';
import { PressableScale } from '@/components/shared/pressable-scale';
import { Sheet } from '@/components/shared/sheet';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import * as Haptics from 'expo-haptics';
import { Check, ChevronDown } from 'lucide-react-native';
import * as React from 'react';
import { Pressable, View } from 'react-native';

const GENERAL = /^(general[\s_-]*practi|medical[\s_-]*officer|gp$)/i;

export const specialistOptions = (all: SpecialtyOption[] | undefined) =>
  (all ?? []).filter((item) => !GENERAL.test(item.slug) && !GENERAL.test(item.name));

export function specialtyName(slug: string | null | undefined, all?: SpecialtyOption[]) {
  if (!slug) return '';
  const known = all?.find((item) => item.slug === slug);
  if (known) return known.name;
  const text = slug.replace(/[_-]+/g, ' ').trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

type SpecialtyFieldProps = {
  value: string | null;
  onChange: (slug: string) => void;
  // a Specialist plan subscriber sees the specialists they paid for first, tagged, then the rest as pay per visit
  planSpecialties?: string[] | null;
  // locked until the subscriber asks to change specialist
  disabled?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

const TAGS = {
  paid: { text: 'Paid · in your plan', className: 'bg-secondary', textClass: 'text-primary' },
  unpaid: { text: 'Not paid · pay per visit', className: 'bg-warning-soft', textClass: 'text-warning' },
} as const;

function OptionTag({ tag }: { tag?: keyof typeof TAGS }) {
  if (!tag) return null;
  return (
    <View className={cn('rounded-full px-2.5 py-0.5', TAGS[tag].className)}>
      <Text className={cn('text-[11px] font-medium', TAGS[tag].textClass)}>{TAGS[tag].text}</Text>
    </View>
  );
}

export function SpecialtyField({
  value,
  onChange,
  planSpecialties,
  disabled = false,
  open: openProp,
  onOpenChange,
}: SpecialtyFieldProps) {
  const [openState, setOpenState] = React.useState(false);
  const open = openProp ?? openState;
  const setOpen = (next: boolean) => {
    setOpenState(next);
    onOpenChange?.(next);
  };
  const { data, isPending, isError, refetch } = useSpecialties();
  const all = specialistOptions(data);
  const tagged = planSpecialties?.length
    ? [
        ...planSpecialties.flatMap((slug) => {
          const found = all.find((item) => item.slug === slug);
          return found ? [{ ...found, tag: 'paid' as const }] : [];
        }),
        ...all
          .filter((item) => !planSpecialties.includes(item.slug))
          .map((item) => ({ ...item, tag: 'unpaid' as const })),
      ]
    : all.map((item) => ({ ...item, tag: undefined }));
  const options = tagged;
  const label = value ? specialtyName(value, data) : null;
  const selectedTag = options.find((item) => item.slug === value)?.tag;

  return (
    <View className="gap-1.5">
      <Text className="text-xs font-semibold text-muted-foreground">
        {'Which specialist do you need?'}
        <Text className="text-xs font-semibold text-destructive">{' *'}</Text>
      </Text>
      <PressableScale
        scaleTo={0.99}
        role="button"
        accessibilityLabel={`Specialist: ${label ?? 'not chosen'}`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => {
          setOpen(true);
          if (isError) refetch();
        }}
        className={cn(
          'min-h-12 flex-row items-center justify-between gap-2 rounded-2xl bg-muted px-4 py-2',
          disabled && 'opacity-70'
        )}>
        <Text
          numberOfLines={1}
          className={cn('flex-1 text-[15px]', label ? 'font-medium' : 'text-muted-foreground')}>
          {label ?? (isPending ? 'Loading specialists…' : 'Choose a specialist')}
        </Text>
        <OptionTag tag={selectedTag} />
        {disabled ? null : <Icon as={ChevronDown} className="size-4 text-muted-foreground" />}
      </PressableScale>
      <Sheet open={open} onClose={() => setOpen(false)} title="Choose a specialist">
        {options.length === 0 ? (
          <Text className="px-1 py-6 text-center text-[13px] text-muted-foreground">
            {isPending
              ? 'Loading specialists…'
              : "We couldn't load the specialists. Close this and try again."}
          </Text>
        ) : (
          <View className="overflow-hidden rounded-3xl bg-muted">
            {options.map((option, index) => {
              const selected = option.slug === value;
              return (
                <Pressable
                  key={option.slug}
                  role="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    Haptics.selectionAsync();
                    onChange(option.slug);
                    setOpen(false);
                  }}
                  className={cn(
                    'min-h-12 flex-row items-center justify-between gap-2 border-border/70 px-4 py-2 active:opacity-70',
                    index < options.length - 1 && 'border-b'
                  )}>
                  <Text
                    numberOfLines={1}
                    className={cn(
                      'flex-1 text-[14px]',
                      selected ? 'font-bold text-primary' : 'font-medium'
                    )}>
                    {option.name}
                  </Text>
                  <OptionTag tag={option.tag} />
                  {selected ? <Icon as={Check} className="size-4 text-primary" /> : null}
                </Pressable>
              );
            })}
          </View>
        )}
      </Sheet>
    </View>
  );
}
