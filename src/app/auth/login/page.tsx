import Link from "next/link";
import { APP_CONFIG } from "@/lib/config";
import { LoginForm } from "@/components/auth/login-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function LoginPage({
  searchParams,
}: {
  searchParams: { next?: string };
}) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-background to-[hsl(var(--brand-muted))]/30 px-4 py-12">
      <Card className="w-full max-w-md border-none shadow-lg">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">{APP_CONFIG.APP_NAME}</CardTitle>
          <CardDescription>Sign in with your school email</CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm nextPath={searchParams.next} />
          <p className="mt-4 text-center text-sm text-muted-foreground">
            No account?{" "}
            <Link href="/auth/signup" className="font-medium text-[hsl(var(--accent))] underline">
              Sign up
            </Link>
          </p>
          <p className="mt-2 text-center text-sm">
            <Link href="/auth/forgot-password" className="text-muted-foreground underline">
              Forgot password?
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
