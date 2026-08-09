// Email service using EmailJS — configure env vars to enable
// NEXT_PUBLIC_EMAILJS_SERVICE_ID
// NEXT_PUBLIC_EMAILJS_TEMPLATE_ID
// NEXT_PUBLIC_EMAILJS_PUBLIC_KEY

export interface CertificateEmailParams {
  name: string;
  email: string;
  role: string;
  date: string;          // formatted date string
  workshopTitle?: string; // dynamic — set by admin
}

export async function sendCertificateEmail(
  params: CertificateEmailParams
): Promise<{ success: boolean; message: string }> {
  const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
  const templateId = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID;
  const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;

  if (!serviceId || !templateId || !publicKey) {
    console.info("EmailJS not configured — skipping certificate email.");
    return { success: false, message: "Email service not configured." };
  }

  if (!params.email) {
    return { success: false, message: "No email address provided." };
  }

  try {
    const emailjs = await import("@emailjs/browser");

    const templateParams = {
      to_name: params.name || "Participant",
      to_email: params.email,
      participant_role: params.role || "Attendee",
      workshop_date: params.date,
      // Use dynamic title set by admin, fallback to default
      workshop_title: params.workshopTitle || "AI Pulse Workshop",
      host_name: "Pawan Bothra",
    };

    const response = await emailjs.default.send(
      serviceId,
      templateId,
      templateParams,
      publicKey
    );

    if (response.status === 200) {
      return { success: true, message: "Certificate email sent!" };
    } else {
      return { success: false, message: "Failed to send email." };
    }
  } catch (err) {
    console.error("EmailJS error:", err);
    return { success: false, message: "Email service error." };
  }
}
