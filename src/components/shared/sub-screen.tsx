import { BodyLayout } from '@/components/common/body-layout';
import { FadeIn } from '@/components/shared/fade-in';
import { SubScreenHeader } from '@/components/shared/sub-screen-header';
import { Text } from '@/components/ui/text';
import type * as React from 'react';
import { useTransitionReady } from '@/hooks/use-transition-ready';

type SubScreenProps = {
  title: string;
  description?: string;
  right?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
};

// The one shell for pages opened from the profile and other hubs: back button, blurred bar on scroll, then the page.
export function SubScreen({ title, description, right, footer, children }: SubScreenProps) {
  const ready = useTransitionReady();
  return (
    <BodyLayout scrollView fixedHeader className="gap-4 pt-2" footer={footer}>
      <SubScreenHeader title={title} right={right} />
      {description ? (
        <Text className="text-xs leading-4.5 text-muted-foreground">{description}</Text>
      ) : null}
      {ready ? <FadeIn index={1}>{children}</FadeIn> : null}
    </BodyLayout>
  );
}
