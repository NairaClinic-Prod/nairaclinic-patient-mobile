import { ChipTabs } from '@/components/shared/chip-tabs';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { CARE_PLAN_TABS } from '@/features/care-plan/constants';
import {
  EncounterAccordion,
  type EncounterHandlers,
} from '@/features/care-plan/components/encounter-accordion';
import { carePlanHandlers, findSpecialist, openReferralLetter } from '@/features/care-plan/actions';
import { CarePlanSheets } from '@/features/care-plan/components/care-plan-sheets';
import { PdfButton } from '@/features/care-plan/components/pdf-button';
import { downloadSummary, pdfKeys } from '@/features/care-plan/documents';
import { ReferralRow } from '@/features/care-plan/components/referral-row';
import { SectionCard } from '@/features/care-plan/components/section-card';
import { useCarePlan } from '@/features/care-plan/store';
import type { CarePlanTab } from '@/features/care-plan/types';
import { defaultOpenEncounter } from '@/features/care-plan/utils';
import { ChevronsDownUp, Download, Layers } from 'lucide-react-native';
import * as React from 'react';
import { Alert, View } from 'react-native';
import { ActionButton } from '@/components/shared/action-button';
import { useRenderLimit } from '@/hooks/use-render-limit';
import { toast } from '@/lib/toast';
import { clearVisitOpener, useVisitOpener } from '../ui-store';

const EMPTY: Record<Exclude<CarePlanTab, 'all'>, string> = {
  test: 'No lab orders on record.',
  medication: 'No medicines on record.',
  referral: 'No referrals on record.',
};

const NOTHING_TO_ORDER_NOTE =
  "Your doctor didn't add medicines or tests to this visit. Your next steps are in the message we sent you.";

type CarePlanSectionProps = { handlers?: EncounterHandlers };

export function CarePlanSection({ handlers = carePlanHandlers }: CarePlanSectionProps) {
  const { encounters, visitIds, referrals, settled } = useCarePlan();
  const [tab, setTab] = React.useState<CarePlanTab>('all');
  const [open, setOpen] = React.useState<string | null | undefined>(undefined);

  const withMeds = encounters.filter((encounter) => encounter.medications.length);
  const withTests = encounters.filter((encounter) => encounter.tests.length);
  const counts = {
    medication: withMeds.reduce((sum, encounter) => sum + encounter.medications.length, 0),
    test: withTests.reduce((sum, encounter) => sum + encounter.tests.length, 0),
    referral: referrals.length,
  };

  const visible =
    tab === 'medication'
      ? withMeds
      : tab === 'test'
        ? withTests
        : tab === 'referral'
          ? []
          : encounters;
  const openId = open === undefined ? defaultOpenEncounter(visible) : open;
  const scrolled = useRenderLimit(visible.length);

  // a message's button can ask for one visit: it opens here, however far down the list it is
  const { visitId } = useVisitOpener();
  const [shownId, setShownId] = React.useState<string | null>(null);
  const found = visitId ? encounters.some((encounter) => encounter.id === visitId) : false;
  React.useEffect(() => {
    if (!visitId || (!found && !settled)) return;
    clearVisitOpener();
    if (!found) {
      if (visitIds.includes(visitId)) Alert.alert('Your visit', NOTHING_TO_ORDER_NOTE);
      else toast.error("We couldn't find this visit on your account.");
      return;
    }
    setTab('all');
    setOpen(visitId);
    setShownId(visitId);
  }, [visitId, found, settled, visitIds]);
  const shownAt = shownId ? visible.findIndex((encounter) => encounter.id === shownId) : -1;
  const limit = Math.max(scrolled, shownAt + 1);
  const showReferrals =
    (tab === 'all' || tab === 'referral') && referrals.length > 0 && limit >= visible.length;

  return (
    <View className="gap-3">
      <CarePlanSheets />
      <ChipTabs
        value={tab}
        onChange={(next) => {
          setTab(next);
          setOpen(undefined);
        }}
        options={CARE_PLAN_TABS.map(({ value, label }) => ({
          value,
          label,
          count:
            value === 'all' ? counts.medication + counts.test + counts.referral : counts[value],
        }))}
      />

      {visible.length ? (
        <View className="w-full flex-row items-center justify-between">
          <View className="w-full flex-row items-center justify-between">
            <PdfButton
              pdfKey={pdfKeys.summary}
              label="Summary"
              icon={Download}
              variant="ghost"
              onPress={() => downloadSummary(encounters, referrals)}
            />
            <ActionButton
              label="Collapse all"
              icon={ChevronsDownUp}
              variant="ghost"
              disabled={!openId}
              onPress={() => setOpen(null)}
            />
          </View>
        </View>
      ) : null}

      {visible.length ? (
        <EncounterAccordion
          encounters={visible.slice(0, limit)}
          tab={tab}
          open={openId}
          revealId={shownId}
          onToggle={(id) => {
            setShownId(null);
            setOpen(openId === id ? null : id);
          }}
          handlers={handlers}
        />
      ) : tab !== 'all' && tab !== 'referral' ? (
        <Empty text={EMPTY[tab]} />
      ) : null}

      {showReferrals ? (
        <View className="overflow-hidden rounded-2xl">
          <SectionCard title="Referrals & specialist care" count={referrals.length}>
            {referrals.map((referral) => (
              <ReferralRow
                key={referral.id}
                referral={referral}
                onFindSpecialist={findSpecialist}
                onLetter={openReferralLetter}
              />
            ))}
          </SectionCard>
        </View>
      ) : tab === 'referral' ? (
        <Empty text={EMPTY.referral} />
      ) : null}
    </View>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <View className="items-center rounded-2xl border border-dashed border-border px-4 py-10">
      <Text className="text-center text-sm text-muted-foreground">{text}</Text>
    </View>
  );
}
