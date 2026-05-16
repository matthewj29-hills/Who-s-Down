/** Build external map URLs for optional full street addresses. */
export function googleMapsDirectionsUrl(destination: string) {
  const q = encodeURIComponent(destination.trim());
  return `https://www.google.com/maps/dir/?api=1&destination=${q}`;
}

export function appleMapsDirectionsUrl(destination: string) {
  const q = encodeURIComponent(destination.trim());
  return `https://maps.apple.com/?daddr=${q}`;
}
