export type DoctorRate = {
  type?: 'video' | 'in_person';
  durationMins: number;
  amountNgn: number;
  label?: string | null;
};

export type BusinessInfo = { address: string; city: string; state: string; openingHours: string };

type WithPhoto = { photoUrl?: string | null };
type Shades = { primary: string; onPrimary: string; accent: string; page: string; soft: string; softer: string; onSoft: string; border: string };
export type OrgTheme = { main: string; onMain: string; second: string; onSecond: string; secondEnd: string; light: Shades; dark: Shades };

export type OrgLandingPage = {
  theme: OrgTheme;
  hero: { title?: string; text?: string; bookLabel?: string; moreLabel?: string; background: WithPhoto } & WithPhoto;
  stats: { value: string; label: string }[];
  about: { title?: string; points: string[] } & WithPhoto;
  services: { title?: string; text?: string; items: { name: string; text?: string }[] } & WithPhoto;
  experts: { title?: string; text?: string; items: ({ name: string; role?: string; years?: number | null; about?: string } & WithPhoto)[] };
};

export type DoctorProfile = {
  userId: string;
  slug: string;
  name: string;
  specialty: string;
  isOrganization: boolean;
  bio: string | null;
  workplace: string | null;
  languages: string[];
  photoUrl: string | null;
  rating: number | null;
  ratingCount: number;
  isOnline: boolean;
  videoRates: DoctorRate[];
  inPersonRates: DoctorRate[];
  practiceAddress: string | null;
  business: BusinessInfo | null;
  landing: OrgLandingPage | null;
  serviceFeeNgn: number;
  acceptingBookings: boolean;
};

export type DoctorReply = {
  doctor: {
    userId: string;
    legalName?: string | null;
    organizationName?: string | null;
    business?: BusinessInfo | null;
    landing?: OrgLandingPage | null;
    specialty?: string | null;
    bio?: string | null;
    currentWorkPlace?: string | null;
    languages?: { language: string }[] | null;
    profilePhotoUrl?: string | null;
    bookingSlug?: string | null;
    rates?: DoctorRate[] | null;
    averageRating?: number | null;
    totalRatings?: number | null;
    practiceAddress?: { formattedAddress: string } | null;
  };
  serviceFeeNgn?: number;
  acceptingBookings?: boolean;
};

export type RawSlot = { id: string; startAtUtc: string; endAtUtc: string };

export type DoctorSearchResult = {
  id: string;
  userId: string;
  name: string;
  isOrganization?: boolean;
  specialty: string | null;
  languages: string[];
  photoUrl: string | null;
  bookingSlug: string | null;
  priceKobo: number | null;
  isOnline: boolean;
  coveredByPlan: boolean;
};

export type DoctorSearchReply = {
  doctors: DoctorSearchResult[];
  total: number;
  page: number;
  totalPages: number;
};

export type BookingTiming = {
  minWaitMinutes: number;
  stepMinutes: number;
  nowUtc: string;
  earliestAtUtc: string;
};

export type CreatedConsultation = { consultationId: string };

export type PlanRow = {
  type: 'video' | 'in_person';
  durationMins: number;
  count: number;
  used: number;
  reserved: number;
  remaining: number;
};

export type DoctorPlanSubscription = {
  id: string;
  planId: string;
  doctorUserId: string;
  status: 'active' | 'ending' | 'lapsed';
  lapsed?: boolean;
  terms: { name: string };
  remaining: PlanRow[];
};

export type BookingProfile = {
  firstName: string | null;
  lastName: string | null;
  dateOfBirth: string | null;
  sexAtBirth: string | null;
};

export type BookingPhoto = { uri: string; name: string; type: string };

export type BookingDocument = { uri: string; name: string; type: string };

export type BookingRequest = {
  type: 'video' | 'audio';
  durationMins: number;
  reason: string;
  symptoms: string;
  photos: BookingPhoto[];
  documents?: BookingDocument[];
  identity: { name: string; age: string; sex: string };
  // a doctor's referral this visit is for; the reason and specialist come from it
  referralId?: string;
};

export type DoctorBooking = BookingRequest & {
  doctorId: string;
  slotId: string;
  inPerson: boolean;
};

export type SmartCategory = 'general' | 'specialist';

// what an admin set for each kind of consultation, and the service fee on top
export type SmartQuote = { generalNgn: number; specialistNgn: number; serviceFeeNgn: number };

export type SpecialtyOption = { slug: string; name: string };

export type SmartBooking = BookingRequest & {
  scheduledAtUtc: string;
  category: SmartCategory;
  specialty: string | null;
  // a home visit: NairaClinic finds the doctor and sends them to this address
  visit?: 'in_person';
  visitAddress?: import('../orders/type').DeliveryLocationBody;
};
