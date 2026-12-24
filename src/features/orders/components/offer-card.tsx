import { OfferCard as SharedOfferCard } from '@/components/shared/offer-card';
import { Text } from '@/components/ui/text';
import { View } from 'react-native';
import type { PharmacyOffer, RequestItem } from '../types';
import { distanceLabel, formatNaira, hasLine } from '../utils';

type OfferCardProps = {
  offer: PharmacyOffer;
  items: RequestItem[];
  lowest: boolean;
  recommended: boolean;
  picked: boolean;
  disabled: boolean;
  onToggle: () => void;
};

export function OfferCard({ offer, items, lowest, recommended, picked, disabled, onToggle }: OfferCardProps) {
  const waiting = offer.covers === 0 && !offer.replied && offer.asked;
  const rows = items.map((item) => {
    const has = hasLine(offer, item);
    const line = offer.lines.find((entry) => entry.itemId === item.id);
    return {
      id: item.id,
      name: has
        ? `${item.name} × ${item.quantity} ${item.quantity === 1 ? 'pack' : 'packs'}`
        : item.name,
      priceText: has && line?.unitPriceKobo ? `${item.quantity} × ${formatNaira(line.unitPriceKobo)}` : null,
    };
  });
  return (
    <SharedOfferCard
      variant="medicine"
      heading={
        <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
          <Text className="text-[15px] font-bold">{offer.name}</Text>
          {offer.branch ? (
            <View className="rounded-full border border-amber-200 bg-amber-100 px-2 py-0.5">
              <Text className="text-[11px] font-medium text-amber-700">
                {`${offer.branch} branch`}
              </Text>
            </View>
          ) : null}
        </View>
      }
      lowest={lowest}
      recommended={recommended}
      waiting={waiting}
      accepted={offer.replied}
      hasCount={offer.covers}
      wantedCount={items.length}
      travel={
        offer.distanceMeters !== null
          ? `${distanceLabel(offer.distanceMeters)} away${offer.etaMinutes ? ` · about ${offer.etaMinutes} min` : ''}`
          : null
      }
      rows={rows}
      picked={picked}
      disabled={disabled}
      onSelect={onToggle}
      fees={
        offer.estimatedTotalKobo > 0
          ? {
              totalKobo: offer.estimatedTotalKobo,
              totalLabel: 'Total for what it has',
              feeLabel: 'Delivery fee',
              feeKobo: offer.deliveryFeeKobo,
              feeNote: 'Including delivery',
              discountKobo: offer.discountKobo,
              discountPercent: offer.discountPercent,
            }
          : null
      }
    />
  );
}
