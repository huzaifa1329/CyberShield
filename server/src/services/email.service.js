import nodemailer from "nodemailer";
import { env } from "../config/env.js";

let transporter;

const getTransporter = () => {
  if (!env.SMTP_USER || !env.SMTP_PASS) {
    throw new Error("SMTP email configuration is missing.");
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }

  return transporter;
};

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);

export const sendPasswordResetEmail = async ({
  email,
  fullName,
  resetUrl,
}) => {
  const mailer = getTransporter();

  const safeName = escapeHtml(fullName);
  const safeUrl = escapeHtml(resetUrl);

  return mailer.sendMail({
    from: {
      name: env.SMTP_FROM_NAME,
      address: env.SMTP_USER,
    },

    to: email,

    subject: "Reset your CyberShield password",

    text: [
      `Hello ${fullName},`,
      "",
      "We received a request to reset your CyberShield password.",
      `Use this link to reset your password: ${resetUrl}`,
      "",
      "This link expires in 15 minutes and can only be used once.",
      "If you did not request this, you can safely ignore this email.",
    ].join("\n"),

    html: `
      <!DOCTYPE html>
      <html>
        <body style="margin:0;padding:30px;background:#101318;font-family:Arial,sans-serif;color:#f5f5f5;">
          <div style="max-width:560px;margin:auto;padding:32px;background:#1c232d;border:1px solid #343d49;border-radius:14px;">
            <h2 style="color:#f25c2a;margin-top:0;">CyberShield</h2>

            <h2 style="color:#f5f5f5;">Reset your password</h2>

            <p style="color:#c5cbd4;">Hello ${safeName},</p>

            <p style="color:#c5cbd4;line-height:1.7;">
              We received a request to reset your CyberShield account password.
              Click the button below to choose a new password.
            </p>

            <a
              href="${safeUrl}"
              style="display:inline-block;margin:20px 0;padding:14px 24px;background:#f25c2a;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;"
            >
              Reset Password
            </a>

            <p style="color:#9ca3af;font-size:13px;line-height:1.6;">
              This link expires in 15 minutes and can only be used once.
              If you did not request this, you can safely ignore this email.
            </p>

            <p style="color:#6b7280;font-size:12px;">
              CyberShield Security Center
            </p>
          </div>
        </body>
      </html>
    `,
  });
};