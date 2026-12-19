import { openMakeOrder } from '@/features/make-order/store';
import { ActionButton } from '@/components/shared/action-button';
import { CalendarCheck, FileText, FlaskConical, ShoppingBag, Trash2, Upload } from 'lucide-react-native';
import * as React from 'react';
import { LabBookingSheet } from '@/features/orders/components/lab-bookings-section';
import type { LabBooking } from '@/api/labs';
import { TEST_NOTE } from '../constants';
import type { CareTest, Encounter } from '../types';
import { formatDateTime, ORDER_WINDOW_NOTE, withinOrderWindow } from '../utils';
import { nameKey } from '@/features/lab-tests/components/lab-offers';
import { useBookedTests, useRequestedTests } from '../booked-tests';
import { showLabRequest } from '@/features/orders/ui-store';
import { router } from 'expo-router';
import { CareItemRow, type ItemTag } from './care-item-row';
import { showWhyNotOrder } from './why-not-order-sheet';

export type TestHandlers = {
  onOrder?: (test: CareTest) => void;
  onUpload?: (test: CareTest) => void;
  onViewResult?: (test: CareTest) => void;
  onDeleteResult?: (test: CareTest) => void;
};

type TestRowProps = {
  test: CareTest;
  encounter: Encounter;
  handlers?: TestHandlers;
  compact?: boolean;
  extra?: React.ReactNode;
};

// the one tag a test shows, with the reason behind it
function testTag(test: CareTest, orderOpen: boolean, booked = false, requested = false): ItemTag {
  if (test.status === 'resulted')
    return {
      tone: 'active',
      label: 'Result available',
      reason: 'The lab result has been uploaded.',
    };
  if (booked)
    return {
      tone: 'inactive',
      label: 'Already booked',
      reason: 'This test already has a lab booking.',
    };
  if (requested)
    return {
      tone: 'info',
      label: 'Active request',
      reason: 'Laboratories are pricing this test. Compare their offers.',
    };
  if (!orderOpen)
    return {
      tone: 'inactive',
      label: 'Order period passed',
      reason: ORDER_WINDOW_NOTE.test,
    };
  return {
    tone: 'info',
    label: 'Ready to order',
    reason: 'No result yet, so you can order this test from a lab.',
  };
}

export function TestRow({ test, encounter, handlers, compact = false, extra }: TestRowProps) {
  const resulted = test.status === 'resulted';
  const orderOpen = withinOrderWindow(encounter.testsFromIso, 'test');
  const booked = useBookedTests();
  // a test with a live or completed booking cannot be ordered again
  const booking = resulted ? undefined : booked.get(`${test.encounterId}::${test.name}`);
  const blocked = Boolean(booking);
  const requestId = useRequestedTests().get(`${test.encounterId}::${nameKey(test.name)}`);
  const requested = !resulted && !blocked && Boolean(requestId);
  const [shown, setShown] = React.useState<LabBooking | null>(null);
  const note = resulted
    ? 'Your uploaded report is available to view or download.'
    : test.note || TEST_NOTE;

  return (
    <>
      <CareItemRow
        compact={compact}
        badge={`Test #${test.n}`}
        title={test.name}
        tag={testTag(test, orderOpen, blocked, requested)}
        facts={[
          { label: 'Sample', value: test.sample },
          { label: 'Requested', value: formatDateTime(test.requestedIso) },
        ]}
        note={note}
        trailing={extra}
        actions={
          <>
            {resulted ? (
              <ActionButton
                label="View result"
                icon={FileText}
                onPress={() => handlers?.onViewResult?.(test)}
              />
            ) : (
              <>
                {booking ? (
                  <ActionButton
                    label="View booking"
                    icon={CalendarCheck}
                    onPress={() => setShown(booking)}
                  />
                ) : requested && requestId ? (
                  <ActionButton
                    label="Compare offers"
                    icon={FlaskConical}
                    onPress={() => {
                      router.navigate('/orders');
                      setTimeout(() => showLabRequest(requestId), 350);
                    }}
                  />
                ) : (
                  <ActionButton
                    label="Order"
                    icon={ShoppingBag}
                    accessibilityLabel={
                      blocked
                        ? 'Order. This test already has a lab booking.'
                        : orderOpen
                          ? 'Order'
                          : `Order. ${ORDER_WINDOW_NOTE.test}`
                    }
                    className={blocked || !orderOpen ? 'opacity-45' : undefined}
                    onPress={() => {
                      if (blocked) {
                        showWhyNotOrder('This test already has a lab booking.', 'test');
                        return;
                      }
                      if (!orderOpen) {
                        showWhyNotOrder(
                          ORDER_WINDOW_NOTE.test,
                          'test'
                        );
                        return;
                      }
                      if (handlers?.onOrder) handlers.onOrder(test);
                      else
                        openMakeOrder({
                          kind: 'lab',
                          sourceId: test.encounterId,
                          names: [test.name],
                        });
                    }}
                  />
                )}
                <ActionButton
                  label="Upload result"
                  icon={Upload}
                  variant="ghost"
                  onPress={() => handlers?.onUpload?.(test)}
                />
              </>
            )}
            {resulted ? (
              <ActionButton
                label="Delete"
                icon={Trash2}
                variant="danger"
                onPress={() => handlers?.onDeleteResult?.(test)}
              />
            ) : null}
          </>
        }
      />
      <LabBookingSheet booking={shown} onClose={() => setShown(null)} />
    </>
  );
}
