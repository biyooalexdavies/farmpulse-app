import { SITE_NAME, SITE_URL } from "@/lib/seo";

export interface EmailTemplateOutput {
  subject: string;
  text: string;
  html: string;
}

export interface WelcomeEmailInput {
  name?: string | null;
  phone: string;
  appUrl?: string;
}

export interface LoginAlertEmailInput {
  name?: string | null;
  phone: string;
  signedInAt?: Date;
  appUrl?: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function resolveGreeting(name?: string | null): string {
  const trimmed = name?.trim();
  return trimmed ? `Hi ${trimmed},` : "Hi there,";
}

function resolveAppUrl(appUrl?: string): string {
  const raw = appUrl?.trim() || SITE_URL;
  return raw.endsWith("/") ? raw.slice(0, -1) : raw;
}

function renderBrandLayout(params: {
  subject: string;
  preheader: string;
  heading: string;
  lead: string;
  detailsHtml: string;
  securityNote: string;
  appUrl: string;
}): string {
  const subject = escapeHtml(params.subject);
  const preheader = escapeHtml(params.preheader);
  const heading = escapeHtml(params.heading);
  const lead = escapeHtml(params.lead);
  const securityNote = escapeHtml(params.securityNote);
  const dashboardUrl = escapeHtml(`${params.appUrl}/dashboard`);
  const logoUrl = escapeHtml(`${params.appUrl}/apple-icon`);

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${subject}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4faf6;font-family:'Google Sans',system-ui,-apple-system,Arial,sans-serif;color:#111827;letter-spacing:-0.4px;">
    <span style="display:none;font-size:1px;color:#f4faf6;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">${preheader}</span>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border:1px solid #d7e6dc;border-radius:12px;overflow:hidden;">
            <tr>
              <td style="padding:20px 24px;border-bottom:1px solid #d7e6dc;">
                <table role="presentation" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="width:32px;height:32px;background-color:#15803d;border-radius:8px;text-align:center;vertical-align:middle;">
                      <img src="${logoUrl}" width="32" height="32" alt="${SITE_NAME}" style="display:block;border-radius:8px;" />
                    </td>
                    <td style="padding-left:10px;font-size:18px;font-weight:700;color:#111827;">${SITE_NAME}</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 24px;">
                <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;font-weight:700;color:#111827;">${heading}</h1>
                <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#4b5563;">${lead}</p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px;background-color:#e6f4ea;border:1px solid #d7e6dc;border-radius:8px;">
                  <tr>
                    <td style="padding:14px 16px;font-size:14px;line-height:1.6;color:#111827;">${params.detailsHtml}</td>
                  </tr>
                </table>
                <a href="${dashboardUrl}" style="display:inline-block;padding:13px 22px;background-color:#15803d;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;border-radius:8px;">Open ${SITE_NAME}</a>
                <p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:#4b5563;">${securityNote}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 24px;border-top:1px solid #d7e6dc;background-color:#f4faf6;">
                <p style="margin:0;font-size:12px;line-height:1.5;color:#4b5563;">&copy; 2026 ${SITE_NAME} &middot; AI Crop Companion &amp; Protected Farm Marketplace</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function buildWelcomeEmail(input: WelcomeEmailInput): EmailTemplateOutput {
  const appUrl = resolveAppUrl(input.appUrl);
  const greeting = resolveGreeting(input.name);
  const subject = "Welcome to FarmPulse — your account is ready";
  const preheader = "Log crops offline, get clear farming advice, and sell harvests safely.";

  const text = [
    greeting,
    "",
    "Welcome to FarmPulse. Your account is now active.",
    "",
    "Here is what you can do right away:",
    "- Log your crop plots by voice or text, even without internet.",
    "- Get clear, step-by-step farming guidance for pests, soil, and weather.",
    "- Sell or buy harvests with escrow protection and tracked delivery.",
    "",
    `Open your workspace: ${appUrl}/dashboard`,
    "",
    `Your phone number: ${input.phone}`,
    "If you did not create this account, please reply to this email so we can help.",
    "",
    "— The FarmPulse Team",
  ].join("\n");

  const safePhone = escapeHtml(input.phone);
  const detailsHtml = [
    `<p style="margin:0 0 8px;font-weight:600;">What you can do right away:</p>`,
    `<ul style="margin:0;padding-left:18px;">`,
    `<li>Log crop plots by voice or text, even offline.</li>`,
    `<li>Get clear farming guidance for pests, soil, and weather.</li>`,
    `<li>Sell or buy harvests with escrow protection and tracked delivery.</li>`,
    `</ul>`,
    `<p style="margin:10px 0 0;font-size:13px;color:#4b5563;">Account phone: <strong>${safePhone}</strong></p>`,
  ].join("");

  const html = renderBrandLayout({
    subject,
    preheader,
    heading: "Welcome to FarmPulse",
    lead: `${greeting} Your account is now active and ready to use.`,
    detailsHtml,
    securityNote: "If you did not create this account, please reply to this email so we can help.",
    appUrl,
  });

  return { subject, text, html };
}

export function buildLoginAlertEmail(input: LoginAlertEmailInput): EmailTemplateOutput {
  const appUrl = resolveAppUrl(input.appUrl);
  const greeting = resolveGreeting(input.name);
  const timestamp = (input.signedInAt ?? new Date()).toUTCString();
  const subject = "New sign-in to your FarmPulse account";
  const preheader = `We noticed a new sign-in on ${timestamp}.`;

  const text = [
    greeting,
    "",
    "Your FarmPulse account was just signed in to.",
    "",
    "Sign-in details:",
    `- Account: ${input.phone}`,
    `- Time: ${timestamp}`,
    "",
    "If this was you, you do not need to do anything.",
    "If this was not you, open FarmPulse and sign out right away, or reply to this email for help.",
    "",
    `Open FarmPulse: ${appUrl}/dashboard`,
    "",
    "— The FarmPulse Team",
  ].join("\n");

  const safePhone = escapeHtml(input.phone);
  const safeTime = escapeHtml(timestamp);
  const detailsHtml = [
    `<p style="margin:0 0 6px;font-weight:600;">Sign-in details:</p>`,
    `<p style="margin:0;">Account: <strong>${safePhone}</strong></p>`,
    `<p style="margin:4px 0 0;">Time: <strong>${safeTime}</strong></p>`,
  ].join("");

  const html = renderBrandLayout({
    subject,
    preheader,
    heading: "New sign-in to your account",
    lead: `${greeting} Your FarmPulse account was just signed in to.`,
    detailsHtml,
    securityNote:
      "If this was you, no action is needed. If this was not you, open FarmPulse and sign out right away, or reply to this email for help.",
    appUrl,
  });

  return { subject, text, html };
}
