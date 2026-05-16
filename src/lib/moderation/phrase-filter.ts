/**
 * Phrase Filter — In-memory, auto-refreshing banned phrase checker
 *
 * Design:
 * - Loads banned phrases once per 60s into module-level Map
 * - Supports exact match (case-insensitive) and regex patterns
 * - Returns gracefully on DB errors (never blocks a post)
 * - Thread-safe via async/await (single JS thread)
 */

import type { SupabaseClient } from "@supabase/supabase-js";

interface BannedPhrase {
  id: string;
  phrase: string;
  is_regex: boolean;
  severity: "low" | "medium" | "high";
}

interface FilterResult {
  blocked: boolean;
  matchedPhrase?: string;
  severity?: "low" | "medium" | "high";
}

// Module-level cache with automatic refresh
let phraseCache: Map<string, BannedPhrase> = new Map();
let cacheTimestamp = 0;
const CACHE_TTL_MS = 60000; // 60 seconds

/**
 * Refresh phrase cache from database
 * Gracefully degrades: returns existing cache on error
 */
async function refreshPhraseCache(supabase: SupabaseClient): Promise<void> {
  try {
    const { data, error } = await supabase.from("banned_phrases").select("id,phrase,is_regex,severity");

    if (error) {
      console.warn("[moderation] Phrase cache refresh failed:", error.message);
      return; // Keep existing cache
    }

    const newCache = new Map<string, BannedPhrase>();
    (data || []).forEach((phrase) => {
      newCache.set(phrase.id, phrase);
    });

    phraseCache = newCache;
    cacheTimestamp = Date.now();
  } catch (err) {
    console.error("[moderation] Phrase cache error:", err);
    // Graceful degradation: keep existing cache
  }
}

/**
 * Test if text matches a single banned phrase
 * Handles both exact match and regex patterns safely
 */
function testPhrase(phrase: BannedPhrase, text: string): boolean {
  const normalizedText = text.toLowerCase();

  if (phrase.is_regex) {
    try {
      const regex = new RegExp(phrase.phrase, "i");
      return regex.test(normalizedText);
    } catch {
      // Invalid regex: skip
      return false;
    }
  }

  // Exact match (case-insensitive, whole words)
  const normalized = phrase.phrase.toLowerCase();
  return normalizedText.includes(normalized);
}

/**
 * Filter text for banned content
 *
 * @param supabase - Supabase client
 * @param text - Content to check
 * @returns {blocked, matchedPhrase?, severity?}
 *
 * Design principle: Never throw, always return a result
 */
export async function filterText(supabase: SupabaseClient, text: string): Promise<FilterResult> {
  try {
    // Check if cache needs refresh
    if (Date.now() - cacheTimestamp > CACHE_TTL_MS) {
      await refreshPhraseCache(supabase);
    }

    // Ensure cache is populated on first call
    if (phraseCache.size === 0) {
      await refreshPhraseCache(supabase);
    }

    // Search through phrases in severity order (high first)
    const severities = ["high", "medium", "low"] as const;

    for (const severity of severities) {
      for (const [, phrase] of phraseCache) {
        if (phrase.severity === severity && testPhrase(phrase, text)) {
          return {
            blocked: severity === "high",
            matchedPhrase: phrase.phrase,
            severity,
          };
        }
      }
    }

    return { blocked: false };
  } catch (err) {
    console.error("[moderation] Filter error:", err);
    // Graceful degradation: allow the content (error in moderation is better than DoS)
    return { blocked: false };
  }
}
