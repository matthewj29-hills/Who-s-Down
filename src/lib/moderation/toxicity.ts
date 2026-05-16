/**
 * Toxicity Scorer — Google Perspective API (Free Tier)
 *
 * Design:
 * - Uses free Google Perspective API for toxicity detection
 * - Gracefully degrades if key not set or API fails
 * - Threshold: >= 0.85 = flagged, otherwise clean
 * - No dependencies, native fetch
 *
 * Setup:
 * 1. Go to: https://perspectiveapi.com/
 * 2. Enable "Comment Analyzer API"
 * 3. Get free API key from Google Cloud Console
 * 4. Add PERSPECTIVE_API_KEY to .env
 */

interface ToxicityResult {
  score: number;
  flagged: boolean;
}

const THRESHOLD_BLOCK = 0.85;
const API_KEY = process.env.PERSPECTIVE_API_KEY;
const API_URL = "https://commentanalyzer.googleapis.com/v1alpha1/comments:analyze";

/**
 * Score text toxicity using Google Perspective API
 *
 * @param text - Content to analyze
 * @returns {score: 0-1, flagged: boolean}
 *
 * Graceful degradation:
 * - No API key → {score: 0, flagged: false}
 * - Network error → {score: 0, flagged: false}
 * - Invalid response → {score: 0, flagged: false}
 */
export async function scoreToxicity(text: string): Promise<ToxicityResult> {
  // Graceful degradation: no API key
  if (!API_KEY) {
    return { score: 0, flagged: false };
  }

  // Skip very short text (unlikely to be toxic, save API quota)
  if (text.trim().length < 10) {
    return { score: 0, flagged: false };
  }

  try {
    const requestBody = {
      comment: {
        text: text.substring(0, 20480), // API limit: 20KB
      },
      requestedAttributes: {
        TOXICITY: {},
      },
      languages: ["en"],
    };

    const response = await fetch(`${API_URL}?key=${API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(5000), // 5s timeout
    });

    if (!response.ok) {
      console.warn(`[toxicity] API error: ${response.status}`);
      return { score: 0, flagged: false };
    }

    interface PerspectiveResponse {
      attributeScores?: {
        TOXICITY?: {
          summaryScore?: {
            value?: number;
          };
        };
      };
    }

    const data: PerspectiveResponse = await response.json();

    const score = data?.attributeScores?.TOXICITY?.summaryScore?.value ?? 0;
    const flagged = score >= THRESHOLD_BLOCK;

    return { score, flagged };
  } catch (err) {
    console.warn("[toxicity] Error:", err instanceof Error ? err.message : String(err));
    // Graceful degradation: allow content on error
    return { score: 0, flagged: false };
  }
}
