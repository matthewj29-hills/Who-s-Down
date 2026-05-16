import Link from "next/link";
import { CalendarDays, MessageSquare, Zap } from "lucide-react";
import { APP_CONFIG } from "@/lib/config";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const items = [
  {
    href: "/events/new",
    title: APP_CONFIG.EVENTS_LABEL,
    description: "Planned hangouts with date, time, capacity, and RSVPs.",
    icon: CalendarDays,
  },
  {
    href: "/live/new",
    title: APP_CONFIG.LIVE_LABEL,
    description: "Fast lobbies for right now or later today.",
    icon: Zap,
  },
  {
    href: "/feed/new",
    title: APP_CONFIG.FEED_LABEL,
    description: "Text or image posts for the whole campus.",
    icon: MessageSquare,
  },
];

export default function CreateHubPage() {
  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Create</h1>
        <p className="text-muted-foreground">What are you posting today?</p>
      </div>
      <div className="grid gap-3">
        {items.map(({ href, title, description, icon: Icon }) => (
          <Link key={href} href={href}>
            <Card className="transition-shadow hover:shadow-md">
              <CardHeader className="flex flex-row items-start gap-4 space-y-0">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[hsl(var(--accent))]/15 text-[hsl(var(--accent))]">
                  <Icon className="h-6 w-6" />
                </div>
                <div>
                  <CardTitle className="text-lg">{title}</CardTitle>
                  <CardDescription>{description}</CardDescription>
                </div>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
