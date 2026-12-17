import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { Stethoscope } from 'lucide-react-native';
import { View } from 'react-native';
import type { DashboardReferral } from '../types';
import { drName } from '../utils';

type ReferralRowProps = {
  referral: DashboardReferral;
  last: boolean;
  onBook: () => void;
};

// a doctor's referral that is not booked yet, shown with the upcoming consultations
export function ReferralRow({ referral, last, onBook }: ReferralRowProps) {
  return (
    <View
      className={cn('flex-row items-center gap-3 border-border px-3.5 py-3', last ? '' : 'border-b')}>
      <View className="size-11 items-center justify-center rounded-xl bg-secondary">
        <Icon as={Stethoscope} className="size-5 text-primary" />
      </View>
      <View className="flex-1 gap-1">
        <Text className="text-[13px] font-bold" numberOfLines={1}>
          {referral.doctorName ? drName(referral.doctorName) : 'NairaClinic doctor'}
        </Text>
        <View className="flex-row flex-wrap items-center gap-1.5">
          <View className="rounded-full bg-warning-soft px-2 py-0.5">
            <Text className="text-[10px] font-bold text-warning">In-app referral</Text>
          </View>
          <Text className="text-[11px] text-muted-foreground" numberOfLines={1}>
            {`${referral.specialtyLabel} · by ${drName(referral.referredBy)}`}
          </Text>
        </View>
      </View>
      <Button
        size="sm"
        className="rounded-xl"
        disabled={Boolean(referral.doctorUserId && !referral.doctorSlug)}
        onPress={onBook}>
        <Text className="text-xs">Book consultation</Text>
      </Button>
    </View>
  );
}
