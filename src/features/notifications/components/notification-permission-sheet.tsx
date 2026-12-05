import { ActionButton } from '@/components/shared/action-button';
import { Sheet } from '@/components/shared/sheet';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import * as Haptics from 'expo-haptics';
import { Bell, BellOff, CalendarClock, PackageCheck, Video } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

const REASONS: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Video, title: 'Your consultation', text: 'Know when your doctor is ready to see you.' },
  { icon: PackageCheck, title: 'Orders and results', text: 'Rider on the way, lab results back.' },
  { icon: CalendarClock, title: 'Reminders', text: 'Medicine and appointment nudges on time.' },
];

type NotificationPermissionSheetProps = {
  open: boolean;
  blocked?: boolean;
  onAllow: () => void;
  onOpenSettings: () => void;
  onClose: () => void;
};

export function NotificationPermissionSheet({
  open,
  blocked = false,
  onAllow,
  onOpenSettings,
  onClose,
}: NotificationPermissionSheetProps) {
  function confirm() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    (blocked ? onOpenSettings : onAllow)();
  }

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
        <View className="flex-row gap-3 pt-4">
          <ActionButton
            label={blocked ? 'Not now' : 'Later'}
            size="md"
            variant="outline"
            className="flex-1"
            onPress={onClose}
          />
          <ActionButton
            label={blocked ? 'Open settings' : 'Turn on'}
            size="md"
            className="flex-1"
            onPress={confirm}
          />
        </View>
      }>
      <View className="items-center py-4">
        <View
          className={
            blocked
              ? 'size-24 items-center justify-center rounded-full bg-warning-soft'
              : 'size-24 items-center justify-center rounded-full bg-secondary'
          }>
          <Icon
            as={blocked ? BellOff : Bell}
            className={blocked ? 'size-12 text-warning' : 'size-12 text-primary'}
          />
        </View>
      </View>
      {blocked ? null : (
        <View className="gap-5 pb-2">
          {REASONS.map((reason) => (
            <View key={reason.title} className="flex-row items-center gap-4">
              <View className="size-11 items-center justify-center rounded-full bg-secondary">
                <Icon as={reason.icon} className="size-5 text-primary" />
              </View>
              <View className="min-w-0 flex-1 gap-1">
                <Text className="text-[15px] font-bold">{reason.title}</Text>
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  {reason.text}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </Sheet>
  );
}
