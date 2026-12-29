import { openConsultation } from '@/features/consultations/ui-store';
import {
  showLabBooking,
  showLabRequest,
  showOrder,
  showRequest,
} from '@/features/orders/ui-store';
import { referralPath } from '@/features/home/referral-path';
import { request } from '@/api/client';
import { openMakeOrder } from '@/features/make-order/store';
import { goToMain, openPath } from '@/lib/navigation';

// What a notification carries: its dataJson, with every value a string when it came by push.
export type NotificationData = Record<string, unknown> | null | undefined;

// Where to go, and what to open on top once there.
type Target = { path: string; then?: () => void };

const text = (data: NotificationData, key: string) => {
  const value = data?.[key];
  return typeof value === 'string' && value ? value : null;
};

// the tab first, then the item, once the tab has mounted
const onOrders = (open: () => void): Target => ({ path: '/orders', then: open });
const consultation = (id: string): Target => ({ path: '/home', then: () => openConsultation(id) });

// The patient website's addresses, turned into the app's own screens.
function fromWebPath(webPath: string): Target | null {
  const [pathname = '', search = ''] = webPath.split('?');
  const params = new URLSearchParams(search);
  const view = params.get('view');
  if (pathname === '/patients/orders' && view) return onOrders(() => showOrder(view));
  const replies = pathname.match(/^\/patients\/orders\/requests\/([^/]+)/);
  if (replies?.[1]) {
    const id = decodeURIComponent(replies[1]);
    return onOrders(() => showRequest(id));
  }
  const call = params.get('consultationId');
  if (pathname.startsWith('/patients/call') && call) return consultation(call);
  const doctor = pathname.match(/^\/doctor\/([^/]+)/);
  if (doctor?.[1]) return { path: `/book/doctor/${doctor[1]}` };
  if (pathname.startsWith('/order/')) return { path: '/orders' };
  const map: Record<string, string> = {
    '/patients': '/home',
    '/patients/dashboard': '/home',
    '/patients/consult': '/book',
    '/patients/orders': '/orders',
    '/patients/labs': '/lab',
    '/patients/record': '/records',
    '/patients/records': '/records',
    '/patients/care-plan': '/records',
    '/patients/wallet': '/wallet',
    '/patients/subscription': '/membership',
    '/patients/membership': '/membership',
    '/patients/doctor-plans': '/doctor-plans',
    '/patients/reminders': '/reminders',
    '/patients/notifications': '/notifications',
    '/patients/settings': '/settings',
    '/patients/profile': '/profile',
  };
  if (map[pathname]) return { path: map[pathname] };
  // already an app path
  if (pathname.startsWith('/') && !pathname.startsWith('/patients')) return { path: webPath };
  return null;
}

// Where a notification leads: the exact screen and item it is about, never just the home page when
// the data says more. Every new notification kind must be handled here (see AGENTS.md "Push deep links").
export function resolveNotification(data: NotificationData): Target {
  const kind = text(data, 'kind') ?? '';
  const requestId = text(data, 'requestId');
  // order_for_you: an organization ordered these medicines for the patient
  if ((kind === 'pharmacy_request' || kind === 'order_for_you') && requestId) return onOrders(() => showOrder(requestId));
  const shoppingRequestId = text(data, 'shoppingRequestId');
  if (shoppingRequestId) return onOrders(() => showRequest(shoppingRequestId));
  const referralId = text(data, 'referralId');
  const referralSpecialty = text(data, 'specialty');
  if (kind === 'referral' && referralId && referralSpecialty)
    return {
      path: referralPath({
        id: referralId,
        specialty: referralSpecialty,
        doctorSlug: text(data, 'doctorSlug'),
      }),
    };
  const bookingId = text(data, 'bookingId');
  if (kind === 'lab_booking' && bookingId)
    return { path: '/lab', then: () => showLabBooking(bookingId) };
  if (kind === 'lab_request' && requestId) return onOrders(() => showLabRequest(requestId));
  if (kind.startsWith('doctor_plan')) return { path: '/doctor-plans' };
  if (
    kind.startsWith('subscription') ||
    kind === 'downgrade_scheduled' ||
    kind === 'renewal' ||
    kind === 'patient_subscription_member'
  )
    return { path: '/membership' };
  if (kind === 'reminder' || text(data, 'reminderId')) return { path: '/reminders' };
  if (kind === 'topup') return { path: '/wallet' };
  // the reminder is about booking the next visit, not about the old one it carries the id of
  const slug = text(data, 'bookingLink')?.match(/\/doctor\/([^/?#]+)/)?.[1];
  if (kind === 'followup_booking' && slug) return { path: `/book/doctor/${slug}` };
  // a cancelled visit points to the doctor's booking page instead of the visit itself
  const rebook = text(data, 'path') ?? '';
  if (rebook.startsWith('/doctor/') || rebook === '/patients/consult') {
    const target = fromWebPath(rebook);
    if (target) return target;
  }
  const consultationId = text(data, 'consultationId');
  if (consultationId) return consultation(consultationId);
  const path = text(data, 'path');
  if (path) {
    const mapped = fromWebPath(path);
    if (mapped) return mapped;
  }
  return { path: '/notifications' };
}

type LinkedOrder = {
  kind: 'medicine' | 'lab';
  stage?: string;
  prescriptionId?: string | null;
  consultationId?: string | null;
  requestId?: string | null;
  payOrderId?: string | null;
  orderIds?: string[];
};

// An order an organization sent the patient: opens at the step it has reached by now, not when it was sent.
async function openLinkedOrder(code: string) {
  openPath('/orders');
  const [order] = await Promise.all([
    request<LinkedOrder>(`/order-links/${encodeURIComponent(code)}`).catch(() => null),
    new Promise((done) => setTimeout(done, 350)),
  ]);
  if (!order) return;
  const lab = order.kind === 'lab';
  const first = order.orderIds?.[0];
  if (order.stage === 'choose' && order.requestId) {
    if (lab) showLabRequest(order.requestId);
    else showRequest(order.requestId);
  } else if (order.stage === 'pay' && order.payOrderId) showOrder(order.payOrderId);
  else if ((order.stage === 'track' || order.stage === 'done') && first) {
    if (lab) showLabBooking(first);
    else showOrder(first);
  } else if (order.stage === 'start') {
    if (lab) openMakeOrder({ kind: 'lab', sourceId: order.consultationId ?? undefined });
    else openMakeOrder({ kind: 'medication', prescriptionId: order.prescriptionId ?? undefined });
  }
}

const linkedOrderCode = (data: NotificationData) => text(data, 'path')?.match(/^\/order\/([^/?#]+)/)?.[1] ?? null;

// Opens the screen for a patient website address, such as the page behind a WhatsApp button.
export function openWebPath(webPath: string) {
  const code = webPath.match(/^\/order\/([^/?#]+)/)?.[1];
  if (code) return void openLinkedOrder(code);
  goTo(fromWebPath(webPath) ?? { path: '/notifications' });
}

function goTo(target: Target) {
  if (target.path === '/home') goToMain('/home');
  else openPath(target.path);
  if (target.then) setTimeout(target.then, 350);
}

export const notificationTarget = (data: NotificationData) => resolveNotification(data).path;

export function openNotification(data: NotificationData) {
  const code = linkedOrderCode(data);
  if (code) return void openLinkedOrder(code);
  goTo(resolveNotification(data));
}
