/* Resend email delivery. The API key stays on the server; nothing here is
   ever logged with a message body, and codes are never written to logs. */
import { Resend } from "resend";
import { resetPasswordEmail } from "../emails/reset-password.js";

let client = null;

const resend = () => {
  if (!process.env.RESEND_API_KEY) return null;
  if (!client) client = new Resend(process.env.RESEND_API_KEY);
  return client;
};

export const mailConfigured = () => Boolean(process.env.RESEND_API_KEY);

export async function sendResetEmail({ to, otp, expiresMinutes = 5 }) {
  const mailer = resend();
  if (!mailer) throw Object.assign(new Error("Email delivery is not configured."), { status: 503 });
  const { subject, html, text } = resetPasswordEmail({ otp, expiresMinutes });
  const from = process.env.EMAIL_FROM || "onboarding@resend.dev";
  const { error } = await mailer.emails.send({ from, to, subject, html, text });
  if (error) throw Object.assign(new Error(error.message || "Email delivery failed."), { status: 502 });
}
