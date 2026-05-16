import Link from "next/link";
import { ForgotForm } from "@/components/auth/forgot-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-background to-[hsl(var(--brand-muted))]/30 px-4 py-12">
      <Card className="w-full max-w-md border-none shadow-lg">
        <CardHeader>
          <CardTitle>Reset password</CardTitle>
          <CardDescription>
            We&apos;ll email a reset link if the account exists. Configure SMTP / redirect URLs in
            Supabase Auth settings for production.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ForgotForm />
          <p className="text-center text-sm">
            <Link href="/auth/login" className="text-muted-foreground underline">
              Back to sign in
            </Link>
          </p>
          <p className="text-xs text-muted-foreground">
            Placeholder flow: set Site URL and redirect allow list in Supabase Dashboard → Authentication
            → URL Configuration, then use <code className="rounded bg-muted px-1">resetPasswordForEmail</code>{" "}
            (already wired in the form).
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
