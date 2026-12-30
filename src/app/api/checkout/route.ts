import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSiteSettings } from "@/lib/site-settings";
import { sendEmail } from "@/lib/email";
import { formatCurrency } from "@/lib/format";
import { rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { escapeHtml, cleanHeader, safeNumber, safeString } from "@/lib/sanitize";

/**
 * POST /api/checkout
 * Body: { customer: { name, email, phone, location, notes }, items: CartItem[] }
 * Persists the order AND sends an email to the store's order email.
 * Returns a mailto link as fallback if email sending fails.
 */
export async function POST(req: NextRequest) {
  // Rate limit: 8 orders per IP per 10 minutes
  const WINDOW = 10 * 60 * 1000;
  if (!rateLimit(req, { limit: 8, windowMs: WINDOW })) return tooManyRequests(WINDOW);

  const body = await req.json();
  const customer = body.customer || {};
  const rawItems: any[] = Array.isArray(body.items) ? body.items : [];

  if (!customer.name || !customer.email || !rawItems.length) {
    return NextResponse.json({ error: "Missing customer or items" }, { status: 400 });
  }

  // Sanitize items — cap count, qty and prices, clamp string fields
  const MAX_ITEMS = 50;
  const items = rawItems.slice(0, MAX_ITEMS).map((i) => ({
    id: safeString(i.id, 64),
    name: safeString(i.name, 200),
    price: safeNumber(i.price, 0, 1_000_000) ?? 0,
    qty: Math.round(safeNumber(i.qty, 1, 999) ?? 1),
    type: i.type === "PET" ? "PET" : "SUPPLY",
  }));

  const name = cleanHeader(safeString(customer.name, 120));
  const email = safeString(customer.email, 160);
  const phone = customer.phone ? safeString(customer.phone, 40) : null;
  const location = customer.location ? safeString(customer.location, 200) : null;
  const notes = customer.notes ? safeString(customer.notes, 2000) : null;

  const total = items.reduce((n, i) => n + i.qty * i.price, 0);
  const settings = await getSiteSettings();

  const order = await db.order.create({
    data: {
      customerName: name,
      customerEmail: email,
      customerPhone: phone,
      customerLocation: location,
      items: JSON.stringify(items),
      total,
      notes,
      status: "PENDING",
    },
  });

  // Build email content
  const itemLines = items.map(
    (i) => `• ${i.name} (${i.type}) — ${i.qty} × ${formatCurrency(i.price)} = ${formatCurrency(i.qty * i.price)}`
  );
  const subject = `New Order #${order.id.slice(-6).toUpperCase()} — ${settings.siteName}`;
  const textBody = [
    `New order received!`,
    ``,
    `Customer: ${name}`,
    `Email: ${email}`,
    phone ? `Phone: ${phone}` : "",
    location ? `Location: ${location}` : "",
    ``,
    `Items:`,
    ...itemLines,
    ``,
    `Order Total: ${formatCurrency(total)}`,
    `Order Reference: #${order.id.slice(-6).toUpperCase()}`,
    notes ? `Notes: ${notes}` : "",
    ``,
    `Submitted: ${new Date().toLocaleString()}`,
  ]
    .filter(Boolean)
    .join("\n");

  // All user content is HTML-escaped before embedding
  const htmlBody = `
    <h2>New Order #${order.id.slice(-6).toUpperCase()}</h2>
    <table style="border-collapse:collapse;width:100%;font-family:sans-serif;font-size:14px;">
      <tr><td style="padding:4px 0;font-weight:bold;">Customer:</td><td>${escapeHtml(name)}</td></tr>
      <tr><td style="padding:4px 0;font-weight:bold;">Email:</td><td>${escapeHtml(email)}</td></tr>
      ${phone ? `<tr><td style="padding:4px 0;font-weight:bold;">Phone:</td><td>${escapeHtml(phone)}</td></tr>` : ""}
      ${location ? `<tr><td style="padding:4px 0;font-weight:bold;">Location:</td><td>${escapeHtml(location)}</td></tr>` : ""}
    </table>
    <h3 style="margin-top:20px;">Items</h3>
    <table style="border-collapse:collapse;width:100%;font-family:sans-serif;font-size:14px;">
      <tr style="border-bottom:1px solid #ddd;"><th style="text-align:left;padding:8px 0;">Item</th><th>Qty</th><th>Price</th><th>Total</th></tr>
      ${items
        .map(
          (i) =>
            `<tr style="border-bottom:1px solid #eee;"><td style="padding:8px 0;">${escapeHtml(i.name)} <small>(${i.type})</small></td><td style="text-align:center;">${i.qty}</td><td style="text-align:right;">${formatCurrency(i.price)}</td><td style="text-align:right;">${formatCurrency(i.qty * i.price)}</td></tr>`
        )
        .join("")}
      <tr style="font-weight:bold;border-top:2px solid #333;"><td colspan="3" style="padding:8px 0;text-align:right;">Total:</td><td style="text-align:right;">${formatCurrency(total)}</td></tr>
    </table>
    ${notes ? `<h3 style="margin-top:20px;">Notes</h3><p style="font-family:sans-serif;font-size:14px;">${escapeHtml(notes)}</p>` : ""}
    <hr style="margin-top:20px;">
    <p style="font-family:sans-serif;font-size:12px;color:#888;">Order ID: ${order.id}<br>Submitted: ${new Date().toLocaleString()}</p>
  `;

  // Send email to store
  const emailResult = await sendEmail({
    to: settings.orderEmail,
    subject,
    text: textBody,
    html: htmlBody,
    replyTo: email,
  });

  // Build customer mailto as fallback / alternative
  const customerMailto = `mailto:${settings.orderEmail}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(textBody)}`;

  return NextResponse.json({
    order,
    emailSent: emailResult.success,
    mailto: customerMailto,
    subject,
    body: textBody,
  });
}
