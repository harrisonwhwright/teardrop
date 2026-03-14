/**
 * Simple client-side rate limiter.
 * Prevents spamming of actions like sending friend requests, logging cries, etc.
 */
const limits = {};

/**
 * Check if an action is rate-limited.
 * @param {string} key - Unique key for the action (e.g. 'addCry', 'sendFriendRequest')
 * @param {number} cooldownMs - Minimum time between actions in milliseconds
 * @returns {boolean} true if action is allowed, false if rate-limited
 */
export function checkRateLimit(key, cooldownMs = 2000) {
  const now = Date.now();
  const last = limits[key] || 0;
  if (now - last < cooldownMs) {
    return false; // rate limited
  }
  limits[key] = now;
  return true; // allowed
}

/**
 * Higher-order function that wraps an async function with rate limiting.
 * @param {Function} fn - The async function to wrap
 * @param {string} key - Rate limit key
 * @param {number} cooldownMs - Cooldown in ms
 * @returns {Function} Wrapped function that returns null if rate-limited
 */
export function withRateLimit(fn, key, cooldownMs = 2000) {
  return async (...args) => {
    if (!checkRateLimit(key, cooldownMs)) {
      return null;
    }
    return fn(...args);
  };
}
