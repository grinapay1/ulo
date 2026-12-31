import "server-only";

/**
 * Email sending via Resend (server-side only).
 * Needs RESEND_API_KEY in the server env. The sender must be on a domain
 * verified in the Resend account — the Grina apps on this server send from
 * operations@grinapay.com (grinapay.com is the verified domain), so Ulo
 * uses the same address with an "Ulo by Grina" display name by default.
 * EMAIL_FROM in the server env overrides it.
 */

export type SendResult =
  | { sent: true; id: string }
  | { sent: false; error: string };

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}

function fromAddress() {
  return process.env.EMAIL_FROM || "Ulo by Grina <operations@grinapay.com>";
}

export async function sendEmail(input: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { sent: false, error: "Email is not configured on the server (RESEND_API_KEY missing)." };
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress(),
        to: [input.to],
        subject: input.subject,
        text: input.text,
        ...(input.html ? { html: input.html } : {}),
      }),
    });
    const payload = (await response.json().catch(() => null)) as
      | { id?: string; message?: string }
      | null;
    if (!response.ok || !payload?.id) {
      return {
        sent: false,
        error: `Resend rejected the email (${response.status}): ${payload?.message ?? "unknown error"}`,
      };
    }
    return { sent: true, id: payload.id };
  } catch (error) {
    return {
      sent: false,
      error: `Email send failed: ${error instanceof Error ? error.message : "network error"}`,
    };
  }
}

export async function sendInviteEmail(input: {
  to: string;
  name: string;
  companyName: string;
  setPasswordUrl: string;
}): Promise<SendResult> {
  const firstName = input.name.split(" ")[0] || "there";
  const subject = "Your Ulo account — set your password";
  const text = [
    `Hello ${firstName},`,
    "",
    `You now have an Ulo account with ${input.companyName}. Ulo is home for your team's work — tasks, chat, announcements and check-ins.`,
    "",
    "Set your password here (this link works once and expires in 7 days):",
    input.setPasswordUrl,
    "",
    "Then sign in any time at https://ulo.grinapay.eu/login with this email address and your new password.",
    "",
    "If you were not expecting this email, you can ignore it.",
    "",
    "— Ulo by Grina",
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;color:#101828;max-width:520px">
  <p>Hello ${firstName},</p>
  <p>You now have an <strong>Ulo</strong> account with <strong>${input.companyName}</strong> — home for your team's work: tasks, chat, announcements and check-ins.</p>
  <p><a href="${input.setPasswordUrl}" style="display:inline-block;background:#0A1F44;color:#ffffff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:bold">Set your password</a></p>
  <p style="font-size:13px;color:#52607A">This link works once and expires in 7 days. Then sign in at <a href="https://ulo.grinapay.eu/login">ulo.grinapay.eu/login</a> with this email address and your new password.</p>
  <p style="font-size:13px;color:#52607A">If you were not expecting this email, you can ignore it.</p>
  <p>— Ulo by Grina</p>
</div>`;
  return sendEmail({ to: input.to, subject, text, html });
}
