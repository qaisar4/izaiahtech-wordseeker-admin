import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "ws_admin_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

type SessionPayload = {
  role: "admin";
  exp: number;
};

function authSecret() {
  const secret = process.env.AUTH_SECRET;
  return secret && secret.length > 0 ? secret : null;
}

export function createSessionToken() {
  const secret = authSecret();
  if (!secret) {
    throw new Error("AUTH_SECRET is not set");
  }

  const payload: SessionPayload = {
    role: "admin",
    exp: Date.now() + SESSION_MAX_AGE * 1000,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${signature}`;
}

export function verifySessionToken(token: string | undefined | null) {
  const secret = authSecret();
  if (!secret || !token) {
    return false;
  }

  const [body, signature] = token.split(".");
  if (!body || !signature) {
    return false;
  }

  const expected = createHmac("sha256", secret).update(body).digest("base64url");
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length) {
    return false;
  }
  if (!timingSafeEqual(actualBuffer, expectedBuffer)) {
    return false;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(body, "base64url").toString(),
    ) as Partial<SessionPayload>;
    return payload.role === "admin" && typeof payload.exp === "number" && payload.exp > Date.now();
  } catch {
    return false;
  }
}
