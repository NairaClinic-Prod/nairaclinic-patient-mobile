import { StatusPill, type PillTone } from '@/components/shared/status-pill';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import * as React from 'react';
import { Pressable, View } from 'react-native';
import { FactGrid, RecordNote, RecordRow, RecordTag } from './record-row';

export type ItemTag = { tone: PillTone; label: string; reason: string };

type Fact = { label: string; value: string };

type CareItemRowProps = {
  badge: string;
  title: React.ReactNode;
  tag: ItemTag | null;
  facts: Fact[];
  note: string;
  actions?: React.ReactNode;
  trailing?: React.ReactNode;
  compact?: boolean;
};

// one design for medicines and tests: badge and name, one tag with Show details on the same line, the reason and facts when opened, a note, then the actions
export function CareItemRow({
  badge,
  title,
  tag,
  facts,
  note,
  actions,
  trailing,
  compact = false,
}: CareItemRowProps) {
  const [showFacts, setShowFacts] = React.useState(false);
  return (
    <RecordRow actions={actions} trailing={trailing}>
      <View className="gap-1">
        <RecordTag>{badge}</RecordTag>
        <Text className="text-base leading-5.5 font-bold">{title}</Text>
      </View>
      {compact ? null : (
        <View className="w-full flex-row items-center justify-between gap-3">
          <View className="min-w-0 shrink">
            {tag ? <StatusPill tone={tag.tone}>{tag.label}</StatusPill> : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: showFacts }}
            onPress={() => setShowFacts((open) => !open)}
            className="shrink-0 flex-row items-center gap-1 py-1 active:opacity-70">
            <Text className="text-sm font-medium text-primary">
              {showFacts ? 'Hide details' : 'Show details'}
            </Text>
            <Icon as={showFacts ? ChevronUp : ChevronDown} className="size-4 text-primary" />
          </Pressable>
        </View>
      )}
      {compact || !showFacts ? null : (
        <>
          {tag ? (
            <Text className="text-[13px] leading-5 text-muted-foreground">
              <Text className="text-[13px] font-semibold text-foreground">{tag.label}</Text>
              {` - ${tag.reason}`}
            </Text>
          ) : null}
          <FactGrid facts={facts} />
        </>
      )}
      <RecordNote>{note}</RecordNote>
    </RecordRow>
  );
}
