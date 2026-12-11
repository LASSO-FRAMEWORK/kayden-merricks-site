export function has(value) {
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.some(has);
  if (value && typeof value === 'object') return Object.values(value).some(has);
  return value !== null && value !== undefined && value !== false;
}
