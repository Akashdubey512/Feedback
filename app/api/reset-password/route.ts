import { createHash } from "crypto";
import bcrypt from "bcryptjs";
import { dbConnect } from "@/lib/dbConnect";
import UserModel from "@/model/user";
import { resetPasswordSchema } from "@/schemas/resetPasswordSchema";
import { enforceRateLimit, resetPasswordLimiter } from "@/lib/rateLimiter";

export async function POST(req: Request) {
    const ipLimitResponse = await enforceRateLimit(req, resetPasswordLimiter, {
        failClosed: true,
    });
    if (ipLimitResponse) return ipLimitResponse;

    try {
        const body = await req.json();
        const parsed = resetPasswordSchema.safeParse({
            token: typeof body?.token === "string" ? body.token.trim() : body?.token,
            password: body?.password,
        });

        if (!parsed.success) {
            return Response.json(
                {
                    success: false,
                    message: parsed.error.issues[0]?.message || "Invalid request",
                },
                { status: 400 }
            );
        }

        const { token, password } = parsed.data;
        const hashedToken = createHash("sha256").update(token).digest("hex");

        await dbConnect();
        const user = await UserModel.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpiration: { $gt: new Date() },
        });

        if (!user) {
            return Response.json(
                {
                    success: false,
                    message: "Reset link is invalid or has expired",
                },
                { status: 400 }
            );
        }

        user.password = await bcrypt.hash(password, 10);
        user.resetPasswordToken = undefined;
        user.resetPasswordExpiration = undefined;
        await user.save();

        return Response.json(
            {
                success: true,
                message: "Password updated. You can now sign in.",
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error in reset-password:", error);
        return Response.json(
            {
                success: false,
                message: "Internal server error",
            },
            { status: 500 }
        );
    }
}
