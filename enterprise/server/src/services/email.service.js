import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

let testAccountCache = null;

async function getTransporter() {
  const host = process.env.SMTP_HOST || "smtp-relay.brevo.com";
  const port = Number(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SMTP credentials (SMTP_USER, SMTP_PASS) are required in production.");
    }
    // Ethereal development fallback
    if (!testAccountCache) {
      try {
        testAccountCache = await nodemailer.createTestAccount();
      } catch {
        testAccountCache = {
          user: "ethereal.user@ethereal.email",
          pass: "etherealpassword",
          smtp: { host: "smtp.ethereal.email", port: 587, secure: false },
        };
      }
    }
    return nodemailer.createTransport({
      host: testAccountCache.smtp.host,
      port: testAccountCache.smtp.port,
      secure: testAccountCache.smtp.secure,
      auth: {
        user: testAccountCache.user,
        pass: testAccountCache.pass,
      },
    });
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export async function sendPasswordResetEmail(to, resetUrl, otp) {
  const apiKey = process.env.BREVO_API_KEY;
  const from = process.env.SMTP_FROM || "no-reply@ricozedu.com";

  const safeResetUrl = escapeHtml(resetUrl);
  const safeEmail = escapeHtml(to);
  const safeOtp = escapeHtml(otp || "------");

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e4e4e7; border-radius: 8px; background-color: #ffffff;">
      <h2 style="color: #771f3b; margin-top: 0;">RicozEdu Security</h2>
      <p style="color: #27272a; font-size: 14px;">You requested a password reset for your RicozEdu account (<strong>${safeEmail}</strong>).</p>
      <p style="color: #27272a; font-size: 14px;">Your 6-digit verification OTP code is:</p>
      <div style="background-color: #f4f4f5; padding: 12px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 4px; color: #771f3b; border-radius: 6px; margin: 16px 0;">
        ${safeOtp}
      </div>
      <p style="color: #27272a; font-size: 14px;">Or click the secure button below to set a new password. This code and link are valid for 1 hour.</p>
      <div style="margin: 24px 0;">
        <a href="${safeResetUrl}" style="background-color: #771f3b; color: #ffffff; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-size: 14px; font-weight: bold; display: inline-block;">Reset Password</a>
      </div>
      <p style="color: #71717a; font-size: 12px;">If you did not request this password reset, please ignore this email. Your password will remain unchanged.</p>
      <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 20px 0;" />
      <p style="color: #a1a1aa; font-size: 11px;">RicozEdu Enterprise Education Management Platform</p>
    </div>
  `;

  const textContent = `
    RicozEdu Security\n\n
    You requested a password reset for your RicozEdu account (${to}).\n
    Your 6-digit verification OTP code is: ${otp}\n\n
    Or copy and paste the following link into your browser to reset your password (valid for 1 hour):\n\n
    ${resetUrl}\n\n
    If you did not request this, please ignore this email.
  `;

  if (apiKey) {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "accept": "application/json",
        "content-type": "application/json",
        "api-key": apiKey,
      },
      body: JSON.stringify({
        sender: { name: "RicozEdu Security", email: from },
        to: [{ email: to }],
        subject: "Reset your RicozEdu password",
        htmlContent,
        textContent,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Brevo API error (${res.status}): ${errText}`);
    }
    return true;
  }

  const transporter = await getTransporter();
  await transporter.sendMail({
    from: `"RicozEdu Security" <${from}>`,
    to,
    subject: "Reset your RicozEdu password",
    text: textContent,
    html: htmlContent,
  });
}

export async function verifySmtpConnection() {
  try {
    const transporter = await getTransporter();
    await new Promise((resolve, reject) => {
      transporter.verify((error, success) => {
        if (error) reject(error);
        else resolve(success);
      });
    });
    return { success: true, message: "SMTP connection verified successfully" };
  } catch (err) {
    return { success: false, error: err.message };
  }
}
