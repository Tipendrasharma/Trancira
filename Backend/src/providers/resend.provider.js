
import { Resend } from "resend";
import { ApiError } from "../utils/ApiError.js";

const resend = new Resend(process.env.RESEND_API_KEY);

export class ResendProvider {
  async sendEmail({ to, subject, html }) {
    try {
      const result = await resend.emails.send({
        from: "Audio Intel <onboarding@resend.dev>", // Resend Sandbox (Domain aane par custom domain ban jayega)
        to: [to],
        subject,
        html,
      });

      if (result.error) {
        throw new Error(result.error.message);
      }

      return {
        success: true,
        messageId: result.data?.id,
      };
    } catch (err) {
      console.error("❌ Resend Provider Error:", err.message);
      throw new ApiError(500, `Failed to dispatch email: ${err.message}`);
    }
  }
}

export const resendProvider = new ResendProvider();