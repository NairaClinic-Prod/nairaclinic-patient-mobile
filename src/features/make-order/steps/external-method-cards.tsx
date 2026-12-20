import { PressableScale } from '@/components/shared/pressable-scale';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ArrowRight, FileText, Upload } from 'lucide-react-native';
import { View } from 'react-native';

export type ExternalMethod = 'upload' | 'type';

// the two ways to add an order from another clinic, worded like the website
export function ExternalMethodCards({
  isTest,
  onPick,
}: {
  isTest: boolean;
  onPick: (method: ExternalMethod) => void;
}) {
  const methods = [
    {
      value: 'upload' as const,
      title: 'Take or upload a photo',
      description: isTest
        ? 'Review the test details before saving.'
        : 'Review the medicine details before saving.',
      icon: Upload,
    },
    {
      value: 'type' as const,
      title: isTest ? 'Type test details' : 'Type medicine details',
      description: 'No photo or file needed.',
      icon: FileText,
    },
  ];
  return (
    <View className="gap-3" accessibilityLabel="Add from another clinic">
      {methods.map((method) => (
        <PressableScale
          key={method.value}
          scaleTo={0.985}
          role="button"
          onPress={() => onPick(method.value)}
          className="flex-row items-center gap-4 rounded-2xl border border-primary/30 bg-secondary/50 p-4">
          <Icon as={method.icon} className="size-5 text-primary" />
          <View className="min-w-0 flex-1 gap-1">
            <Text className="text-[15px] font-bold">{method.title}</Text>
            <Text className="text-[13px] leading-5 text-muted-foreground">
              {method.description}
            </Text>
          </View>
          <Icon as={ArrowRight} className="size-5 text-primary" />
        </PressableScale>
      ))}
    </View>
  );
}
