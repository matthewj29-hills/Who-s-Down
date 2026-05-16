"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  Home,
  MessageSquare,
  PlusCircle,
  Shield,
  User,
  Users,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { APP_CONFIG } from "@/lib/config";
import { ThemeToggle } from "@/components/theme-toggle";
import { PushSetup } from "@/components/notifications/push-setup";

const nav = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/events", label: APP_CONFIG.EVENTS_LABEL, icon: CalendarDays },
  { href: "/live", label: "Live", icon: Zap },
  { href: "/feed", label: "Feed", icon: MessageSquare },
  { href: "/friends", label: "Friends", icon: Users },
  { href: "/create", label: "Create", icon: PlusCircle },
  { href: "/profile", label: "Profile", icon: User },
];

export function AppShell({
  children,
  isAdmin,
}: {
  children: React.ReactNode;
  isAdmin: boolean;
}) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-dvh flex-col pb-20 md:pb-0">
      <PushSetup />
      <header className="sticky top-0 z-40 border-b border-[hsl(var(--accent))]/10 bg-background/90 shadow-[0_1px_0_hsl(var(--accent)/0.06)] backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <Link href="/home" className="flex items-center gap-2 font-semibold">
            <span className="rounded-md bg-[hsl(var(--accent))] px-2 py-0.5 text-sm text-[hsl(var(--accent-foreground))]">
              {APP_CONFIG.APP_NAME}
            </span>
            <span className="hidden text-muted-foreground sm:inline text-xs font-normal">
              {APP_CONFIG.PRODUCT_SUBTITLE}
            </span>
          </Link>
          <div className="flex items-center gap-2">
          <ThemeToggle />
          <nav className="hidden items-center gap-1 md:flex">
            {nav.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  pathname === href || pathname.startsWith(href + "/")
                    ? "bg-[hsl(var(--accent))]/12 text-foreground ring-1 ring-[hsl(var(--accent))]/20"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            ))}
            {isAdmin ? (
              <Link
                href="/admin"
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium",
                  pathname.startsWith("/admin")
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/60"
                )}
              >
                <Shield className="h-4 w-4" />
                Admin
              </Link>
            ) : null}
          </nav>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-lg justify-around">
          {nav
            .filter((item) => item.href !== "/create" && item.href !== "/profile")
            .map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium",
                  active ? "text-[hsl(var(--accent))]" : "text-muted-foreground"
                )}
              >
                <Icon className="h-5 w-5" />
                {label}
              </Link>
            );
          })}
          {isAdmin ? (
            <Link
              href="/admin"
              className={cn(
                "flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium",
                pathname.startsWith("/admin") ? "text-[hsl(var(--accent))]" : "text-muted-foreground"
              )}
            >
              <Shield className="h-5 w-5" />
              Admin
            </Link>
          ) : (
            <Link
              href="/profile"
              className={cn(
                "flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium",
                pathname.startsWith("/profile") ? "text-[hsl(var(--accent))]" : "text-muted-foreground"
              )}
            >
              <User className="h-5 w-5" />
              Profile
            </Link>
          )}
        </div>
      </nav>
    </div>
  );
}
