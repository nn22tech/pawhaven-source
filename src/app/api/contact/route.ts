import { NextRequest, NextResponse } from "next/server";
import { getSiteSettings } from "@/lib/site-settings";
import { sendEmail } from "@/lib/email";
import { rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { escapeHtml, cleanHeader, safeString } from "@/lib/sanitize";

/**
 * POST /api/contact — public contact/info request form.
 * Sends the message to the store's contact email.
 */
export async function POST(req: NextRequest) {
  // Rate limit: 5 messages per IP per 10 minutes
  const WINDOW = 10 * 60 * 1000;
  if (!rateLimit(req, { limit: 5, windowMs: WINDOW })) return tooManyRequests(WINDOW);

  const body = await req.json();

  if (!body.name || !body.email || !body.message) {
    return NextResponse.json({ error: "Name, email and message are required" }, { status: 400 });
  }

  // Sanitize user input — bounded lengths, control chars stripped from the header name
  const name = cleanHeader(safeString(body.name, 120));
  const email = safeString(body.email, 160);
  const phone = body.phone ? safeString(body.phone, 40) : null;
  const message = safeString(body.message, 4000);

  const settings = await getSiteSettings();
  const subject = `New Inquiry from ${name} — ${settings.siteName}`;
  const textBody = [
    `New message from your website contact form.`,
    ``,
    `Name: ${name}`,
    `Email: ${email}`,
    phone ? `Phone: ${phone}` : "",
    ``,
    `Message:`,
    message,
    ``,
    `Sent: ${new Date().toLocaleString()}`,
  ]
    .filter(Boolean)
    .join("\n");

  // All user content is HTML-escaped before embedding
  const htmlBody = `
    <h2>New Contact Form Message</h2>
    <table style="border-collapse:collapse;width:100%;font-family:sans-serif;font-size:14px;">
      <tr><td style="padding:4px 0;font-weight:bold;">Name:</td><td>${escapeHtml(name)}</td></tr>
      <tr><td style="padding:4px 0;font-weight:bold;">Email:</td><td>${escapeHtml(email)}</td></tr>
      ${phone ? `<tr><td style="padding:4px 0;font-weight:bold;">Phone:</td><td>${escapeHtml(phone)}</td></tr>` : ""}
    </table>
    <h3 style="margin-top:20px;">Message</h3>
    <p style="font-family:sans-serif;font-size:14px;white-space:pre-line;">${escapeHtml(message)}</p>
    <hr style="margin-top:20px;">
    <p style="font-family:sans-serif;font-size:12px;color:#888;">Sent: ${new Date().toLocaleString()}</p>
  `;

  const result = await sendEmail({
    to: settings.contactEmail,
    subject,
    text: textBody,
    html: htmlBody,
    replyTo: email,
  });

  if (result.success) {
    return NextResponse.json({ success: true, message: "Message sent successfully" });
  }

  // Fallback: return a mailto link
  return NextResponse.json({
    success: false,
    mailto: result.mailto,
    message: "Email service not configured. Use the mailto link to send.",
  });
}
