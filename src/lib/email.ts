/**
 * Email service — uses a Netlify serverless function backed by Resend.
 * The function runs server-side so RESEND_API_KEY stays private.
 *
 * Required env var (Netlify only, NOT exposed to browser):
 *   RESEND_API_KEY   = re_xxxxxxxx  (from resend.com)
 *
 * Optional:
 *   RESEND_FROM_EMAIL = noreply@yourdomain.com  (defaults to Resend sandbox)
 *   RESEND_FROM_NAME  = AI Pulse by Pawan Bothra
 */

export interface CertificateEmailParams {
  name: string;
  email: string;
  role: string;
  date: string;
  workshopTitle?: string;
}

export async function sendCertificateEmail(
  params: CertificateEmailParams
): Promise<{ success: boolean; message: string }> {
  if (!params.email) {
    return { success: false, message: "No email address provided." };
  }

  try {
    // Calls the Netlify serverless function (server-side, keeps API key private)
    const res = await fetch("/.netlify/functions/send-certificate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: params.name || "Participant",
        email: params.email,
        role: params.role || "Attendee",
        date: params.date,
        workshopTitle: params.workshopTitle || "AI Pulse Workshop",
      }),
    });

    const data = await res.json();

    if (!res.ok || data.error) {
      console.warn("Certificate email failed:", data.error);
      return { success: false, message: data.error || "Failed to send email." };
    }

    return { success: true, message: "Certificate email sent!" };
  } catch (err) {
    console.error("Email service error:", err);
    return { success: false, message: "Email service error." };
  }
}
