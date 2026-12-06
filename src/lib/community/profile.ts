export function validBirthDate(value: string, now: Date, maximumAge?: number) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== value) return false;
  const today = now.toISOString().slice(0, 10);
  if (value > today) return false;
  if (maximumAge === undefined) return true;
  const age = now.getUTCFullYear() - date.getUTCFullYear() - Number(today.slice(5) < value.slice(5));
  return age <= maximumAge;
}
