import Link from "next/link";
import { APP_CONFIG } from "@/lib/config";
import { SignupForm } from "@/components/auth/signup-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function SignupPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-background to-[hsl(var(--brand-muted))]/30 px-4 py-12">
      <Card className="w-full max-w-md border-none shadow-lg">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Join {APP_CONFIG.APP_NAME}</CardTitle>
          <CardDescription>
            Choose your institution, then sign up with your school email.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SignupForm />
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Already in?{" "}
            <Link href="/auth/login" className="font-medium text-[hsl(var(--accent))] underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
