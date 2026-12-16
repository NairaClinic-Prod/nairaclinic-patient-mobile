// where booking a referral leads: the named doctor's page, or the smart request with the specialist fixed
export function referralPath(referral: {
  id: string;
  specialty: string;
  doctorSlug?: string | null;
}): string {
  const id = encodeURIComponent(referral.id);
  if (referral.doctorSlug) return `/book/doctor/${encodeURIComponent(referral.doctorSlug)}?referral=${id}`;
  return `/book/smart?referral=${id}&specialty=${encodeURIComponent(referral.specialty)}`;
}
