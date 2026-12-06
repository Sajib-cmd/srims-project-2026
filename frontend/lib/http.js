export function jsonError(message, status = 400) {
  return Response.json({ error: message }, { status });
}

export function readString(value, maxLength = 500) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

export function readNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function isDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}
