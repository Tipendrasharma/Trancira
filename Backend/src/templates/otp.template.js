

export const getOtpEmailHtml = ({ otp, fullName }) => {
  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Verification Code</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #08080a; color: #f4f4f5; margin: 0; padding: 40px 16px; }
          .container { max-width: 460px; margin: 0 auto; background: #0f0f13; border: 1px solid #27272a; border-radius: 24px; padding: 40px 32px; text-align: center; box-shadow: 0 20px 40px rgba(0,0,0,0.6); }
          .badge { display: inline-flex; align-items: center; background: #16161f; border: 1px solid #27272a; border-radius: 9999px; padding: 6px 14px; font-size: 11px; font-family: monospace; color: #a1a1aa; margin-bottom: 24px; }
          .dot { width: 6px; height: 6px; background: #3b82f6; border-radius: 50%; margin-right: 8px; display: inline-block; }
          h1 { font-size: 24px; font-weight: 700; color: #ffffff; letter-spacing: -0.03em; margin: 0 0 12px 0; }
          p { font-size: 14px; color: #a1a1aa; line-height: 1.6; margin: 0 0 28px 0; }
          .otp-card { background: #14141c; border: 1px solid #3f3f46; border-radius: 16px; padding: 18px; margin: 0 auto 28px auto; text-align: center; }
          .otp-code { font-size: 36px; font-weight: 800; letter-spacing: 10px; color: #ffffff; font-family: ui-monospace, Menlo, Monaco, monospace; margin-left: 10px; }
          .warning { font-size: 12px; color: #71717a; font-family: monospace; line-height: 1.5; margin: 0; }
          .footer { font-size: 11px; color: #52525b; border-top: 1px solid #222228; padding-top: 24px; margin-top: 28px; font-family: monospace; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="badge"><span class="dot"></span>AUDIO INTEL STUDIO</div>
          <h1>Verification Code</h1>
          <p>Hi ${fullName || 'there'}, enter this 6-digit code to verify your identity and activate your studio workspace.</p>
          <div class="otp-card">
            <div class="otp-code">${otp}</div>
          </div>
          <p class="warning">Expires in 10 minutes • Strictly confidential.<br>If you did not request this code, no action is needed.</p>
          <div class="footer">&copy; ${new Date().getFullYear()} Audio Intel Platform. All rights reserved.</div>
        </div>
      </body>
    </html>
  `;
};