import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/auth";
import { checkRateLimit, newId, readDb, writeDb } from "@/lib/store";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  if (!checkRateLimit(`public:enquiry:${slug}`, 10, 60_000)) {
    return apiError(429, "RATE_LIMITED", "Too many enquiries submitted. Please try again later.");
  }

  const db = readDb();
  const website = db.websites.find((w) => w.slug === slug && w.isPublished);
  if (!website) {
    return apiError(404, "SITE_NOT_FOUND", "Published website not found.");
  }

  try {
    const body = (await req.json()) as {
      visitorName?: string;
      contact?: string;
      message?: string;
      website_url?: string; // Honeypot field (FR-14 / NFR-01)
    };

    // Silent honeypot rejection for bots
    if (body.website_url && body.website_url.trim().length > 0) {
      return NextResponse.json({ ok: true, id: "accepted" }, { status: 201 });
    }

    const visitorName = (body.visitorName ?? "").trim();
    const contact = (body.contact ?? "").trim();
    const message = (body.message ?? "").trim();

    const fieldErrors: Record<string, string> = {};
    if (visitorName.length < 2) fieldErrors.visitorName = "Please enter your name.";
    if (contact.length < 4) fieldErrors.contact = "Please enter a phone number or email.";
    if (message.length < 5) fieldErrors.message = "Please enter a short message.";

    if (Object.keys(fieldErrors).length > 0) {
      return apiError(422, "VALIDATION_ERROR", "Please fill in all required fields.", fieldErrors);
    }

    const business = db.businesses.find((b) => b.id === website.businessId);
    const enquiry = {
      id: newId("enq"),
      websiteId: website.id,
      businessName: business?.name ?? website.slug,
      visitorName,
      contact,
      message,
      status: "unread" as const,
      createdAt: new Date().toISOString(),
    };

    db.enquiries.unshift(enquiry);
    writeDb(db);

    return NextResponse.json({ enquiry }, { status: 201 });
  } catch {
    return apiError(400, "BAD_REQUEST", "Invalid JSON payload.");
  }
}
