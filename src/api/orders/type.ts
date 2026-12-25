export type OrderStatus =
  'new' | 'quoted' | 'accepted' | 'preparing' | 'ready' | 'completed' | 'declined' | 'cancelled' | 'expired';

export type OrderView = 'requests' | 'closed' | 'active' | 'history';

export type OrderItem = {
  id: string;
  name: string;
  strength: string;
  form: string;
  instructions: string;
  quantity: number;
  unitPriceKobo: number | null;
  // false only when the pharmacy priced the order and doesn't stock this one
  available: boolean;
};

export type PharmacyOrder = {
  id: string;
  // set when an organization ordered it for the patient; it comes without prices
  orderedBy: { name: string } | null;
  // an organization started it and nobody has paid yet
  startedBy: { name: string } | null;
  reference: string;
  shoppingRequestId: string | null;
  // which prescription or outside record this order came from
  prescriptionId: string | null;
  externalRecordId: string | null;
  status: OrderStatus;
  createdAt: string;
  // One month after the medicines were prescribed or added; reorders stop here.
  orderWindowEndsAt: string | null;
  pharmacyName: string;
  pharmacyAddress: string | null;
  pharmacyState: string | null;
  pharmacyPhone: string | null;
  fulfilment: 'pickup' | 'delivery';
  deliveryArea: string | null;
  items: OrderItem[];
  totalKobo: number | null;
  deliveryFeeKobo: number;
  serviceFeeKobo: number;
  paid: boolean;
  // true for whoever paid: their receipt can be opened
  receipt: boolean;
  paymentPending: boolean;
  cancellable: boolean;
  collectionCode: string | null;
  declineReason: string | null;
  deliveryStatus: string | null;
  contactName: string;
  contactPhone: string;
  deliveryAddress: string | null;
  trackingUrl: string | null;
  rider: { name: string | null; phone: string | null } | null;
  // Plain words about when the rider arrives, when the server can tell.
  etaText: string | null;
  timeline: { status: OrderStatus; at: string; note?: string }[];
  urgent: boolean;
  paymentReference: string | null;
  refundStatus: string | null;
  cancelToWallet: boolean;
  // the request went to several pharmacies; the first to accept sends a price
  sentToAll: { waiting: number } | null;
  quoteNote: string | null;
  quoteValidUntil: string | null;
  delivery: {
    reference: string;
    status: string;
    waybillUrl: string | null;
    eta: DeliveryEta | null;
  } | null;
};

export type DeliveryEta = {
  phase: 'finding_rider' | 'rider_to_pharmacy' | 'at_pharmacy' | 'on_the_way' | 'delivered' | 'ended';
  at: string | null;
  minutesLeft: number | null;
  rough: boolean;
};

export type DeliveryTracking = {
  delivery: {
    reference: string;
    status: string;
    trackingUrl: string | null;
    waybillUrl: string | null;
    rider: { name?: string; phone?: string } | null;
    eta: DeliveryEta | null;
  };
  timeline: { status: string; note?: string; at: string }[];
};

export type RequestItem = {
  id: string;
  name: string;
  status: string;
  quantity: number;
  brand?: string | null;
};

export type OfferLine = { itemId: string; unitPriceKobo: number | null; quantity: number };

export type PharmacyOffer = {
  id: string;
  pharmacyId: string;
  name: string;
  branch: string | null;
  replied: boolean;
  asked: boolean;
  covers: number;
  estimatedTotalKobo: number;
  deliveryFeeKobo: number;
  discountKobo: number;
  discountPercent: number;
  distanceMeters: number | null;
  etaMinutes: number | null;
  address: string;
  lines: OfferLine[];
};

export type TimelineEntry = { at: string; tone: 'info' | 'good' | 'warn' | 'bad'; text: string };

export type RequestOrder = {
  id: string;
  reference: string;
  status: OrderStatus;
  pharmacyName: string;
  totalKobo: number | null;
  paid: boolean;
};

export type ShoppingRequest = {
  id: string;
  // an organization started it for the patient
  startedBy: { name: string } | null;
  reference: string;
  // which prescription or outside record the request came from, so it can be reordered
  prescriptionId: string | null;
  externalRecordId: string | null;
  createdAt: string;
  orderWindowEndsAt: string | null;
  status: 'open' | 'closed' | 'expired' | 'cancelled';
  fulfilment: 'pickup' | 'delivery';
  area: string | null;
  items: RequestItem[];
  replies: number;
  waiting: number;
  deliveryAddress: string | null;
  expiresAt: string | null;
  offers: PharmacyOffer[];
  timeline: TimelineEntry[];
  orders: RequestOrder[];
  // Filled when the full request has been loaded; the list only has the basics.
  detailed: boolean;
  maxPharmacies: number;
  search: { widerSuggested: boolean; widerText: string; searchedText: string } | null;
  returnPolicy: string | null;
};

export type LabBookingStatus =
  | 'pending_payment'
  | 'booked'
  | 'collector_assigned'
  | 'checked_in'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type LabResult = {
  id: string;
  fileName: string;
  testNames: string[];
  version: number;
  releasedAt: string | null;
  url: string | null;
};

export type LabBooking = {
  id: string;
  reference: string;
  status: LabBookingStatus;
  consultationId: string | null;
  // set when an organization ordered it for the patient; it comes without prices
  orderedBy: { name: string } | null;
  // an organization started it and nobody has paid yet
  startedBy: { name: string } | null;
  // where the booking came from, so the card can say so
  source: 'package' | 'single' | 'consultation' | 'upload';
  packageName: string | null;
  isFullPackage: boolean;
  testsKobo: number;
  contactName: string;
  contactPhone: string;
  sampleIssue: string | null;
  labName: string;
  branchName: string;
  address: string;
  collection: 'lab_visit' | 'home';
  slotStart: string;
  slotEnd: string;
  // a lab visit is a walk-in: any time the branch is open until slotEnd
  walkIn: boolean;
  items: { id: string; name: string; priceKobo: number; released: boolean }[];
  homeFeeKobo: number;
  serviceFeeKobo: number;
  deliveryFeeKobo: number;
  totalKobo: number;
  paid: boolean;
  canCancel: boolean;
  resultDelivery: 'delivery' | 'collection';
  deliveryStatus: 'pending' | 'dispatched' | 'delivered' | null;
  collector: { name: string; phone: string | null } | null;
  cancelReason: string | null;
  refundStatus: string | null;
  results: LabResult[];
  // what happened to the booking so far, oldest first
  history: { at: string; title: string; detail: string }[];
  // already on the patient's connected calendar
  calendarAdded: boolean;
};

export type OrdersData = {
  orders: PharmacyOrder[];
  requests: ShoppingRequest[];
  labBookings: LabBooking[];
  labRequests: import('../labs/type').PriceRequest[];
};

// What the server sends. These are only the fields the screens use.
export type RawOrder = {
  id: string;
  receipt?: boolean;
  orderedBy?: { name: string } | null;
  startedBy?: { name: string } | null;
  reference: string;
  shoppingRequestId?: string | null;
  prescriptionId?: string | null;
  externalRecordId?: string | null;
  status: OrderStatus;
  createdAt: string;
  orderWindowEndsAt?: string | null;
  pharmacy: {
    id: string;
    name: string;
    address?: string | null;
    state?: string | null;
    phone?: string | null;
  };
  fulfilment: 'pickup' | 'delivery';
  deliveryArea?: string | null;
  deliveryAddress?: string | null;
  urgent?: boolean;
  paymentReference?: string | null;
  refundStatus?: string | null;
  cancelToWallet?: boolean;
  sentToAll?: { waiting: number } | null;
  items: {
    id: string;
    name: string;
    strength?: string;
    form?: string;
    instructions?: string;
    quantity?: number;
  }[];
  quote?: {
    lines: { itemId: string; unitPriceKobo: number; available: boolean }[];
    deliveryFeeKobo: number;
    serviceFeeKobo?: number;
    totalKobo: number;
    autoPriced?: boolean;
    note?: string;
    validUntil?: string;
  } | null;
  declineReason?: string | null;
  paidAtUtc?: string | null;
  cancellable?: boolean;
  collectionCode?: string | null;
  delivery?: {
    reference?: string;
    status: string;
    waybillUrl?: string | null;
    trackingUrl?: string | null;
    rider?: { name?: string; phone?: string } | null;
    eta?: {
      phase?: string;
      minutesLeft?: number | null;
      at?: string | null;
      rough?: boolean;
    } | null;
  } | null;
  timeline?: { status: OrderStatus; at: string; note?: string }[];
};

export type RawOpenRequest = {
  id: string;
  startedBy?: { name: string } | null;
  reference?: string;
  prescriptionId?: string | null;
  externalRecordId?: string | null;
  createdAt: string;
  orderWindowEndsAt?: string | null;
  status: string;
  expiredAt?: string | null;
  fulfilment?: 'pickup' | 'delivery';
  area?: string | null;
  items: { name: string; status: string; quantity?: number }[];
  replies: number;
  waiting: number;
};

export type RawOffer = {
  id: string;
  pharmacyUserId: string;
  matchType?: 'full' | 'partial' | 'none';
  stockListed?: boolean;
  estimatedSubtotalKobo?: number;
  serviceFeeKobo?: number;
  estimatedTotalKobo?: number;
  deliveryFeeKobo?: number;
  discountKobo?: number;
  discountPercent?: number;
  distanceMeters?: number | null;
  etaMinutes?: number | null;
  branchName?: string | null;
  headOfficeName?: string | null;
  covers?: number;
  replied?: boolean;
  askStatus?: string | null;
  lines: {
    shoppingRequestItemId: string;
    quantityOffered?: number;
    unitPriceKobo?: number | null;
  }[];
  pharmacy?: { facilityProfile?: { legalName?: string; addressJson?: unknown } | null } | null;
};

export type RawShopping = {
  id: string;
  startedBy?: { name: string } | null;
  prescriptionId?: string | null;
  externalRecordId?: string | null;
  status?: string;
  createdAt?: string;
  fulfilment?: 'pickup' | 'delivery';
  deliveryArea?: string | null;
  deliveryAddress?: string | null;
  items: {
    id: string;
    prescribedName: string;
    quantityRequested: number;
    status?: string;
    brand?: string | null;
  }[];
  orders?: {
    id: string;
    reference: string;
    status: OrderStatus;
    pharmacyName: string;
    totalKobo: number | null;
    paid: boolean;
  }[];
  timeline?: { at: string; tone?: 'info' | 'good' | 'warn' | 'bad'; text: string }[];
  engine?: {
    rules?: { maxPharmaciesPerOrder?: number; returnPolicy?: { text?: string } | null };
  } | null;
  offers: RawOffer[];
  search?: {
    scope?: 'near' | 'wide';
    nearRadiusKm?: number;
    wideRadiusKm?: number;
    home?: string | null;
    wider?: string[];
    byArea?: boolean;
    widerSuggested?: boolean;
  };
  // Present on a request the old, one-pharmacy way.
  combination?: {
    totalKobo: number;
    parts: {
      pharmacyUserId: string;
      itemIds: string[];
      subtotalKobo: number;
      deliveryFeeKobo: number;
      serviceFeeKobo: number;
    }[];
  } | null;
};

export type ShoppingQuote = {
  totalKobo: number;
  uncoveredItemIds: string[];
  // one part per pharmacy that supplies something
  parts?: {
    pharmacyUserId: string;
    itemIds: string[];
    subtotalKobo: number;
    deliveryFeeKobo: number;
    serviceFeeKobo: number;
  }[];
};

export type NewShoppingRequest = {
  prescriptionId?: string;
  externalRecordId?: string;
  fulfilment: 'pickup' | 'delivery';
  urgent?: boolean;
  items: { name: string; quantity: number }[];
  deliveryArea?: string;
  state?: string;
  deliveryLocation: DeliveryLocationBody;
};

export type DeliveryLocationBody = {
  address: string;
  placeId?: string;
  state?: string;
  lga?: string;
  city?: string;
  point?: { lat: number; lng: number };
  mapMode: 'map' | '3d';
};

export type PharmacyChoice = { mode: 'selected'; pharmacyIds: string[] } | { mode: 'broadcast' };
