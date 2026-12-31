import { resend } from "../lib/resend";
import ResetPasswordEmail from "../emails/ResetPasswordEmail";
import { ApiResponse } from "../types/ApiResponse";

export async function sendPasswordResetEmail(
  email: string,
  username: string,
  resetUrl: string
): Promise<ApiResponse> {
  if (!process.env.RESEND_API_KEY) {
    console.error("Missing RESEND_API_KEY environment variable");
    return {
      success: false,
      message: "Email service is not configured (missing RESEND_API_KEY)",
    };
  }

  try {
    const { error } = await resend.emails.send({
      from: "Foodview <noreply@foodview.in>",
      to: email,
      subject: "Reset your password",
      react: ResetPasswordEmail({ username, resetUrl }),
    });

    if (error) {
      console.error("Resend API error sending reset email:", error);
      return {
        success: false,
        message: error.message || "Error sending password reset email",
      };
    }

    return {
      success: true,
      message: "Password reset email sent",
    };
  } catch (error) {
    console.error("Error sending password reset email:", error);
    return {
      success: false,
      message: "Error sending password reset email",
    };
  }
}
