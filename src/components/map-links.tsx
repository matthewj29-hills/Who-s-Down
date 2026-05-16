import { MapPin, Navigation } from "lucide-react";
import { googleMapsDirectionsUrl, appleMapsDirectionsUrl } from "@/lib/maps";
import { Button } from "@/components/ui/button";

export function MapLinks({ address, className }: { address: string; className?: string }) {
  const trimmed = address?.trim();
  if (!trimmed) return null;

  return (
    <div className={className}>
      <p className="mb-2 flex items-start gap-2 text-sm text-muted-foreground">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--accent))]" />
        <span>
          <span className="font-medium text-foreground">Directions: </span>
          {trimmed}
        </span>
      </p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" asChild>
          <a href={googleMapsDirectionsUrl(trimmed)} target="_blank" rel="noopener noreferrer">
            <Navigation className="h-3.5 w-3.5" />
            Google Maps
          </a>
        </Button>
        <Button size="sm" variant="outline" asChild>
          <a href={appleMapsDirectionsUrl(trimmed)} target="_blank" rel="noopener noreferrer">
            Apple Maps
          </a>
        </Button>
      </div>
    </div>
  );
}
