// public/modules/utils.js
// Shared frontend utilities

// Normalize Vietnamese phone numbers for client-side validation
export function normalizeVnPhone(phoneRaw) {
  if (!phoneRaw) return '';
  let p = String(phoneRaw).trim().replace(/\s+/g, '').replace(/[^+\d]/g, '');
  if (!p) return '';
  if (p.startsWith('+')) return p;
  if (p.startsWith('0')) return '+84' + p.slice(1);
  if (p.startsWith('84')) return '+' + p;
  return '+84' + p;
}

// Format phone number for display
export function formatPhoneForDisplay(phone) {
  if (!phone) return '';
  const s = String(phone).trim();
  // E.164 format -> readable format
  if (s.startsWith('+84')) {
    return '0' + s.slice(3);
  }
  return s;
}
