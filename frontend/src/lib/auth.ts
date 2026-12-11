import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ApiErrorBody, User } from "./types";

const SESSION_COOKIE = "xenosites_session";
const SECRET = process.env.SESSION_SECRET || "xenosites-dev-secret-change-in-production";

export function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(`xeno:${password}`).digest("hex");
}

export function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

export function signSessionToken(payload: { sub: string; email: string; role: string }): string {
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7; // 7 days
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString("base64url");
  const sig = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifySessionToken(
  token: string
): { sub: string; email: string; role: string; exp: number } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as {
      sub: string;
      email: string;
      role: string;
      exp: number;
    };
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

export async function setSessionCookie(user: User): Promise<void> {
  const token = signSessionToken({ sub: user.id, email: user.email, role: user.role });
  const cookieStore = await cookies();
  const isProd = process.env.NODE_ENV === "production";
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  const isProd = process.env.NODE_ENV === "production";
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionPayload(): Promise<{
  sub: string;
  email: string;
  role: string;
} | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export function apiError(
  status: number,
  error_code: string,
  message: string,
  field_errors?: Record<string, string>
): NextResponse<ApiErrorBody> {
  const request_id = crypto.randomUUID().slice(0, 12);
  return NextResponse.json(
    {
      error_code,
      message,
      ...(field_errors ? { field_errors } : {}),
      request_id,
    },
    {
      status,
      headers: { "X-Request-Id": request_id },
    }
  );
}
