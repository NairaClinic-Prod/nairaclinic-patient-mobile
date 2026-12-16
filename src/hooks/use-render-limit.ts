import { useScrollContext } from '@/components/common/scroll-context';
import * as React from 'react';

// Long lists mount a first screenful, then grow by a step each time the page scrolls near its end.
export function useRenderLimit(total: number, step = 6) {
  const scroll = useScrollContext();
  const [limit, setLimit] = React.useState(step);

  React.useEffect(
    () => scroll?.onNearEnd(() => setLimit((current) => current + step)),
    [scroll, step]
  );

  return scroll ? Math.min(total, limit) : total;
}
