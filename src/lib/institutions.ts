/** Available institutions — add more as product expands. */
export type Institution = {
  id: string;
  name: string;
  /** Email domain for signup validation (e.g. "wfu.edu"). */
  domain: string;
};

export const INSTITUTIONS: Institution[] = [
  { id: "wfu", name: "Wake Forest University", domain: "wfu.edu" },
];

export function institutionByDomain(domain: string): Institution | undefined {
  return INSTITUTIONS.find((i) => i.domain === domain.toLowerCase());
}

export function institutionById(id: string): Institution | undefined {
  return INSTITUTIONS.find((i) => i.id === id);
}
