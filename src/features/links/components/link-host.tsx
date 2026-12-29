import { useSession } from '@/lib/auth/session';
import * as React from 'react';
import { forgetLink, openLinkSignedIn, useWaitingLink } from '../message-link';

// Lives inside the signed-in app: opens the item a WhatsApp button was about, also right after signing in.
export function LinkHost() {
  const code = useWaitingLink();
  const { status } = useSession();

  React.useEffect(() => {
    if (!code || status !== 'signedIn') return;
    forgetLink();
    openLinkSignedIn(code);
  }, [code, status]);

  return null;
}
