import { PressableScale } from '@/components/shared/pressable-scale';
import { Sheet } from '@/components/shared/sheet';
import { TextField } from '@/components/shared/text-field';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { Check, ChevronDown, FileText, ImagePlus, X } from 'lucide-react-native';
import * as React from 'react';
import { Image, Pressable, View } from 'react-native';
import { MAX_DOCUMENTS, MAX_PHOTOS, REASON_OPTIONS } from '../constants';
import type { BookingIdentity } from '../identity';
import type { LocalDocument } from '../book';

type DetailsCardProps = {
  identity: BookingIdentity;
  reason: string;
  onReason: (value: string) => void;
  // a referral visit has its reason fixed
  reasonLocked?: boolean;
  symptoms: string;
  onSymptoms: (value: string) => void;
  photos: string[];
  onPhotos: (value: string[]) => void;
  documents: LocalDocument[];
  onDocuments: (value: LocalDocument[]) => void;
};

function ReasonField({
  value,
  onChange,
  locked = false,
}: {
  value: string;
  onChange: (value: string) => void;
  locked?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const current = locked
    ? { value: 'referral', label: 'Referral' }
    : REASON_OPTIONS.find((option) => option.value === value);

  return (
    <View className="gap-1.5">
      <Text className="text-xs font-semibold text-muted-foreground">
        {'Reason for visit'}
        <Text className="text-xs font-semibold text-destructive">{' *'}</Text>
      </Text>
      <PressableScale
        scaleTo={0.99}
        role="button"
        accessibilityLabel={`Reason for visit: ${current?.label ?? 'not chosen'}`}
        disabled={locked}
        onPress={() => setOpen(true)}
        className={cn(
          'h-12 flex-row items-center justify-between rounded-2xl bg-muted px-4',
          locked && 'opacity-60'
        )}>
        <Text className={cn('text-[15px]', current ? 'font-medium' : 'text-muted-foreground')}>
          {current?.label ?? 'Choose a reason'}
        </Text>
        <Icon as={ChevronDown} className="size-4 text-muted-foreground" />
      </PressableScale>
      <Sheet open={open} onClose={() => setOpen(false)} title="Reason for visit">
        <View className="overflow-hidden rounded-3xl bg-muted">
          {REASON_OPTIONS.map((option, index) => {
            const selected = option.value === value;
            return (
              <Pressable
                key={option.value}
                role="button"
                accessibilityState={{ selected }}
                onPress={() => {
                  Haptics.selectionAsync();
                  onChange(option.value);
                  setOpen(false);
                }}
                className={cn(
                  'h-12 flex-row items-center justify-between border-border/70 px-4 active:opacity-70',
                  index < REASON_OPTIONS.length - 1 && 'border-b'
                )}>
                <Text
                  className={cn(
                    'text-[14px]',
                    selected ? 'font-bold text-primary' : 'font-medium'
                  )}>
                  {option.label}
                </Text>
                {selected ? <Icon as={Check} className="size-4 text-primary" /> : null}
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </View>
  );
}

function PhotoPicker({
  photos,
  onChange,
}: {
  photos: string[];
  onChange: (value: string[]) => void;
}) {
  async function add() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_PHOTOS - photos.length,
      quality: 0.7,
    });
    if (!result.canceled) {
      onChange([...photos, ...result.assets.map((asset) => asset.uri)].slice(0, MAX_PHOTOS));
    }
  }

  return (
    <View className="gap-2">
      <Text className="text-xs font-semibold text-muted-foreground">
        {'Photos '}
        <Text className="text-xs font-normal text-muted-foreground">(optional)</Text>
      </Text>
      <Text className="text-xs leading-4.5 text-muted-foreground">
        Upload clear photos of any visible symptoms (e.g. rash, swelling, test result, current
        drug). Ensure good lighting and focus. Min 640x480 px recommended.
      </Text>
      <View className="flex-row flex-wrap gap-2.5">
        {photos.map((uri) => (
          <View key={uri} className="size-20 overflow-hidden rounded-xl bg-muted">
            <Image source={{ uri }} className="size-full" />
            <Pressable
              role="button"
              accessibilityLabel="Remove photo"
              hitSlop={6}
              onPress={() => onChange(photos.filter((item) => item !== uri))}
              className="absolute top-1 right-1 size-5 items-center justify-center rounded-full bg-black/60">
              <Icon as={X} className="size-3 text-white" />
            </Pressable>
          </View>
        ))}
        {photos.length < MAX_PHOTOS ? (
          <PressableScale
            scaleTo={0.95}
            role="button"
            accessibilityLabel="Add photos"
            onPress={add}
            className="size-20 items-center justify-center gap-1 rounded-xl border border-dashed border-primary/50 bg-secondary/40">
            <Icon as={ImagePlus} className="size-5 text-primary" />
            <Text className="text-[11px] font-semibold text-primary">Add</Text>
          </PressableScale>
        ) : null}
      </View>
    </View>
  );
}

function DocumentPickerField({
  documents,
  onChange,
}: {
  documents: LocalDocument[];
  onChange: (value: LocalDocument[]) => void;
}) {
  const [error, setError] = React.useState<string | null>(null);

  async function add() {
    setError(null);
    const result = await DocumentPicker.getDocumentAsync({
      type: [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'image/jpeg',
        'image/png',
        'image/heic',
        'image/heif',
        'image/webp',
      ],
      multiple: true,
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;
    const overLimit = result.assets.find((asset) => (asset.size ?? 0) > 20 * 1024 * 1024);
    if (overLimit) {
      setError(`${overLimit.name} is over 20MB.`);
      return;
    }
    const picked: LocalDocument[] = result.assets.map((asset) => ({
      uri: asset.uri,
      name: asset.name,
      type: asset.mimeType ?? null,
    }));
    onChange([...documents, ...picked].slice(0, MAX_DOCUMENTS));
  }

  return (
    <View className="gap-2">
      <Text className="text-xs font-semibold text-muted-foreground">
        {'Documents '}
        <Text className="text-xs font-normal text-muted-foreground">(optional)</Text>
      </Text>
      <Text className="text-xs leading-4.5 text-muted-foreground">
        Upload relevant documents such as lab results, prescriptions, or medical reports. PDF, Word,
        or image files up to 10MB each.
      </Text>
      {error ? (
        <Text role="alert" className="text-xs text-destructive">
          {error}
        </Text>
      ) : null}
      {documents.length ? (
        <View className="gap-2">
          {documents.map((doc) => (
            <View
              key={`${doc.uri}-${doc.name}`}
              className="flex-row items-center justify-between gap-2 rounded-xl bg-muted px-3 py-2.5">
              <View className="min-w-0 flex-1 flex-row items-center gap-2">
                <Icon as={FileText} className="size-4 shrink-0 text-primary" />
                <Text className="min-w-0 flex-1 text-xs font-medium" numberOfLines={1}>
                  {doc.name}
                </Text>
              </View>
              <Pressable
                role="button"
                accessibilityLabel={`Remove ${doc.name}`}
                hitSlop={6}
                onPress={() => onChange(documents.filter((item) => item.uri !== doc.uri))}
                className="size-6 items-center justify-center rounded-full bg-black/10">
                <Icon as={X} className="size-3 text-foreground" />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
      {documents.length < MAX_DOCUMENTS ? (
        <PressableScale
          scaleTo={0.98}
          role="button"
          accessibilityLabel={documents.length > 0 ? 'Add more documents' : 'Choose documents'}
          onPress={add}
          className="h-11 items-center justify-center rounded-2xl border border-border bg-card px-4">
          <Text className="text-[13px] font-semibold text-foreground">
            {documents.length > 0 ? 'Add more documents' : 'Choose documents'}
          </Text>
        </PressableScale>
      ) : null}
    </View>
  );
}

export function DetailsCard({
  identity,
  reason,
  onReason,
  reasonLocked = false,
  symptoms,
  onSymptoms,
  photos,
  onPhotos,
  documents,
  onDocuments,
}: DetailsCardProps) {
  return (
    <View className="gap-4 rounded-2xl bg-card p-4">
      <View className="gap-1">
        <Text className="text-[15px] font-bold">Your details</Text>
        <Text className="text-xs text-muted-foreground">
          {identity.name ? `Booking for ${identity.name}` : 'Tell us about this visit.'}
        </Text>
      </View>
      <ReasonField value={reason} onChange={onReason} locked={reasonLocked} />
      <TextField
        label="Symptoms (optional)"
        multiline
        tone="muted"
        placeholder="Describe your symptoms…"
        value={symptoms}
        onChangeText={onSymptoms}
        maxLength={1000}
      />
      <PhotoPicker photos={photos} onChange={onPhotos} />
      <DocumentPickerField documents={documents} onChange={onDocuments} />
    </View>
  );
}
