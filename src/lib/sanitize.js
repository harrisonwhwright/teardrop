/**
 * Input sanitization utilities.
 * Strips dangerous content and enforces length limits.
 */

/**
 * Sanitize a text string: trim, strip HTML tags, enforce max length.
 */
export function sanitizeText(text, maxLength = 1000) {
  if (!text || typeof text !== 'string') return '';
  return text
    .trim()
    .replace(/<[^>]*>/g, '') // strip HTML tags
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '') // strip control chars (keep \n, \r, \t)
    .slice(0, maxLength);
}

/**
 * Sanitize a username: trim, strip HTML, enforce length, no newlines.
 */
export function sanitizeName(name) {
  if (!name || typeof name !== 'string') return '';
  return name
    .trim()
    .replace(/<[^>]*>/g, '')
    .replace(/[\n\r]/g, ' ')
    .replace(/\s+/g, ' ')
    .slice(0, 50);
}

/**
 * Sanitize a comment: trim, strip HTML, enforce length.
 */
export function sanitizeComment(text) {
  return sanitizeText(text, 500);
}

/**
 * Sanitize a location string.
 */
export function sanitizeLocation(location) {
  return sanitizeText(location, 200);
}

/**
 * Validate intensity is within range.
 */
export function validateIntensity(intensity) {
  const n = parseInt(intensity, 10);
  if (isNaN(n) || n < 1 || n > 5) return 3;
  return n;
}
