/**
 * Content Moderation Orchestrator
 *
 * Layered moderation pipeline:
 * 1. Phrase filter (instant, cached)
 * 2. Toxicity scoring (if not blocked)
 * 3. Determination: allow | flag | block
 *
 * Design:
 * - Fail-open (errors don't block posts)
 * - Fast (phrase check is instant)
 * - Extensible (add layers easily)
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { filterText } from "./phrase-filter";
import { scoreToxicity } from "./toxicity";

export type ModerationAction = "allow" | "flag" | "block";

interface ModerationResult {
  action: ModerationAction;
  reason?: string;
}

/**
 * Moderate content using all available checks
 *
 * @param supabase - Supabase client
 * @param text - Content to moderate
 * @returns {action, reason?}
 *
 * Logic:
 * - HIGH severity phrase → BLOCK
 * - LOW/MEDIUM severity phrase → FLAG
 * - Toxicity >= 0.85 → BLOCK
 * - Toxicity 0.65-0.84 → FLAG
 * - Otherwise → ALLOW
 */
export async function moderateContent(
  supabase: SupabaseClient,
  text: string
): Promise<ModerationResult> {
  try {
    // Layer 1: Phrase filter (fast, cached)
    const phraseResult = await filterText(supabase, text);

    if (phraseResult.blocked) {
      return {
        action: "block",
        reason: `Banned phrase: "${phraseResult.matchedPhrase}" (${phraseResult.severity} severity)`,
      };
    }

    // If medium/low severity phrase matched, flag for review
    if (phraseResult.severity && phraseResult.severity !== "high") {
      return {
        action: "flag",
        reason: `Potential banned phrase: "${phraseResult.matchedPhrase}" (${phraseResult.severity} severity)`,
      };
    }

    // Layer 2: Toxicity scoring (if not already blocked)
    const toxicityResult = await scoreToxicity(text);

    if (toxicityResult.flagged && toxicityResult.score >= 0.85) {
      return {
        action: "block",
        reason: `High toxicity (${(toxicityResult.score * 100).toFixed(1)}%)`,
      };
    }

    if (toxicityResult.score >= 0.65) {
      return {
        action: "flag",
        reason: `Elevated toxicity (${(toxicityResult.score * 100).toFixed(1)}%)`,
      };
    }

    return { action: "allow" };
  } catch (err) {
    console.error("[moderation] Error in moderateContent:", err);
    // Fail-open: errors don't block posts
    return { action: "allow" };
  }
}
