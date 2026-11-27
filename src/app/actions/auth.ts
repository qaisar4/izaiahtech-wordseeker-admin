"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { isStaffRole, resolveStaffRole, type StaffRole } from "@/lib/staff";

export type AuthState = {
  error: string;
  notice: string;
};

function readCredentials(formData: FormData) {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  return { email, password };
}

export async function login(_state: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password } = readCredentials(formData);
  if (!email || !password) {
    return { error: "Enter your email and password.", notice: "" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    const unconfirmed = error?.message.toLowerCase().includes("confirm");
    return {
      error: unconfirmed
        ? "Confirm the email Supabase sent you, then sign in."
        : "That email or password does not match a staff account.",
      notice: "",
    };
  }

  const role = await resolveStaffRole(supabase, data.user);
  if (!role) {
    await supabase.auth.signOut();
    return {
      error: "This account is not an admin or editor. Create a staff account and choose a role.",
      notice: "",
    };
  }

  redirect("/");
}

export async function signup(_state: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password } = readCredentials(formData);
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  const roleValue = String(formData.get("role") ?? "");

  if (!email || !password) {
    return { error: "Enter an email and password.", notice: "" };
  }
  if (password.length < 8) {
    return { error: "Use at least 8 characters for the password.", notice: "" };
  }
  if (password !== confirmPassword) {
    return { error: "The passwords do not match.", notice: "" };
  }
  if (!isStaffRole(roleValue)) {
    return { error: "Choose Admin or Editor.", notice: "" };
  }
  const role: StaffRole = roleValue;

  const supabase = await createClient();
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  const proto = headerList.get("x-forwarded-proto") ?? "http";
  const origin = host ? `${proto}://${host}` : "http://localhost:3001";
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { role },
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) {
    return { error: error.message, notice: "" };
  }

  if (!data.user || (data.user.identities && data.user.identities.length === 0)) {
    return {
      error: "An account with this email already exists. Sign in instead.",
      notice: "",
    };
  }

  if (data.session) {
    await supabase.from("admin_profiles").insert({
      id: data.user.id,
      email,
      role,
    });
    const savedRole = await resolveStaffRole(supabase, data.user);
    if (!savedRole) {
      await supabase.auth.signOut();
      return { error: "The account was created, but the role could not be saved.", notice: "" };
    }
    redirect("/");
  }

  return {
    error: "",
    notice: "Account created. Confirm the email from Supabase, then sign in with the same role.",
  };
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
