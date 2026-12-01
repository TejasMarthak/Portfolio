function normalizeHttpOrigin(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return '';
    return url.origin;
  } catch {
    return '';
  }
}

function normalizedOrigins(values) {
  return [...new Set(values.map(normalizeHttpOrigin).filter(Boolean))];
}

module.exports = { normalizeHttpOrigin, normalizedOrigins };
