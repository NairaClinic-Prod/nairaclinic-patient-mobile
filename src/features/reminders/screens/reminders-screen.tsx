import { FadeIn } from '@/components/shared/fade-in';
import { SubScreen } from '@/components/shared/sub-screen';
import { AddButton } from '@/components/shared/add-button';
import { SegmentedControl } from '@/components/shared/segmented-control';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { StatTile } from '@/components/shared/stat-tile';
import {
  AlarmClock,
  BellRing,
  CalendarClock,
  PauseCircle,
  Plus,
  Search,
} from 'lucide-react-native';
import { useFocusEffect } from 'expo-router';
import * as React from 'react';
import { Alert, View } from 'react-native';
import { NextUpCard } from '../components/next-up-card';
import { CalendarPromptSheet } from '../components/calendar-prompt-sheet';
import { CalendarRow } from '../components/calendar-row';
import { ReminderFormSheet } from '../components/reminder-form-sheet';
import { ReminderRow } from '../components/reminder-row';
import { shouldAskNow, useCalendarPrompt } from '../hooks/use-calendar-prompt';
import { useReminders } from '../hooks/use-reminders';
import { takePendingDraft } from '../pending';
import { useServerReminders } from '@/api/reminders';
import type { ReminderDraft, ReminderGroup, ReminderState } from '../types';
import {
  blankDraft,
  formatNext,
  nextOccurrence,
  serverRowsOf,
  stateOf,
  type ServerRow,
} from '../utils';

type Filter = 'active' | 'inactive';
type Editing = { draft: ReminderDraft; id?: string };

type Row = {
  group: ReminderGroup;
  state: ReminderState;
  // a website-made group carries its pending server alerts so pause, resume and edit can act on them
  server: ServerRow | null;
};

const SEARCH_FROM = 6;

export function RemindersScreen() {
  const { groups, toggle, save, pauseServerRow, resumeServerRow } = useReminders();
  const server = useServerReminders();
  const calendar = useCalendarPrompt();
  const [calendarOpen, setCalendarOpen] = React.useState(false);
  const [filter, setFilter] = React.useState<Filter>('active');
  const [query, setQuery] = React.useState('');
  const [editing, setEditing] = React.useState<Editing | null>(null);
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const fallbackDraft = React.useMemo(blankDraft, []);

  // The phone's own groups plus the website's groups from the server, so the figures match
  // the web page. A group kept on the phone wins over its mirrored server copy.
  const rows: Row[] = React.useMemo(() => {
    const localIds = new Set(groups.map((group) => group.id));
    const local: Row[] = groups.map((group) => ({ group, state: stateOf(group), server: null }));
    const remote: Row[] = serverRowsOf(server.data ?? [])
      .filter((row) => !localIds.has(row.id))
      .map((row) => ({
        group: { id: row.id, meta: row.meta, paused: !row.active },
        state: (row.active ? 'active' : 'paused') as ReminderState,
        server: row,
      }));
    return [...local, ...remote];
  }, [groups, server.data]);
  const active = rows.filter((row) => row.state === 'active');
  const inactive = rows.filter((row) => row.state !== 'active');

  const needle = query.trim().toLowerCase();
  const shown = (filter === 'active' ? active : inactive).filter(({ group }) =>
    `${group.meta.title} ${group.meta.dose} ${group.meta.sourceLine}`.toLowerCase().includes(needle)
  );

  const next = active
    .map(({ group, server: serverRow }) => ({
      group,
      at: serverRow?.nextAt ?? nextOccurrence(group.meta),
    }))
    .filter((entry): entry is { group: ReminderGroup; at: Date } => entry.at !== null)
    .sort((a, b) => a.at.getTime() - b.at.getTime())[0];

  useFocusEffect(
    React.useCallback(() => {
      if (!calendar.ready) return;
      const timer = setTimeout(() => {
        if (shouldAskNow()) setCalendarOpen(true);
      }, 700);
      return () => clearTimeout(timer);
    }, [calendar.ready])
  );

  function openEditor(entry: Editing) {
    setEditing(entry);
    setSheetOpen(true);
  }

  useFocusEffect(
    React.useCallback(() => {
      const draft = takePendingDraft();
      if (draft) openEditor({ draft });
    }, [])
  );

  const addReminder = () => openEditor({ draft: blankDraft() });

  return (
    <SubScreen
      title="Reminders"
      description={active.length === 1 ? '1 active reminder' : `${active.length} active reminders`}
      right={<AddButton label="Add reminder" onPress={addReminder} />}>
      <View className="gap-3">
        {next ? (
          <FadeIn index={0}>
            <NextUpCard
              when={formatNext(next.at)}
              title={next.group.meta.title}
              detail={next.group.meta.dose}
            />
          </FadeIn>
        ) : null}

        <CalendarRow connected={calendar.connected} onPress={() => setCalendarOpen(true)} />

        <FadeIn index={1} className="flex-row gap-2.5">
          <StatTile label="Active" value={active.length} icon={BellRing} tone="mint" />
          <StatTile label="Paused" value={inactive.length} icon={PauseCircle} tone="warm" />
          <StatTile
            label="Next"
            value={next ? formatNext(next.at) : '—'}
            unit={next ? next.group.meta.title : undefined}
            icon={AlarmClock}
            tone="teal"
          />
        </FadeIn>

        <FadeIn index={2}>
          <SegmentedControl
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'active', label: 'Active', count: active.length },
              { value: 'inactive', label: 'Paused or ended', count: inactive.length },
            ]}
          />
        </FadeIn>

        {groups.length >= SEARCH_FROM ? (
          <View className="justify-center">
            <Input
              aria-label="Search your reminders"
              placeholder="Search reminders"
              value={query}
              onChangeText={setQuery}
              returnKeyType="search"
              style={{ height: 40, fontSize: 14 }}
              className="rounded-full bg-card pl-10"
            />
            <View className="absolute left-3.5" pointerEvents="none">
              <Icon as={Search} className="size-4 text-muted-foreground" />
            </View>
          </View>
        ) : null}

        <FadeIn index={3} className="overflow-hidden rounded-2xl bg-card">
          {shown.length ? (
            shown.map(({ group, state, server: serverRow }, index) => (
              <ReminderRow
                key={group.id}
                group={group}
                state={state}
                last={index === shown.length - 1}
                onToggle={() => {
                  const done = (failure: string | null) => {
                    if (failure) Alert.alert("Couldn't update the reminder", failure);
                  };
                  if (!serverRow) {
                    toggle(group.id).then(done);
                  } else if (state === 'active') {
                    pauseServerRow(serverRow).then(done);
                  } else {
                    resumeServerRow(serverRow).then(done);
                  }
                }}
                onOpen={() => openEditor({ draft: group.meta, id: group.id })}
              />
            ))
          ) : (
            <View className="items-center gap-2.5 px-6 py-8">
              <View className="size-10 items-center justify-center rounded-full bg-secondary">
                <Icon as={CalendarClock} className="size-4 text-primary" />
              </View>
              <Text className="text-center text-xs text-muted-foreground">
                {query
                  ? 'No reminders match your search.'
                  : filter === 'active'
                    ? 'No reminders yet. Add one for a medicine, a test or your own routine.'
                    : 'Paused and finished reminders will show up here.'}
              </Text>
              {!query && filter === 'active' ? (
                <Button size="sm" variant="default" className="rounded-xl" onPress={addReminder}>
                  <Icon as={Plus} className="size-3.5 text-primary-foreground" />
                  <Text className="text-xs">Add reminder</Text>
                </Button>
              ) : null}
            </View>
          )}
        </FadeIn>

        <ReminderFormSheet
          open={sheetOpen}
          draft={editing?.draft ?? fallbackDraft}
          editing={Boolean(editing?.id)}
          onClose={() => setSheetOpen(false)}
          onSave={async (draft) => {
            const staleServerIds =
              editing?.id != null
                ? (rows.find((row) => row.group.id === editing.id)?.server?.pendingIds ?? [])
                : [];
            const failure = await save(draft, editing?.id, staleServerIds);
            if (!failure) {
              setTimeout(() => {
                if (shouldAskNow()) setCalendarOpen(true);
              }, 900);
            }
            return failure;
          }}
        />
        <CalendarPromptSheet open={calendarOpen} onClose={() => setCalendarOpen(false)} />
      </View>
    </SubScreen>
  );
}
