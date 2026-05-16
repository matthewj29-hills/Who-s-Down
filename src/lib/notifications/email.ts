/**
 * Email notification service using Resend API
 * Gracefully degrades if API key is not set
 */

interface EmailResult {
  success: boolean;
  error?: string;
}

export async function sendEmail(
  to: string,
  subject: string,
  html: string
): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY;

  // Graceful degradation: if no API key, log and return success (never crash)
  if (!apiKey) {
    if (process.env.NODE_ENV === "development") {
      console.log("📧 [DEV] Would send email to:", to);
      console.log("   Subject:", subject);
      console.log("   HTML:", html.slice(0, 100) + "...");
    }
    return { success: true };
  }

  try {
    // Dynamically import Resend only if API key exists
    const { Resend } = await import("resend");
    const resend = new Resend(apiKey);

    const result = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || "noreply@whos-down.com",
      to,
      subject,
      html,
    });

    if (result.error) {
      console.error("Resend API error:", result.error);
      return { success: false, error: String(result.error) };
    }

    return { success: true };
  } catch (error) {
    console.error("Error sending email:", error);
    return { success: false, error: String(error) };
  }
}
