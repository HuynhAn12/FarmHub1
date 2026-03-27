// controllers/utils/phoneUtils.js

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

// Helper: generate likely variants for lookup so we don't create duplicate accounts
export function phoneVariants(p) {
  const s = String(p || '').trim();
  const v = new Set();
  if (!s) return [];
  // canonical E.164
  v.add(s);
  // digits only
  const digits = s.replace(/\D/g, '');
  if (digits) v.add(digits);
  // if starts with +84 -> add 0-prefix
  if (s.startsWith('+84')) {
    v.add('0' + s.slice(3));
    v.add(s.slice(1)); // 84...
  }
  // if starts with 0 -> add +84
  if (s.startsWith('0')) {
    v.add('+84' + s.slice(1));
    v.add(s.slice(1)); // without leading 0
  }
  // if starts with 84 -> add +84 and 0
  if (s.startsWith('84')) {
    v.add('+' + s);
    v.add('0' + s.slice(2));
  }
  return Array.from(v);
}
