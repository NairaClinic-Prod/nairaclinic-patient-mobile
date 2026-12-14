export type PlanAudience = 'individual' | 'family' | 'specialist' | 'enterprise';

// A plan on the pricing page, as the server sends it.
export type RawPlan = {
  id: string;
  audience: PlanAudience;
  name: string;
  description: string;
  priceNgn: number | null;
  priceLabel: string;
  billingInterval: 'month' | 'custom';
  purchaseMode: 'self_service' | 'contact' | 'free';
  maxMembers: number;
  benefits: readonly string[];
};

export type MembershipTier = {
  id: string;
  audience: PlanAudience;
  name: string;
  description: string;
  priceNgn: number | null;
  priceLabel: string;
  contact: boolean;
  benefits: string[];
};

export type CurrentPlan = {
  tierId: string;
  includedVisits: number;
  usedVisits: number;
  activeUntil: string;
  renewalCancelled: boolean;
};

// What a switch costs right now.
export type MembershipQuote = {
  kind: 'purchase' | 'upgrade' | 'downgrade_scheduled' | 'renewal';
  amountDueKobo: number;
  serviceFeeKobo: number;
  priceKobo?: number;
  creditKobo?: number;
  walletCreditKobo?: number;
};

export type MembershipCheckoutReply = {
  kind: string;
  quote: MembershipQuote;
  payment: { authorizationUrl: string; reference: string } | null;
  note: string | null;
};

export type RawMembershipMe = {
  subscription: {
    plan: {
      id: string;
      permissions?: { specialistConsultations?: boolean; inPersonVisit?: boolean } | null;
    };
    // a Specialist plan: the specialists the patient paid for and what is left with each this month
    focus?: {
      mode: 'condition' | 'specialist';
      ids: string[];
      specialties: string[];
      seats?: Record<string, { included: number; used: number; remaining: number }>;
    } | null;
    usage: {
      includedGpConsultations: number;
      usedGpConsultations: number;
      remainingGpConsultations?: number;
      includedSpecialistConsultations?: number;
      usedSpecialistConsultations?: number;
      remainingSpecialistConsultations?: number;
      includedInPersonVisits?: number;
      usedInPersonVisits?: number;
      remainingInPersonVisits?: number;
    } | null;
    currentPeriodEndUtc: string;
    cancelAtPeriodEnd: boolean;
    role: string;
  } | null;
  billing: {
    autoRenew: boolean;
    endsAtUtc: string;
    nextChargeKobo: number | null;
    card: { brand: string | null; last4: string; expiry: string | null } | null;
  } | null;
};
