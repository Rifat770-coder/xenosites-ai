import { NextResponse } from "next/server";
import { apiError, getSessionPayload } from "@/lib/auth";
import { readDb } from "@/lib/store";

export async function GET() {
  const session = await getSessionPayload();
  if (!session) {
    return apiError(401, "UNAUTHENTICATED", "Sign in required.");
  }
  const db = readDb();
  const user = db.users.find((u) => u.id === session.sub);
  if (!user) {
    return apiError(401, "UNAUTHENTICATED", "Session user not found.");
  }
  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
  });
}
