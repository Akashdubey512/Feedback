import { createHash, randomBytes } from "crypto";
import { dbConnect } from "@/lib/dbConnect";
import UserModel from "@/model/user";
import { sendPasswordResetEmail } from "@/helpers/sendPasswordResetEmail";
import { forgotPasswordSchema } from "@/schemas/resetPasswordSchema";
import {
    checkRateLimit,
    enforceRateLimit,
    forgotPasswordLimiter,
} from "@/lib/rateLimiter";

const GENERIC_MESSAGE ="If an account exists with that email, we sent a password reset link.";

export async function POST(req: Request) {
    const ipLimitResponse = await enforceRateLimit(req, forgotPasswordLimiter, {
        failClosed: true,
    });
    if (ipLimitResponse) return ipLimitResponse;

    if (!process.env.RESEND_API_KEY) {
        return Response.json(
            {
                success: false,
                message: "Email service is not configured",
            },
            { status: 500 }
        );
    }

    try {
        const body = await req.json();
        const parsed = forgotPasswordSchema.safeParse({
            email: typeof body?.email === "string" ? body.email.trim().toLowerCase() : body?.email,
        });

        if (!parsed.success) {
            return Response.json(
                {
                    success: false,
                    message: parsed.error.issues[0]?.message || "Invalid email",
                },
                { status: 400 }
            );
        }

        const { email } = parsed.data;
        const { response: emailLimitResponse } = await checkRateLimit(
            forgotPasswordLimiter,
            `email:${email}`,
            { failClosed: true }
        );
        if (emailLimitResponse) return emailLimitResponse;

        await dbConnect();
        const user = await UserModel.findOne({ email });

        if (!user) {
            return Response.json(
                { success: true, message: GENERIC_MESSAGE },
                { status: 200 }
            );
        }

        const rawToken = randomBytes(32).toString("hex");
        const hashedToken = createHash("sha256").update(rawToken).digest("hex");

        user.resetPasswordToken = hashedToken;
        user.resetPasswordExpiration = new Date(Date.now() + 30 * 60 * 1000);
        await user.save();

        const origin = process.env.NEXTAUTH_URL || new URL(req.url).origin;
        const resetUrl = `${origin.replace(/\/$/, "")}/reset-password?token=${rawToken}`;

        const emailResponse = await sendPasswordResetEmail(
            user.email,
            user.username,
            resetUrl
        );
        if (!emailResponse.success) {
            console.error("Failed to send password reset email:", emailResponse.message);
        }

        return Response.json(
            { success: true, message: GENERIC_MESSAGE },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error in forgot-password:", error);
        return Response.json(
            {
                success: false,
                message: "Internal server error",
            },
            { status: 500 }
        );
    }
}
