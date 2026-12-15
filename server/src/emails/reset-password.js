/* One-time password email for password recovery.
   Table-based layout with inline CSS so Gmail and other clients keep it intact. */
const APP_URL = () => process.env.CLIENT_URL || "http://localhost:4000";

export function resetPasswordEmail({ otp, expiresMinutes = 5 }) {
  const subject = "Reset your Show Stopper password";
  const code = String(otp || "");
  const text = [
    `Your Show Stopper code is ${code}.`,
    `It expires in ${expiresMinutes} minutes.`,
    "If you didn't ask to reset your password, you can ignore this email - your password will not change."
  ].join("\n\n");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background-color:#F2E8D5;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F2E8D5;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#F9F1DF;border:2px solid #E3D2B2;border-radius:22px;overflow:hidden;">
          <tr>
            <td style="background-color:#D3E3BC;padding:22px 28px;">
              <span style="font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1;color:#2E4A36;">show stopper</span>
              <span style="font-family:Arial,sans-serif;font-size:16px;color:#4F6B45;">&#10047;</span>
            </td>
          </tr>
          <tr>
            <td style="padding:30px 28px 8px;">
              <h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-weight:normal;font-size:26px;line-height:1.25;color:#2E4A36;">Reset Your Password</h1>
              <p style="margin:14px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#4F6B45;">
                Use this code to finish resetting the password for your Show Stopper account.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 28px 8px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FAEDAA;border-radius:16px;">
                <tr>
                  <td align="center" style="padding:20px 12px;">
                    <div style="font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:2px;color:#4F6B45;text-transform:uppercase;">Your 6-digit code</div>
                    <div style="margin-top:10px;font-family:'Courier New',Courier,monospace;font-size:36px;font-weight:bold;letter-spacing:10px;padding-left:10px;color:#2E4A36;">${code}</div>
                  </td>
                </tr>
              </table>
              <p style="margin:14px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.5;color:#4F6B45;text-align:center;">
                This code expires in ${expiresMinutes} minutes and can be used once.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F6CED8;border-radius:14px;">
                <tr>
                  <td style="padding:14px 16px;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.6;color:#2E4A36;">
                    <strong>Didn't ask for this?</strong> Someone may have typed your email by mistake.
                    Ignore this email and your password stays exactly as it is.
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:0 28px 28px;">
              <a href="${APP_URL()}" style="display:inline-block;background-color:#4F6B45;color:#F9F1DF;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:bold;text-decoration:none;padding:12px 20px;border-radius:999px;">Open Show Stopper</a>
            </td>
          </tr>
          <tr>
            <td style="background-color:#F2E8D5;border-top:1px solid #E3D2B2;padding:18px 28px;">
              <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#4F6B45;">
                Show Stopper &middot; Where every story leaves something behind.
              </p>
              <p style="margin:6px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.6;color:#4F6B45;">
                This is an automated message, so please don't reply to it.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, html, text };
}
