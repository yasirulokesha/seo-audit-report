import { NextRequest, NextResponse } from "next/server";

type EnquiryPayload = {
  email?: string;
  name?: string;
  phone?: string;
  company?: string;
  websiteUrl?: string;
  topic?: string;
  message?: string;
};

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getCorsHeaders(req: NextRequest): Record<string, string> {
  const requestOrigin = req.headers.get("origin") ?? "";
  const allowedOriginsRaw = process.env.ALLOWED_ORIGINS?.trim();

  let allowOrigin = "*";
  const varyHeader = "Origin";

  if (allowedOriginsRaw) {
    const allowedList = allowedOriginsRaw
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean);

    if (requestOrigin && allowedList.includes(requestOrigin)) {
      allowOrigin = requestOrigin;
    } else if (allowedList.length > 0) {
      allowOrigin = allowedList[0];
    }
  }

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    Vary: varyHeader,
  };
}

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(req),
  });
}

export async function POST(req: NextRequest) {
  const corsHeaders = getCorsHeaders(req);

  try {
    const body = (await req.json()) as EnquiryPayload;

    const email = (body.email ?? "").trim();
    const name = (body.name ?? "").trim();
    const phone = (body.phone ?? "").trim();
    const company = (body.company ?? "").trim();
    const websiteUrl = (body.websiteUrl ?? "").trim();
    const topic = (body.topic ?? "General Enquiry").trim();
    const message = (body.message ?? "").trim();

    if (!email || !isValidEmail(email)) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400, headers: corsHeaders },
      );
    }

    const resendApiKey = process.env.RESEND_API_KEY;
    // const fromEmail = process.env.ENQUIRY_FROM_EMAIL || "onboarding@resend.dev";
    const fromEmail = "no-reply@cloudendsolutions.com";
    const companyEmail = "cloudendsolutions@gmail.com";

    if (!resendApiKey) {
      return NextResponse.json(
        { error: "Email service is not configured (missing RESEND_API_KEY)." },
        { status: 500, headers: corsHeaders },
      );
    }

    const subject = `New Enquiry: ${topic}${company ? ` — ${company}` : ` — ${email}`}`;

    const plainText = [
      `New enquiry received for CloudEnd Solutions`,
      `----------------------------------------`,
      `Topic: ${topic}`,
      `Email: ${email}`,
      name ? `Name: ${name}` : null,
      phone ? `Phone: ${phone}` : null,
      company ? `Company: ${company}` : null,
      websiteUrl ? `Website: ${websiteUrl}` : null,
      message ? `\nMessage:\n${message}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    const htmlBody = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #111315;">
        <h2 style="margin-bottom: 12px;">New Enquiry — CloudEnd Solutions</h2>
        <table cellpadding="6" cellspacing="0" style="border-collapse: collapse;">
          <tr><td><strong>Topic:</strong></td><td>${escapeHtml(topic)}</td></tr>
          <tr><td><strong>From Email:</strong></td><td>${escapeHtml(email)}</td></tr>
          ${name ? `<tr><td><strong>Name:</strong></td><td>${escapeHtml(name)}</td></tr>` : ""}
          ${phone ? `<tr><td><strong>Phone:</strong></td><td>${escapeHtml(phone)}</td></tr>` : ""}
          ${company ? `<tr><td><strong>Company:</strong></td><td>${escapeHtml(company)}</td></tr>` : ""}
          ${websiteUrl ? `<tr><td><strong>Website:</strong></td><td>${escapeHtml(websiteUrl)}</td></tr>` : ""}
        </table>
        ${
          message
            ? `<div style="margin-top: 16px; padding: 12px; background: #f8fafc; border-radius: 8px;">
                 <strong>Message:</strong><br/>
                 <p style="margin: 6px 0 0; white-space: pre-line;">${escapeHtml(message)}</p>
               </div>`
            : ""
        }
      </div>
    `;

    // 1. Send enquiry notification to CloudEnd Solutions
    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `CloudEnd Enquiries <${fromEmail}>`,
        to: [companyEmail],
        reply_to: email,
        subject,
        text: plainText,
        html: htmlBody,
      }),
    });

    const resendData = await resendRes.json();

    if (!resendRes.ok) {
      return NextResponse.json(
        {
          error: resendData?.message || "Failed to send enquiry email.",
        },
        { status: 502, headers: corsHeaders },
      );
    }

    // 2. Send instant thank-you confirmation email to the enquirer
    const thankYouPlainText = [
      `Hi${name ? ` ${name}` : ""},`,
      ``,
      `Thank you for reaching out to CloudEnd Solutions regarding "${topic}".`,
      `We have received your enquiry and our team will get back to you as soon as possible.`,
      ``,
      `For urgent matters, you can also call us directly at +94 71 378 9640 or reply to this email.`,
      ``,
      `Best regards,`,
      `CloudEnd Solutions`,
      `https://cloudendsolutions.com`,
    ].join("\n");

    const thankYouHtml = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #111315; max-width: 560px; margin: 0 auto;">
        <div style="padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
          <span style="display: inline-block; padding: 4px 10px; border-radius: 999px; background: #e0f2fe; color: #0284c7; font-size: 12px; font-weight: 600;">
            Enquiry Received
          </span>
          <h2 style="margin: 14px 0 8px; font-size: 20px; color: #111315;">
            Thank you for contacting CloudEnd Solutions${name ? `, ${escapeHtml(name)}` : ""}!
          </h2>
          <p style="margin: 0 0 14px; color: #475569; font-size: 14px;">
            We have received your request regarding <strong>${escapeHtml(topic)}</strong>. Our team is reviewing your details and will get in touch with you shortly.
          </p>
          ${
            message
              ? `<div style="margin: 14px 0; padding: 12px 14px; background: #f8fafc; border-left: 3px solid #16A8F8; border-radius: 6px; font-size: 13px; color: #334155;">
                   <strong>Your message:</strong><br/>
                   <span style="white-space: pre-line;">${escapeHtml(message)}</span>
                 </div>`
              : ""
          }
          <p style="margin: 16px 0 0; color: #475569; font-size: 13px;">
            Need immediate assistance? Call us at <a href="tel:+94713789640" style="color: #16A8F8; text-decoration: none; font-weight: 600;">+94 71 378 9640</a> or reply directly to this email.
          </p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0 14px;" />
          <p style="margin: 0; font-size: 12px; color: #94a3b8;">
            CloudEnd Solutions · 23/10 Sri Rewatha Mawatha, Galle 8000, Sri Lanka<br/>
            <a href="https://cloudendsolutions.com" style="color: #16A8F8; text-decoration: none;">cloudendsolutions.com</a>
          </p>
        </div>
      </div>
    `;

    // Best-effort delivery so a secondary failure does not block the primary enquiry
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `CloudEnd Solutions <${fromEmail}>`,
        to: [email],
        reply_to: companyEmail,
        subject: "Thank you for contacting CloudEnd Solutions",
        text: thankYouPlainText,
        html: thankYouHtml,
      }),
    }).catch(() => null);

    return NextResponse.json(
      {
        ok: true,
        id: resendData?.id ?? null,
        message: "Enquiry sent to CloudEnd Solutions.",
      },
      { status: 200, headers: corsHeaders },
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: corsHeaders },
    );
  }
}
