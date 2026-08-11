const { Resend } = require("resend");

// ─── Certificate HTML ─────────────────────────────────────────────────────────

function generateCertificateHtml({ name, role, date, workshopTitle, host }) {
  const title = workshopTitle || "AI Pulse Workshop";
  const hostName = host || "Pawan Bothra";
  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0f0f1a;font-family:Arial,Helvetica,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#0f0f1a;padding:40px 20px;">
  <tr><td align="center">
    <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;border-radius:16px;overflow:hidden;border:1px solid rgba(124,58,237,0.3);">

      <!-- Header -->
      <tr><td style="background:linear-gradient(135deg,#7c3aed,#06b6d4);padding:40px;text-align:center;">
        <div style="font-size:48px;margin-bottom:12px;">🎓</div>
        <h1 style="margin:0;color:#fff;font-size:26px;font-weight:800;letter-spacing:-0.5px;">Certificate of Participation</h1>
        <p style="margin:8px 0 0;color:rgba(255,255,255,0.85);font-size:15px;">AI Pulse by ${hostName}</p>
      </td></tr>

      <!-- Body -->
      <tr><td style="background:#13131f;padding:40px;">
        <p style="color:#cbd5e1;font-size:16px;margin:0 0 20px;">Dear <strong style="color:#fff;">${name || "Participant"}</strong>,</p>
        <p style="color:#94a3b8;font-size:15px;line-height:1.7;margin:0 0 30px;">
          Thank you for attending <strong style="color:#a78bfa;">${title}</strong>${date ? ` on <strong style="color:#fff;">${date}</strong>` : ""}. 
          Your participation and valuable feedback help us make every workshop better! 🚀
        </p>

        <!-- Certificate Card -->
        <table width="100%" cellpadding="0" cellspacing="0" style="border:2px solid #7c3aed;border-radius:12px;background:rgba(124,58,237,0.08);margin-bottom:30px;">
          <tr><td style="padding:32px;text-align:center;">
            <p style="margin:0 0 6px;font-size:11px;color:#7c3aed;text-transform:uppercase;letter-spacing:3px;font-weight:700;">This certifies that</p>
            <h2 style="margin:0 0 6px;color:#fff;font-size:28px;font-weight:800;">${name || "Participant"}</h2>
            <p style="margin:0 0 20px;color:#94a3b8;font-size:14px;text-transform:capitalize;">${role || "Attendee"}</p>
            <div style="width:60px;height:2px;background:linear-gradient(135deg,#7c3aed,#06b6d4);margin:0 auto 20px;"></div>
            <p style="margin:0 0 4px;color:#94a3b8;font-size:13px;">successfully participated in</p>
            <h3 style="margin:8px 0;color:#06b6d4;font-size:20px;font-weight:700;">${title}</h3>
            ${date ? `<p style="margin:8px 0 0;color:#64748b;font-size:13px;">${date}</p>` : ""}
          </td></tr>
        </table>

        <p style="color:#94a3b8;font-size:15px;line-height:1.7;margin:0 0 30px;">
          We hope this session sparked new ideas. Stay curious and keep exploring the world of AI! 💡
        </p>

        <table cellpadding="0" cellspacing="0" style="margin-bottom:30px;">
          <tr><td>
            <p style="margin:0;color:#94a3b8;font-size:14px;">Warm regards,</p>
            <p style="margin:6px 0 2px;color:#fff;font-size:16px;font-weight:700;">${hostName}</p>
            <p style="margin:0;color:#7c3aed;font-size:13px;">AI Pulse Workshops</p>
          </td></tr>
        </table>
      </td></tr>

      <!-- Footer -->
      <tr><td style="background:rgba(255,255,255,0.03);padding:20px;text-align:center;border-top:1px solid rgba(255,255,255,0.06);">
        <p style="margin:0;color:#475569;font-size:12px;">AI Pulse by ${hostName} · You received this because you attended our workshop</p>
      </td></tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;
}

// ─── Netlify Function Handler ─────────────────────────────────────────────────

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

exports.handler = async (event) => {
  // Handle CORS preflight
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers: CORS, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers: CORS, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { statusCode: 500, headers: CORS, body: JSON.stringify({ error: "RESEND_API_KEY not configured" }) };
  }

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: "Invalid JSON body" }) };
  }

  const { name, email, role, date, workshopTitle } = body;

  if (!email) {
    return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: "Email is required" }) };
  }

  try {
    const resend = new Resend(apiKey);

    const title = workshopTitle || "AI Pulse Workshop";

    // RESEND_FROM_EMAIL must be from a verified domain.
    // Default uses Resend's sandbox (works for testing, goes to your Resend account email).
    const fromEmail = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";
    const fromName = process.env.RESEND_FROM_NAME || "AI Pulse by Pawan Bothra";

    const { data, error } = await resend.emails.send({
      from: `${fromName} <${fromEmail}>`,
      to: [email],
      subject: `🎓 Thank You for Attending ${title} — Your Certificate`,
      html: generateCertificateHtml({ name, role, date, workshopTitle, host: fromName }),
    });

    if (error) {
      console.error("Resend error:", error);
      return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: error.message }) };
    }

    return { statusCode: 200, headers: CORS, body: JSON.stringify({ success: true, id: data?.id }) };
  } catch (err) {
    console.error("Function error:", err);
    return { statusCode: 500, headers: CORS, body: JSON.stringify({ error: String(err) }) };
  }
};
