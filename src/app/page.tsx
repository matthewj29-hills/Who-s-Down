import Link from "next/link";
import { CalendarDays, MessageCircle, Sparkles, Users } from "lucide-react";
import { APP_CONFIG } from "@/lib/config";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function LandingPage() {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-gradient-to-b from-background via-[hsl(var(--brand-muted))]/30 to-[hsl(var(--accent))]/10">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,_hsl(var(--accent)/0.18),_transparent_55%)]" />
      <div className="pointer-events-none absolute bottom-0 left-1/2 h-64 w-[min(100%,48rem)] -translate-x-1/2 bg-[radial-gradient(ellipse_at_center,_hsl(var(--accent)/0.12),_transparent_70%)]" />
      <header className="relative z-10 mx-auto flex max-w-5xl items-center justify-between px-4 py-6">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold">{APP_CONFIG.APP_NAME}</p>
            <p className="text-xs text-muted-foreground">{APP_CONFIG.PRODUCT_SUBTITLE}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" asChild>
            <Link href="/auth/login">Sign in</Link>
          </Button>
          <Button className="brand" asChild>
            <Link href="/auth/signup">Join with school email</Link>
          </Button>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-5xl px-4 pb-24 pt-8 md:pt-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="mb-3 inline-flex items-center rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            School email · campus-only · more schools soon
          </p>
          <h1 className="text-balance bg-gradient-to-r from-foreground via-[hsl(var(--accent))] to-foreground bg-clip-text text-4xl font-bold tracking-tight text-transparent md:text-5xl">
            What&apos;s happening on campus — right now?
          </h1>
          <p className="mt-4 text-pretty text-lg text-muted-foreground">{APP_CONFIG.TAGLINE}</p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button size="lg" className="brand w-full sm:w-auto" asChild>
              <Link href="/auth/signup">Create your account</Link>
            </Button>
            <Button size="lg" variant="outline" className="w-full sm:w-auto" asChild>
              <Link href="/auth/login">I already have an account</Link>
            </Button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Pick your school on the next screen — one campus is live now; we&apos;re adding more.
          </p>
        </div>

        <div className="mx-auto mt-16 grid max-w-4xl gap-4 md:grid-cols-3">
          <Card className="border border-[hsl(var(--accent))]/15 bg-card/90 shadow-lg shadow-[hsl(var(--accent))]/5 backdrop-blur transition-transform hover:-translate-y-0.5">
            <CardHeader>
              <CalendarDays className="mb-2 h-8 w-8 text-[hsl(var(--accent))]" />
              <CardTitle>{APP_CONFIG.EVENTS_LABEL}</CardTitle>
              <CardDescription>
                Planned meetups, club meetings, parties, and campus happenings with RSVPs.
              </CardDescription>
            </CardHeader>
          </Card>
          <Card className="border border-[hsl(var(--accent))]/15 bg-card/90 shadow-lg shadow-[hsl(var(--accent))]/5 backdrop-blur transition-transform hover:-translate-y-0.5">
            <CardHeader>
              <Users className="mb-2 h-8 w-8 text-[hsl(var(--accent))]" />
              <CardTitle>{APP_CONFIG.LIVE_LABEL}</CardTitle>
              <CardDescription>
                Pickup games, study sessions, and &ldquo;who&apos;s around?&rdquo; lobbies that feel
                fast and live.
              </CardDescription>
            </CardHeader>
          </Card>
          <Card className="border border-[hsl(var(--accent))]/15 bg-card/90 shadow-lg shadow-[hsl(var(--accent))]/5 backdrop-blur transition-transform hover:-translate-y-0.5 md:col-span-1">
            <CardHeader>
              <MessageCircle className="mb-2 h-8 w-8 text-[hsl(var(--accent))]" />
              <CardTitle>{APP_CONFIG.FEED_LABEL}</CardTitle>
              <CardDescription>
                Memes, lost &amp; found, announcements, and campus chatter with votes and comments.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        <Card className="mx-auto mt-12 max-w-2xl border-dashed bg-muted/30">
          <CardContent className="flex flex-col items-center gap-2 p-6 text-center">
            <p className="text-sm font-medium">Demo-ready MVP</p>
            <p className="text-sm text-muted-foreground">
              Hook up Supabase (see README), run migrations, seed data, and you&apos;re live in
              minutes.
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
