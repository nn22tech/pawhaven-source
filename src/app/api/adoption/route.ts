import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/session";
import { getSiteSettings } from "@/lib/site-settings";
import { sendEmail } from "@/lib/email";
import { rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { escapeHtml, cleanHeader, safeNumber, safeString } from "@/lib/sanitize";

/** POST /api/adoption — public submission of an adoption application */
export async function POST(req: NextRequest) {
  // Rate limit: 5 applications per IP per 10 minutes
  const WINDOW = 10 * 60 * 1000;
  if (!rateLimit(req, { limit: 5, windowMs: WINDOW })) return tooManyRequests(WINDOW);

  const body = await req.json();
  if (!body.fullName || !body.email || !body.location || !body.petType) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }
  // Clean all user-supplied text once — used for DB, headers and email HTML
  const fullName = cleanHeader(safeString(body.fullName, 120));
  const email = safeString(body.email, 160);
  const phone = body.phone ? safeString(body.phone, 40) : null;
  const location = safeString(body.location, 200);
  const petType = cleanHeader(safeString(body.petType, 80));
  const petColor = body.petColor ? safeString(body.petColor, 80) : null;
  const petAge = body.petAge ? safeString(body.petAge, 60) : null;
  const amount = body.amount !== null && body.amount !== "" ? safeNumber(body.amount, 0, 1_000_000) : null;
  const experience = body.experience ? safeString(body.experience, 2000) : null;
  const message = body.message ? safeString(body.message, 4000) : null;

  const app = await db.adoptionApplication.create({
    data: {
      fullName,
      email,
      phone,
      location,
      petType,
      petColor,
      petAge,
      amount,
      experience,
      message,
      productId: body.productId || null,
    },
  });

  // Short human-friendly reference (also emailed to the store)
  const ref = `ADP-${app.id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toUpperCase()}`;

  // Send email notification to the store's order email
  const settings = await getSiteSettings();
  const subject = `New Adoption Application — ${fullName} (${petType})`;
  const textBody = [
    `New adoption application received!`,
    ``,
    `Applicant: ${fullName}`,
    `Email: ${email}`,
    phone ? `Phone: ${phone}` : "",
    `Location: ${location}`,
    ``,
    `Pet of Interest:`,
    `  Type/Breed: ${petType}`,
    petColor ? `  Color: ${petColor}` : "",
    petAge ? `  Age: ${petAge}` : "",
    amount ? `  Budget: $${amount}` : "",
    ``,
    experience ? `Experience:\n${experience}` : "",
    ``,
    message ? `Message:\n${message}` : "",
    ``,
    `Reference: ${ref}`,
    `Application ID: ${app.id}`,
    `Submitted: ${new Date().toLocaleString()}`,
    ``,
    `Review this application in your admin panel.`,
  ]
    .filter((line) => line !== "")
    .join("\n");

  // All user content is HTML-escaped before embedding
  const htmlBody = `
    <h2>New Adoption Application</h2>
    <table style="border-collapse:collapse;width:100%;font-family:sans-serif;font-size:14px;">
      <tr><td style="padding:4px 0;font-weight:bold;">Applicant:</td><td>${escapeHtml(fullName)}</td></tr>
      <tr><td style="padding:4px 0;font-weight:bold;">Email:</td><td>${escapeHtml(email)}</td></tr>
      ${phone ? `<tr><td style="padding:4px 0;font-weight:bold;">Phone:</td><td>${escapeHtml(phone)}</td></tr>` : ""}
      <tr><td style="padding:4px 0;font-weight:bold;">Location:</td><td>${escapeHtml(location)}</td></tr>
    </table>
    <h3 style="margin-top:20px;">Pet of Interest</h3>
    <table style="border-collapse:collapse;width:100%;font-family:sans-serif;font-size:14px;">
      <tr><td style="padding:4px 0;font-weight:bold;">Type/Breed:</td><td>${escapeHtml(petType)}</td></tr>
      ${petColor ? `<tr><td style="padding:4px 0;font-weight:bold;">Color:</td><td>${escapeHtml(petColor)}</td></tr>` : ""}
      ${petAge ? `<tr><td style="padding:4px 0;font-weight:bold;">Age:</td><td>${escapeHtml(petAge)}</td></tr>` : ""}
      ${amount ? `<tr><td style="padding:4px 0;font-weight:bold;">Budget:</td><td>$${escapeHtml(amount)}</td></tr>` : ""}
    </table>
    ${experience ? `<h3 style="margin-top:20px;">Experience</h3><p style="font-family:sans-serif;font-size:14px;">${escapeHtml(experience)}</p>` : ""}
    ${message ? `<h3 style="margin-top:20px;">Message</h3><p style="font-family:sans-serif;font-size:14px;">${escapeHtml(message)}</p>` : ""}
    <hr style="margin-top:20px;">
    <p style="font-family:sans-serif;font-size:12px;color:#888;">Reference: <strong>${ref}</strong><br>Application ID: ${app.id}<br>Submitted: ${new Date().toLocaleString()}</p>
  `;

  const emailResult = await sendEmail({
    to: settings.orderEmail,
    subject: `New Adoption Application ${ref} — ${fullName} (${petType})`,
    text: textBody,
    html: htmlBody,
    replyTo: email,
  });

  return NextResponse.json({
    application: app,
    ref,
    emailSent: emailResult.success,
    emailFallback: emailResult.mailto,
  });
}

/** GET — staff only: list all adoption applications */
export async function GET(req: NextRequest) {
  const user = await requireStaff();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const applications = await db.adoptionApplication.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ applications });
}
