import { randomInt } from "crypto";
import { z } from "zod";
import { dbConnect } from "@/lib/dbConnect";
import UserModel from "@/model/user";
import { sendVerificationEmail } from "@/helpers/sendVerificationEmail";
import { usernameValidation } from "@/schemas/signUpSchema";
import {
    checkRateLimit,
    enforceRateLimit,
    resendCodeLimiter,
} from "@/lib/rateLimiter";

const resendSchema = z.object({
    username: usernameValidation,
});

export async function POST(req: Request) {
    const ipLimitResponse = await enforceRateLimit(req, resendCodeLimiter, {
        failClosed: true,
    });
    if (ipLimitResponse) return ipLimitResponse;

    try {
        const body = await req.json();
        const parsed = resendSchema.safeParse({
            username: typeof body?.username === "string" ? body.username.trim() : body?.username,
        });

        if (!parsed.success) {
            return Response.json(
                {
                    success: false,
                    message: parsed.error.issues[0]?.message || "Invalid username",
                },
                { status: 400 }
            );
        }

        const { username } = parsed.data;
        const { response: userLimitResponse } = await checkRateLimit(
            resendCodeLimiter,
            `username:${username.toLowerCase()}`,
            { failClosed: true }
        );
        if (userLimitResponse) return userLimitResponse;

        await dbConnect();
        const user = await UserModel.findOne({ username });

        if (!user) {
            return Response.json(
                {
                    success: false,
                    message: "User not found",
                },
                { status: 404 }
            );
        }

        if (user.isVerified) {
            return Response.json(
                {
                    success: false,
                    message: "User is already verified",
                },
                { status: 400 }
            );
        }

        const verifyCode = randomInt(100000, 1000000).toString();
        user.verifyCode = verifyCode;
        user.verifyCodeExpiration = new Date(Date.now() + 60 * 60 * 1000);
        await user.save();

        const emailResponse = await sendVerificationEmail(
            user.email,
            user.username,
            verifyCode
        );

        if (!emailResponse.success) {
            return Response.json(
                {
                    success: false,
                    message: emailResponse.message,
                },
                { status: 500 }
            );
        }

        return Response.json(
            {
                success: true,
                message: "Verification code resent. Check your email.",
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error resending verification code:", error);
        return Response.json(
            {
                success: false,
                message: "Error resending verification code",
            },
            { status: 500 }
        );
    }
}
