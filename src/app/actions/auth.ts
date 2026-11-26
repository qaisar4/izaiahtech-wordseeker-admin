"use server";

import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  createSessionToken,
} from "@/lib/session";

export type LoginState = {
  error: string;
};

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

function matches(input: string, expected: string) {
  return timingSafeEqual(digest(input), digest(expected));
}

export async function login(
  _state: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const expectedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? "";
  const expectedPassword = process.env.ADMIN_PASSWORD ?? "";

  if (!expectedEmail || !expectedPassword || !process.env.AUTH_SECRET) {
    return {
      error:
        "Admin sign-in is not configured. Set ADMIN_EMAIL, ADMIN_PASSWORD, and AUTH_SECRET in .env.local.",
    };
  }

  const emailOk = matches(email, expectedEmail);
  const passwordOk = matches(password, expectedPassword);
  if (!email || !password || !emailOk || !passwordOk) {
    return { error: "That email or password is not the admin account." };
  }

  const jar = await cookies();
  jar.set(SESSION_COOKIE, createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });

  redirect("/");
}

export async function logout() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect("/login");
}
