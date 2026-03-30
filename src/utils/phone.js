// Normalize Vietnamese phone numbers for storage
export function normalizeVnPhone(p) {
  const s = String(p || '').trim();
  if (!s) return s;
  // if starts with 0, convert to +84...
  if (s.startsWith('0')) return '+84' + s.slice(1);
  // if already E.164, keep as-is
  if (s.startsWith('+')) return s;
  // if starts with 84 (no +), add +
  if (s.startsWith('84')) return '+' + s;
  return s;
}