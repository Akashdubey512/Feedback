import {resend } from "../lib/resend";
import verificationEmail from "../emails/VerificationEmail";
import {ApiResponse} from "../types/ApiResponse";


export async function sendVerificationEmail(
  email: string,
  username: string,
  verifyCode:string
):Promise<ApiResponse>
{

  // FIX: Fail fast with a clear message if RESEND_API_KEY is missing in environment variables
  if (!process.env.RESEND_API_KEY) {
    console.error("Missing RESEND_API_KEY environment variable");
    return {
      success: false,
      message: "Email service is not configured (missing RESEND_API_KEY)",
    };
  }

  try{

    const { error } = await resend.emails.send({
      from: "Foodview <noreply@foodview.in>",
      to: email,
      subject: "Verify your email",
      react: verificationEmail({ username, otp:verifyCode })
    });

    if (error) {
      console.error("Resend API error sending verification email:", error);
      return {
        success: false,
        message: error.message || "Error sending verification email",
      };
    }

    return{
      success:true,
      message:"Verification email sent successfully",
    }
  }catch(error){
    console.error("Error sending verification email:", error);
    return {
      success: false,
      message: "Error sending verification email",
    };
  }

}