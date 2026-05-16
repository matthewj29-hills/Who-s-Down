/**
 * Rate Limiter — In-Memory Implementation
 *
 * Design:
 * - Simple token-bucket style rate limiting
 * - In-memory Map (works for single-process deployments)
 * - No external dependencies (no Redis needed)
 * - Auto-cleanup of expired entries (garbage collection)
 *
 * Usage:
 * ```
 * const { allowed, retryAfter } = checkRateLimit(userId, "post", 10, 3600);
 * if (!allowed) return { error: `Slow down. Try again in ${retryAfter}s` };
 * ```
 *
 * For production scaling to multi-process: implement Redis backend
 */

interface RateLimitEntry {
  count: number;
  resetAt: number; // unix ms timestamp
}

interface RateLimitResult {
  allowed: boolean;
  retryAfter?: number; // seconds until next attempt
}

// Module-level storage: "userId:action" → {count, resetAt}
const limitStore = new Map<string, RateLimitEntry>();

/**
 * Check rate limit for an action
 *
 * @param userId - User ID
 * @param action - Action type (e.g., "post", "comment", "report")
 * @param maxCount - Max requests allowed in window
 * @param windowSeconds - Time window in seconds
 * @returns {allowed, retryAfter?}
 */
export function checkRateLimit(
  userId: string,
  action: string,
  maxCount: number,
  windowSeconds: number
): RateLimitResult {
  const key = `${userId}:${action}`;
  const now = Date.now();

  let entry = limitStore.get(key);

  // Create or reset expired entry
  if (!entry || now >= entry.resetAt) {
    entry = {
      count: 1,
      resetAt: now + windowSeconds * 1000,
    };
    limitStore.set(key, entry);
    return { allowed: true };
  }

  // Increment and check
  entry.count++;

  if (entry.count > maxCount) {
    const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
    return {
      allowed: false,
      retryAfter,
    };
  }

  return { allowed: true };
}

/**
 * Reset rate limit for a user (admin only, e.g., after appeal approval)
 */
export function resetRateLimit(userId: string, action: string): void {
  const key = `${userId}:${action}`;
  limitStore.delete(key);
}

/**
 * Cleanup expired entries (call periodically to prevent memory leak)
 * Suggested: call every 5 minutes from a cron job
 */
export function cleanupExpiredLimits(): number {
  const now = Date.now();
  let removed = 0;

  for (const [key, entry] of limitStore.entries()) {
    if (now >= entry.resetAt) {
      limitStore.delete(key);
      removed++;
    }
  }

  return removed;
}

// Optional: cleanup every 5 minutes (works in Node.js, not browser)
if (typeof setInterval === "function") {
  setInterval(() => {
    const removed = cleanupExpiredLimits();
    if (removed > 0) {
      console.debug(`[rate-limit] Cleaned up ${removed} expired entries`);
    }
  }, 5 * 60 * 1000);
}
