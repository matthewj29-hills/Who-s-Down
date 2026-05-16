"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ChevronDown, GraduationCap } from "lucide-react";
import { INSTITUTIONS, type Institution } from "@/lib/institutions";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { AvatarColorPicker } from "@/components/avatar-color-picker";

function makeSchema(domain: string) {
  return z
    .object({
      fullName: z.string().min(2, "Name is required"),
      email: z.string().email(),
      password: z.string().min(8, "At least 8 characters"),
    })
    .refine((d) => d.email.toLowerCase().endsWith(`@${domain}`), {
      message: `Use your @${domain} email`,
      path: ["email"],
    });
}

type Form = z.infer<ReturnType<typeof makeSchema>>;

export function SignupForm() {
  const router = useRouter();
  const [institution, setInstitution] = useState<Institution | null>(null);
  const [avatarColor, setAvatarColor] = useState("#3b82f6");
  const [loading, setLoading] = useState(false);

  const schema = institution ? makeSchema(institution.domain) : z.object({});
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Form>({
    resolver: institution ? zodResolver(schema) : undefined,
    mode: "onChange",
  });

  async function onSubmit(values: Form) {
    if (!institution) return;
    setLoading(true);
    const supabase = createClient();
    const email = values.email.trim().toLowerCase();
    const { error } = await supabase.auth.signUp({
      email,
      password: values.password,
      options: {
        data: { full_name: values.fullName.trim(), avatar_color: avatarColor },
        emailRedirectTo: typeof window !== "undefined" ? `${window.location.origin}/home` : undefined,
      },
    });
    setLoading(false);
    if (error) {
      toast({ title: "Sign up failed", description: error.message, variant: "destructive" });
      return;
    }
    toast({
      title: "Check your inbox",
      description: "Confirm your email if your project requires verification, then sign in.",
    });
    router.push("/auth/login");
  }

  if (!institution) {
    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <Label>What institution?</Label>
          <p className="text-xs text-muted-foreground">Select your school to sign up with your school email.</p>
          <Select
            onValueChange={(id) => {
              const inst = INSTITUTIONS.find((i) => i.id === id);
              if (inst) setInstitution(inst);
            }}
          >
            <SelectTrigger className="h-11 w-full border-2">
              <SelectValue placeholder="Scroll to select your school…" />
              <ChevronDown className="ml-auto h-4 w-4 opacity-50" />
            </SelectTrigger>
            <SelectContent>
              {INSTITUTIONS.map((inst) => (
                <SelectItem key={inst.id} value={inst.id}>
                  <span className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-[hsl(var(--accent))]" />
                    {inst.name}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="flex items-center gap-2 rounded-lg border border-[hsl(var(--accent))]/25 bg-[hsl(var(--accent))]/5 px-3 py-2 text-sm">
        <GraduationCap className="h-4 w-4 shrink-0 text-[hsl(var(--accent))]" />
        <span className="font-medium">{institution.name}</span>
        <button
          type="button"
          onClick={() => setInstitution(null)}
          className="ml-auto text-xs text-muted-foreground underline hover:text-foreground"
        >
          Change
        </button>
      </div>
      <p className="text-xs text-muted-foreground">Use your @{institution.domain} email</p>
      <div className="space-y-2">
        <Label>Avatar color</Label>
        <AvatarColorPicker value={avatarColor} onChange={setAvatarColor} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="fullName">Full name</Label>
        <Input id="fullName" autoComplete="name" {...register("fullName")} />
        {errors.fullName ? (
          <p className="text-xs text-destructive">{errors.fullName.message}</p>
        ) : null}
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">School email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder={`you@${institution.domain}`}
          {...register("email")}
        />
        {errors.email ? <p className="text-xs text-destructive">{errors.email.message}</p> : null}
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input id="password" type="password" autoComplete="new-password" {...register("password")} />
        {errors.password ? (
          <p className="text-xs text-destructive">{errors.password.message}</p>
        ) : null}
      </div>
      <Button type="submit" className="w-full brand" disabled={loading}>
        {loading ? "Creating account…" : "Create account"}
      </Button>
    </form>
  );
}
