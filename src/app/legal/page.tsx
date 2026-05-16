import Link from "next/link";

export const metadata = {
  title: "Legal | Who's Down",
  description: "Terms of Service and Privacy Policy for Who's Down",
};

export default function LegalPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl font-bold mb-2">Legal</h1>
      <p className="text-muted-foreground mb-8">
        Who's Down is a student-built campus social app. These documents explain how we operate and how your data is handled.
      </p>

      <div className="space-y-4">
        <Link href="/legal/terms">
          <div className="p-6 rounded-lg border border-border hover:border-accent hover:bg-accent/5 transition-all cursor-pointer">
            <h2 className="text-xl font-semibold mb-2">Terms of Service</h2>
            <p className="text-sm text-muted-foreground">
              Rules for using Who's Down, what you can and can't do, and how we handle account termination and disputes.
            </p>
            <div className="mt-4 text-sm text-accent font-medium">Read Terms →</div>
          </div>
        </Link>

        <Link href="/legal/privacy">
          <div className="p-6 rounded-lg border border-border hover:border-accent hover:bg-accent/5 transition-all cursor-pointer">
            <h2 className="text-xl font-semibold mb-2">Privacy Policy</h2>
            <p className="text-sm text-muted-foreground">
              What information we collect, how we use it, who we share it with, and your rights regarding your data.
            </p>
            <div className="mt-4 text-sm text-accent font-medium">Read Privacy Policy →</div>
          </div>
        </Link>
      </div>

      <div className="mt-12 p-6 rounded-lg bg-muted/50 border border-border">
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold">Questions?</span> Contact us at{" "}
          <a href="mailto:legal@whosdown.app" className="text-accent hover:underline">
            legal@whosdown.app
          </a>
        </p>
      </div>
    </div>
  );
}
