import { NextRequest, NextResponse } from "next/server";
import { apiError, hashPassword, setSessionCookie } from "@/lib/auth";
import { checkRateLimit, newId, readDb, writeDb } from "@/lib/store";

export async function POST(req: NextRequest) {
  if (!checkRateLimit("auth:signup", 20, 60_000)) {
    return apiError(429, "RATE_LIMITED", "Too many signup attempts. Please wait a minute.");
  }

  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      password?: string;
      role?: string; // Intentionally ignored: server assigns role only (FR-02)
    };

    const name = (body.name ?? "").trim();
    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    const fieldErrors: Record<string, string> = {};
    if (name.length < 2) fieldErrors.name = "Name must be at least 2 characters.";
    if (!email.includes("@")) fieldErrors.email = "Enter a valid email address.";
    if (password.length < 6) fieldErrors.password = "Password must be at least 6 characters.";

    if (Object.keys(fieldErrors).length > 0) {
      return apiError(422, "VALIDATION_ERROR", "Please fix the highlighted fields.", fieldErrors);
    }

    const db = readDb();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return apiError(409, "EMAIL_EXISTS", "An account with this email already exists.");
    }

    const user = {
      id: newId("usr"),
      email,
      name,
      passwordHash: hashPassword(password),
      role: "owner" as const, // Server-assigned only; client can never set admin
      createdAt: new Date().toISOString(),
    };

    db.users.push(user);
    writeDb(db);
    await setSessionCookie(user);

    return NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        },
      },
      { status: 201 }
    );
  } catch {
    return apiError(400, "BAD_REQUEST", "Invalid request body.");
  }
}
