import { ActionButton } from '@/components/shared/action-button';
import { Sheet } from '@/components/shared/sheet';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { createStore } from '@/lib/store';
import { router } from 'expo-router';
import { Info, Stethoscope } from 'lucide-react-native';
import { View } from 'react-native';

type Item = 'medicine' | 'test';

const store = createStore({ reason: null as string | null, item: 'medicine' as Item });

// Explains why an order button is switched off, the same popup the website shows.
export const showWhyNotOrder = (reason: string, item: Item = 'medicine') =>
  store.set({ reason, item });

const close = () => store.set((state) => ({ ...state, reason: null }));

// Mounted once in the signed-in layout; any order button can open it with showWhyNotOrder.
export function WhyNotOrderSheet() {
  const { reason, item } = store.useValue();
  return (
    <Sheet
      open={Boolean(reason)}
      onClose={close}
      title="Why can’t I order this?"
      subtitle={reason ?? undefined}
      footer={
        <ActionButton
          size="md"
          icon={Stethoscope}
          label="Consult a doctor"
          onPress={() => {
            close();
            router.push('/book');
          }}
        />
      }>
      <View className="flex-row items-start gap-2.5 rounded-2xl bg-warning-soft px-3.5 py-3">
        <Icon as={Info} className="mt-0.5 size-4 text-warning" />
        <Text className="min-w-0 flex-1 text-[13px] leading-5 text-warning">
          {item === 'test'
            ? 'If you need new tests, consult a doctor and they can request them for you.'
            : 'If you need this medicine again, consult a doctor and they can prescribe it for you.'}
        </Text>
      </View>
    </Sheet>
  );
}
