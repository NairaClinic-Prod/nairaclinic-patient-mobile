export const PLAN_AUDIENCES = [
  { value: 'individual', label: 'Individual' },
  { value: 'specialist', label: 'Specialist' },
  { value: 'family', label: 'Family' },
  { value: 'enterprise', label: 'Business' },
] as const;

export const RECOMMENDED_PLAN_BY_AUDIENCE: Record<string, string> = {
  individual: 'plus',
  specialist: 'specialist_plus',
  family: 'family_complete',
  enterprise: 'enterprise',
};
