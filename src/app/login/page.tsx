import type { Metadata } from "next";

import { AuthFrame } from "@/components/AuthFrame";
import { LoginForm } from "@/components/LoginForm";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function LoginPage() {
  return (
    <AuthFrame footer="Staff accounts are stored in Supabase.">
      <LoginForm />
    </AuthFrame>
  );
}
