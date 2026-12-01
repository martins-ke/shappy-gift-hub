export function normalizeKenyanPhone(input) {
  const digits = String(input || '').replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 10) return `254${digits.slice(1)}`;
  if (digits.startsWith('7') && digits.length === 9) return `254${digits}`;
  if (digits.startsWith('1') && digits.length === 9) return `254${digits}`;
  return digits;
}

export function isValidKenyanPhone(input) {
  const normalized = normalizeKenyanPhone(input);
  return /^254(7|1)\d{8}$/.test(normalized);
}