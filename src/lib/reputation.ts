/** Labels for profile / feed — scoring is computed in DB (see migrations). */
export function reputationLabel(score: number): { label: string; tier: "new" | "regular" | "active" | "core" } {
  if (score >= 120) return { label: "Core campus", tier: "core" };
  if (score >= 60) return { label: "Very active", tier: "active" };
  if (score >= 25) return { label: "Regular", tier: "regular" };
  return { label: "New here", tier: "new" };
}
