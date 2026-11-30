import { ActionButton } from '@/components/shared/action-button';
import { ButtonRow } from '@/components/shared/button-row';
import { Sheet } from '@/components/shared/sheet';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Bell, BellOff, CalendarClock, PackageCheck, Video } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

type NotificationPermissionSheetProps = {
  open: boolean;
  blocked?: boolean;
  onAllow: () => void;
  onOpenSettings: () => void;
  onClose: () => void;
};

const REASONS: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Video, title: 'Your consultation', text: 'Know when your doctor is ready to see you.' },
  { icon: PackageCheck, title: 'Orders and results', text: 'Rider on the way, lab results back.' },
  { icon: CalendarClock, title: 'Reminders', text: 'Medicine and appointment nudges on time.' },
];

export function NotificationPermissionSheet({
  open,
  blocked = false,
  onAllow,
  onOpenSettings,
  onClose,
}: NotificationPermissionSheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow={blocked ? 'Notifications are off' : 'Stay in the loop'}
      title={blocked ? 'Turn them back on' : 'Never miss an update'}
      subtitle={
        blocked
          ? 'Alerts are blocked for NairaClinic. Open settings, switch Notifications on, then come back.'
          : undefined
      }
      showClose
      footer={
        <ButtonRow>
          {blocked ? (
            <ActionButton label="Open settings" size="md" onPress={onOpenSettings} />
          ) : (
            <ActionButton label="Turn on notifications" size="md" onPress={onAllow} />
          )}
          <ActionButton label={blocked ? 'Not now' : 'Later'} size="md" variant="outline" onPress={onClose} />
        </ButtonRow>
      }>
      <View className="items-start">
        <View
          className={
            blocked
              ? 'size-12 items-center justify-center rounded-2xl bg-warning-soft'
              : 'size-12 items-center justify-center rounded-2xl bg-secondary'
          }>
          <Icon as={blocked ? BellOff : Bell} className={blocked ? 'size-5 text-warning' : 'size-5 text-primary'} />
        </View>
      </View>
      {blocked ? null : (
        <View className="gap-3.5">
          {REASONS.map((reason) => (
            <View key={reason.title} className="flex-row items-start gap-3">
              <View className="size-8 items-center justify-center rounded-full bg-secondary">
                <Icon as={reason.icon} className="size-4 text-primary" />
              </View>
              <View className="min-w-0 flex-1 gap-0.5">
                <Text className="text-[13px] font-bold">{reason.title}</Text>
                <Text className="text-xs leading-4 text-muted-foreground">{reason.text}</Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </Sheet>
  );
}
