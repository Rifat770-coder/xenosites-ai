import { NextRequest, NextResponse } from "next/server";
import { apiError, setSessionCookie, verifyPassword } from "@/lib/auth";
import { checkRateLimit, readDb } from "@/lib/store";

export async function POST(req: NextRequest) {
  if (!checkRateLimit("auth:login", 30, 60_000)) {
    return apiError(429, "RATE_LIMITED", "Too many sign-in attempts. Please wait a minute.");
  }

  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    if (!email || !password) {
      return apiError(422, "VALIDATION_ERROR", "Email and password are required.", {
        email: !email ? "Email is required" : "",
        password: !password ? "Password is required" : "",
      });
    }

    const db = readDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return apiError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
    }

    await setSessionCookie(user);
    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch {
    return apiError(400, "BAD_REQUEST", "Invalid JSON payload.");
  }
}
