import type { Metadata } from "next";

import { AuthFrame } from "@/components/AuthFrame";
import { SignupForm } from "@/components/SignupForm";

export const metadata: Metadata = {
  title: "Create account",
};

export default function SignupPage() {
  return (
    <AuthFrame footer="Choose Admin or Editor. You can add more people from this page later.">
      <SignupForm />
    </AuthFrame>
  );
}
