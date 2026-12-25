import { ActionButton } from '@/components/shared/action-button';
import * as React from 'react';
import { Linking } from 'react-native';
import { attempt } from '../actions';

// opens a payment receipt PDF
export function ReceiptButton({ getLink }: { getLink: () => Promise<{ url: string }> }) {
  const [busy, setBusy] = React.useState(false);
  return (
    <ActionButton
      size="md"
      variant="outline"
      label={busy ? 'Opening…' : 'Receipt'}
      disabled={busy}
      onPress={async () => {
        setBusy(true);
        const receipt = await attempt("Couldn't open the receipt", getLink);
        setBusy(false);
        if (receipt) Linking.openURL(receipt.url);
      }}
    />
  );
}
