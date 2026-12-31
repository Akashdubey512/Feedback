import { randomInt } from "crypto";
import {dbConnect} from "@/lib/dbConnect";
import UserModel from "@/model/user";
import { sendVerificationEmail } from "@/helpers/sendVerificationEmail";
import bcrypt from "bcryptjs";
import { enforceRateLimit, signUpLimiter } from "@/lib/rateLimiter";
import {signUpSchema} from "@/schemas/signUpSchema";


export async function POST(request: Request): Promise<Response> {

        // Rate limit by client IP before DB queries and Resend email sends.
    const rateLimitResponse = await enforceRateLimit(request, signUpLimiter);
    if (rateLimitResponse) return rateLimitResponse;

    try {
        const body = await request.json();
        const parsed = signUpSchema.safeParse({
            username: typeof body?.username === "string" ? body.username.trim() : body?.username,
            email: typeof body?.email === "string" ? body.email.trim().toLowerCase() : body?.email,
            password: body?.password,
        });

        if (!parsed.success) {
            return Response.json(
                {
                    success: false,
                    message: parsed.error.issues[0]?.message || "Invalid sign up data",
                },
                { status: 400 }
            );
        }

        const { username, email, password } = parsed.data;
        await dbConnect();

        const existingUserVerifiedByUsername= await UserModel.findOne({
            username,
            isVerified:true,
        });
        if(existingUserVerifiedByUsername){
            return Response.json(
                {
                    success:false,
                    message:"Username already exists",
                },{status:400 }
            );
        }

        const existingUserByEmail = await UserModel.findOne({email });
        const verifyCode = randomInt(100000, 1000000).toString();

        const expiryDate = new Date(Date.now() + 60 * 60 * 1000);

        if(existingUserByEmail) {
            if(existingUserByEmail.isVerified) {
                return Response.json(
                    {
                        success: false,
                        message: "User already exists with this email",
                    },
                    { status:400}
                );
            }
            const hashedPassword = await bcrypt.hash(password, 10);
            existingUserByEmail.username=username;
            existingUserByEmail.password=hashedPassword;
            existingUserByEmail.verifyCode=verifyCode;
            existingUserByEmail.verifyCodeExpiration=expiryDate;
            await existingUserByEmail.save();
        }else{
            const hashedPassword = await bcrypt.hash(password, 10);
            const newUser = new UserModel({
                username,
                email,
                password:hashedPassword,
                messages: [],
                isAcceptingMessages: true,
                verifyCode,
                verifyCodeExpiration: expiryDate,
                isVerified:false,
            });
            await newUser.save();

        }
            //send verification code
        const emailResponse = await sendVerificationEmail(
            email,
            username,
            verifyCode
        );
        if(!emailResponse.success){
            return Response.json(
                {
                    success:false,
                    message:emailResponse.message,
                },{status:500}
            );
        }

        return Response.json(
            {
                success:true,
                message:"User Registered Successfully. Please Verify your email",
            },{status:201}
        );

    }catch(error){
        console.error("Error in registering user", error);
        return Response.json(
            {
                success:false,
                message:"Error in registering user"
            },
            {
                status:500
             }
        )
    }
}