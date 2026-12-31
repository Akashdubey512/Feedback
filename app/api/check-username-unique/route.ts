import { dbConnect } from "@/lib/dbConnect";
import UserModel from "@/model/user";
import { checkUsernameLimiter, enforceRateLimit } from "@/lib/rateLimiter";
import { z } from "zod";
import { usernameValidation } from "@/schemas/signUpSchema";

const usernameQuerySchema = z.object({
    username: usernameValidation
});

export async function GET(req: Request) {
    const rateLimitResponse = await enforceRateLimit(req, checkUsernameLimiter);
    if (rateLimitResponse) return rateLimitResponse;

    try {
        const { searchParams } = new URL(req.url);
        const queryparam = {
            username: searchParams.get("username")
        };

        const result = usernameQuerySchema.safeParse(queryparam);
        if (!result.success) {
            const usernameErrors = result.error.format().username?._errors || [];

            return Response.json(
                {
                    success: false,
                    message: usernameErrors.length > 0
                        ? usernameErrors[0]
                        : "Invalid query parameter"
                },
                { status: 400 }
            );
        }

        const { username } = result.data;
        await dbConnect();
        const existingUser = await UserModel.findOne({ username, isVerified: true });
        if (existingUser) {
            return Response.json(
                {
                    success: false,
                    message: "Username is already taken"
                },
                { status: 409 }
            );
        }

        return Response.json(
            {
                success: true,
                message: "Username is available"
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error checking username uniqueness:", error);
        return Response.json(
            {
                success: false,
                message: "An error occurred while checking username uniqueness"
            },
            { status: 500 }
        );
    }
}