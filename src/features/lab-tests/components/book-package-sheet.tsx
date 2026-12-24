import {
  labCardTotal,
  usePackageLabs,
  type LabOption,
  type PackageLabOption,
  type RawPlatformPackage,
} from '@/api/labs';
import { ActionButton } from '@/components/shared/action-button';
import { Choosable } from '@/components/shared/choosable';
import { Sheet } from '@/components/shared/sheet';
import { Text } from '@/components/ui/text';
import { AddressField } from '@/features/make-order/components/address-field';
import { areaOf, isLocationComplete } from '@/features/make-order/location';
import {
  LabCheckoutStep,
  useLabCheckout,
} from '@/features/make-order/steps/lab-checkout';
import { EMPTY_LOCATION, type LocationDraft } from '@/features/make-order/types';
import { attempt } from '@/features/orders/actions';
import { formatNaira } from '@/features/orders/utils';
import { useSearchStatus } from '@/components/shared/use-search-status';
import * as React from 'react';
import { ActivityIndicator, Alert, View } from 'react-native';

type Stage = 'where' | 'lab' | 'checkout';

// a package costs the same at every lab that does all of it, so the lab only adds its home fee
const optionOf = (lab: PackageLabOption, item: RawPlatformPackage): LabOption => ({
  id: lab.id,
  labName: lab.labName,
  branchName: lab.branchName,
  address: lab.address,
  distanceKm: lab.distanceKm,
  labVisits: lab.labVisits,
  homeCollection: lab.homeCollection && item.homeVisit,
  homeFeeKobo: lab.homeFeeKobo,
  homeAreas: lab.homeAreas,
  turnaroundHours: lab.turnaroundHours,
  matched: item.tests.map((requested) => ({ requested, priceKobo: null, testId: null })),
  matchedCount: item.tests.length,
  subtotalKobo: item.priceKobo,
  discountPercent: lab.discountPercent,
  serviceFeeKobo: lab.serviceFeeKobo,
});

function nearness(lab: PackageLabOption, first: boolean) {
  if (lab.distanceKm != null)
    return `${first ? 'Nearest · ' : ''}${lab.distanceKm < 1 ? '<1' : lab.distanceKm.toFixed(1)} km away`;
  return lab.inArea ? 'In your area' : null;
}

// An admin package booked at any laboratory that does every test in it: where you are, the lab, then checkout.
export function BookPackageSheet({
  item,
  onClose,
}: {
  item: RawPlatformPackage | null;
  onClose: () => void;
}) {
  const [stage, setStage] = React.useState<Stage>('where');
  const [location, setLocation] = React.useState<LocationDraft>(EMPTY_LOCATION);
  const [picked, setPicked] = React.useState<PackageLabOption | null>(null);

  React.useEffect(() => {
    if (item) return;
    setStage('where');
    setPicked(null);
  }, [item]);

  const labs = usePackageLabs(stage === 'lab' && item ? item.id : null, {
    area: areaOf(location),
    point: location.point ?? null,
  });
  const searchStatus = useSearchStatus(stage === 'lab' && labs.isPending, 'lab', false);
  const lab = React.useMemo(() => (picked && item ? optionOf(picked, item) : null), [picked, item]);
  const checkout = useLabCheckout({
    lab: stage === 'checkout' ? lab : null,
    // home when the package and this lab allow it, or when this lab doesn't see patients at the facility for it
    collection: picked
      ? picked.homeCollection && (item?.homeVisit || !picked.labVisits)
        ? 'home'
        : 'lab_visit'
      : item?.homeVisit
        ? 'home'
        : 'lab_visit',
    location,
    platformPackageId: item?.id,
  });

  async function pay(paymentMethodId?: string) {
    const result = await attempt("Couldn't place the booking", () =>
      checkout.submit(undefined, paymentMethodId)
    );
    if (!result) return;
    if (!result.outcome.paid) {
      Alert.alert('Payment not confirmed', result.outcome.message);
      return;
    }
    onClose();
    Alert.alert('Booking confirmed', `${lab?.labName ?? 'The laboratory'} has your booking.`);
  }

  const back = () => setStage(stage === 'checkout' ? 'lab' : 'where');
  const footer =
    stage === 'where' ? (
      <ActionButton
        size="md"
        label="Find laboratories"
        disabled={!isLocationComplete(location)}
        onPress={() => setStage('lab')}
      />
    ) : stage === 'lab' ? (
      <View className="flex-row gap-2">
        <ActionButton size="md" variant="outline" label="Back" className="flex-1" onPress={back} />
        <ActionButton
          size="md"
          label="Continue"
          className="flex-1"
          disabled={!picked}
          onPress={() => setStage('checkout')}
        />
      </View>
    ) : (
      <View className="gap-3">
        {checkout.problems.length && checkout.priced ? (
          <Text className="text-muted-foreground text-xs">{`Still needed: ${checkout.problems.join(', ')}.`}</Text>
        ) : null}
        <View className="flex-row gap-2">
          <ActionButton
            size="md"
            variant="outline"
            label="Back"
            className="flex-1"
            onPress={back}
          />
          <ActionButton
            size="md"
            label={checkout.busy ? 'Paying…' : checkout.pay.action}
            className="flex-[2]"
            disabled={checkout.busy || checkout.problems.length > 0 || !checkout.priced || checkout.pay.payment.loading}
            onPress={() => pay(checkout.pay.payment.paymentMethodId)}
          />
        </View>
      </View>
    );

  return (
    <>
      <Sheet
        open={Boolean(item)}
        onClose={onClose}
        showClose
        hideFooterWithKeyboard
        divided
        snapPoints={['94%']}
        eyebrow="Lab package"
        title={item?.name ?? ''}
        subtitle={
          stage === 'where'
            ? 'Where are you? We list the laboratories nearest to you.'
            : stage === 'lab'
              ? `Laboratories that do every test in ${item?.name ?? 'this package'}. Same price at each one.`
              : 'Choose a time and how you want your results.'
        }
        footer={footer}>
        {item ? (
          <View className="gap-4">
            {stage !== 'checkout' ? (
              <View className="border-border gap-1 rounded-xl border p-3.5">
                <View className="flex-row justify-between gap-3">
                  <Text className="flex-1 text-[14px] font-semibold">{item.name}</Text>
                  <Text className="text-[14px] font-semibold">{formatNaira(item.priceKobo)}</Text>
                </View>
                <Text className="text-muted-foreground text-xs">{item.tests.join(', ')}</Text>
              </View>
            ) : null}
            {stage === 'where' ? (
              <View className="gap-2">
                <AddressField label="Your address" value={location} onChange={setLocation} />
                {item.homeVisit ? null : (
                  <Text className="text-muted-foreground text-xs leading-4.5">
                    This package is done at the laboratory, so we picked At the lab for you.
                  </Text>
                )}
              </View>
            ) : null}
            {stage === 'lab' ? (
              labs.isPending ? (
                <View className="items-center gap-2 py-4">
                  <ActivityIndicator />
                  <Text className="text-primary text-[13px] font-semibold" accessibilityLiveRegion="polite">
                    {searchStatus}
                  </Text>
                </View>
              ) : labs.isError ? (
                <Text className="text-destructive text-[13px]">{labs.error.message}</Text>
              ) : labs.data?.length ? (
                <View className="gap-3">
                  {labs.data.map((entry, index) => (
                    <Choosable
                      key={entry.id}
                      selected={picked?.id === entry.id}
                      label={entry.labName}
                      onPress={() => setPicked(entry)}>
                      <View className="gap-1.5">
                        <View className="flex-row justify-between gap-3">
                          <Text className="flex-1 text-[14px] font-semibold">{entry.labName}</Text>
                          <Text className="text-[14px] font-semibold">
                            {formatNaira(labCardTotal(item.priceKobo, 0, entry.discountPercent, entry.serviceFeeKobo).totalKobo)}
                          </Text>
                        </View>
                        <Text className="text-muted-foreground text-xs" numberOfLines={2}>
                          {entry.branchName} · {entry.address}
                        </Text>
                        <Text className="text-muted-foreground text-xs">
                          {[
                            entry.discountPercent ? `${entry.discountPercent}% partner discount` : null,
                            entry.labVisits ? 'Walk-in' : null,
                            entry.homeCollection && item.homeVisit
                              ? `Home visit +${formatNaira(entry.homeFeeKobo)}`
                              : null,
                            entry.turnaroundHours
                              ? `Results in about ${entry.turnaroundHours} hours`
                              : null,
                            nearness(entry, index === 0),
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </Text>
                      </View>
                    </Choosable>
                  ))}
                </View>
              ) : (
                <Text className="text-muted-foreground text-[13px] leading-5">
                  No laboratory near you does every test in this package yet.
                </Text>
              )
            ) : null}
            {stage === 'checkout' ? <LabCheckoutStep checkout={checkout} /> : null}
          </View>
        ) : null}
      </Sheet>
    </>
  );
}
