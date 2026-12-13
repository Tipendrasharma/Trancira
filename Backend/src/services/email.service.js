// File: backend/src/services/email/email.service.js

import { resendProvider } from "../providers/resend.provider.js";
import { getOtpEmailHtml } from "../templates/otp.template.js";
import { generateSecureOtp } from "../utils/otp.generator.js";
import { getRenewalReminderHtml } from "../templates/renewalReminder.template.js";

class EmailService {
  constructor(provider) {
    this.provider = provider;
  }

  // 6-digit OTP generator
  generateOtp() {
    return generateSecureOtp();
  }

  // Dispatch OTP email using active provider
  async sendVerificationOtp({ toEmail, fullName, otp }) {
    const html = getOtpEmailHtml({ otp, fullName });
    return await this.provider.sendEmail({
      to: toEmail,
      subject: `${otp} is your verification code - Audio Intel`,
      html,
    });
  }

  async sendRenewalReminder({
    toEmail,
    fullName,
    plan,
    expiryDate,
    renewalAmount,
    currency,
}) {

    const html = getRenewalReminderHtml({
        fullName,
        plan,
        expiryDate,
        renewalAmount,
        currency,
    });

    return await this.provider.sendEmail({
        to: toEmail,
        subject: `Your ${plan} subscription expires soon`,
        html,
    });

}
}

// Future me Amazon SES ke liye bas 'new EmailService(sesProvider)' karna hoga
export const emailService = new EmailService(resendProvider);