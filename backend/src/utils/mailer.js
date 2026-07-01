const nodemailer = require("nodemailer");

const isConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const transporter = isConfigured
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    })
  : null;

// Emails should never take the app down. If SMTP isn't configured, or the
// send fails, we log it and move on instead of throwing.
async function sendMail({ to, subject, html }) {
  if (!transporter) {
    console.log(`[mailer] SMTP not configured. Would have sent "${subject}" to ${to}`);
    return;
  }
  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to,
      subject,
      html,
    });
  } catch (err) {
    console.error(`[mailer] Failed to send "${subject}" to ${to}:`, err.message);
  }
}

function sendStatusChangeEmail(resident, complaint, newStatus, note) {
  return sendMail({
    to: resident.email,
    subject: `Complaint #${complaint.id} is now "${newStatus}"`,
    html: `
      <p>Hi ${resident.name},</p>
      <p>Your complaint <strong>#${complaint.id} (${complaint.category})</strong> has been updated to
      <strong>${newStatus}</strong>.</p>
      ${note ? `<p>Note from admin: ${note}</p>` : ""}
      <p>You can view the full history in the resident portal.</p>
    `,
  });
}

function sendImportantNoticeEmail(residents, notice) {
  return Promise.all(
    residents.map((resident) =>
      sendMail({
        to: resident.email,
        subject: `Important Notice: ${notice.title}`,
        html: `
          <p>Hi ${resident.name},</p>
          <p>A new important notice has been posted:</p>
          <h3>${notice.title}</h3>
          <p>${notice.body}</p>
        `,
      })
    )
  );
}

module.exports = { sendStatusChangeEmail, sendImportantNoticeEmail };
