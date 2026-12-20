import type { PriceRequest } from '@/api/labs';
import type { PillTone } from '@/components/shared/status-pill';
import { plural } from '@/features/orders/utils';

// The badge on a lab price request, worded like the website: the replies so far, or why there are none.
export function labRequestStatus(request: Pick<PriceRequest, 'replies' | 'noLabsAround'>): {
  tone: PillTone;
  text: string;
} {
  const replies = request.replies.length;
  if (replies) return { tone: 'pending', text: plural(replies, 'offer') };
  return { tone: 'info', text: request.noLabsAround ? 'No laboratory around' : 'Waiting for offers' };
}
