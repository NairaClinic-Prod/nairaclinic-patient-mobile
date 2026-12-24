import * as React from 'react';

const STEP_AT_MS = [900, 2_200, 4_500];

// what the search is doing, in the order the server does it, so a wait never looks stuck
export function useSearchStatus(active: boolean, kind: 'pharmacy' | 'lab', withDelivery: boolean): string {
  const [step, setStep] = React.useState(0);
  React.useEffect(() => {
    if (!active) return;
    const timers = STEP_AT_MS.map((ms, index) => setTimeout(() => setStep(index + 1), ms));
    return () => {
      timers.forEach(clearTimeout);
      setStep(0);
    };
  }, [active]);
  return [
    kind === 'lab' ? 'Finding laboratories near you…' : 'Finding pharmacies near you…',
    kind === 'lab' ? 'Checking your tests…' : 'Checking your medicines…',
    withDelivery ? 'Getting delivery prices…' : 'Comparing prices…',
    'Almost done…',
  ][step]!;
}
