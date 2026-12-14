import type { RawPlatformPackage } from '@/api/labs';
import { ActionButton } from '@/components/shared/action-button';
import { Text } from '@/components/ui/text';
import { formatNaira } from '@/features/orders/utils';
import { ArrowRight } from 'lucide-react-native';
import { View } from 'react-native';

// one admin package: what is in it, how many laboratories do it, and the price
export function LabPackageCard({
  item,
  onChoose,
}: {
  item: RawPlatformPackage;
  onChoose: (item: RawPlatformPackage) => void;
}) {
  const labs = item.labCount ?? 0;
  return (
    <View className="border-border bg-secondary/30 gap-4 rounded-3xl border p-5">
      <View className="gap-2">
        <Text className="text-muted-foreground text-[13px]">
          {item.tests.length} test{item.tests.length === 1 ? '' : 's'} · {labs} laborator
          {labs === 1 ? 'y' : 'ies'}
        </Text>
        <Text className="text-xl font-extrabold tracking-tight">{item.name}</Text>
        <Text className="text-muted-foreground text-[13px] leading-5">
          {item.tests.join(' · ')}
        </Text>
      </View>
      <View className="border-border gap-3 border-t pt-4">
        <View>
          <Text className="text-muted-foreground text-[13px]">From</Text>
          <Text className="text-primary text-3xl font-extrabold tracking-tight">
            {formatNaira(item.priceKobo)}
          </Text>
          <Text className="text-muted-foreground text-[13px]">
            {item.homeVisit ? 'Home collection extra' : 'Done at the laboratory'}
          </Text>
        </View>
        <ActionButton
          size="md"
          label="Choose package"
          icon={ArrowRight}
          onPress={() => onChoose(item)}
        />
      </View>
    </View>
  );
}
