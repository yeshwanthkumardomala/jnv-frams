// Who handles each kind of parent message, and after how many hours it goes up to the principal.
export const DEFAULT_ROUTES: Record<string, { to: string; hours: number }> = {
  Food: { to: 'warden', hours: 24 },
  Facilities: { to: 'office', hours: 48 },
  Health: { to: 'nurse', hours: 4 },
  Studies: { to: 'teacher', hours: 48 },
  'Safety or bullying': { to: 'principal', hours: 2 },
  Other: { to: 'office', hours: 48 },
};
