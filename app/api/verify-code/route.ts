import {dbConnect} from "@/lib/dbConnect";
import UserModel from "@/model/user";
import {z} from "zod";
import {verifySchema} from "@/schemas/verifySchema";
import { usernameValidation } from "@/schemas/signUpSchema";
import {
    checkRateLimit,
    enforceRateLimit,
    verifyCodeLimiter,
} from "@/lib/rateLimiter";

const usernameQuerySchema = z.object({
    username:usernameValidation
})

export async function POST(req: Request){
    // First limit by client IP before parsing/DB work.
    // Fail closed so a Redis outage can't reopen 6-digit OTP brute-forcing.
    const ipLimitResponse = await enforceRateLimit(req, verifyCodeLimiter, {
        failClosed: true,
    });
    if (ipLimitResponse) return ipLimitResponse;

    await dbConnect();

    try{
        const {reqUsername,reqVerifyCode} = await req.json();

        //zod validation
        const queryUsername={
            username: reqUsername
        }

        const resultUsername = usernameQuerySchema.safeParse(queryUsername);
        if(!resultUsername.success){
            const usernameErrors = resultUsername.error.format()
            .username?._errors||[];

            return Response.json(
            {
                success:false,
                message: usernameErrors.length>0?
                usernameErrors[0]:"Invalid query parameter"
            },
            {status:400}
            )  
        }
       
        const resultVerifyCode= verifySchema.safeParse({code:reqVerifyCode});
        if(!resultVerifyCode.success){
            const verifyCideErrors= resultVerifyCode.error?.format().code?._errors||[];
            return Response.json(
            {
                success:false,
                message: verifyCideErrors.length>0?
                verifyCideErrors[0]:"Invalid Verify code"
            },
            {status:400}
            )  
        }
        const {username}= resultUsername.data;
        const {code} = resultVerifyCode.data;

        // Also limit per username so rotating IPs cannot brute-force one account's 6-digit OTP.
        const { response: userLimitResponse } = await checkRateLimit(
            verifyCodeLimiter,
            `username:${username.toLowerCase()}`,
            { failClosed: true }
        );
        if (userLimitResponse) return userLimitResponse;
        

        const user = await UserModel.findOne({
            username:username,
        });
        if(!user){
            return Response.json(
            {
                success:false,
                message:"User not found"
            },
            {status:404}
        )
        }

        if(user.isVerified){
            return Response.json(
                {
                    success:false,
                    message:"User is already verified"
                },
                {status:400}
            )
        }

        const isCodeValid = user.verifyCode === code;
        const isCodeNotExpired = new Date(user.verifyCodeExpiration) > new Date();

        if(isCodeValid && isCodeNotExpired){
            user.isVerified = true;
            user.verifyCodeExpiration = new Date(0);
            await user.save();

            return Response.json(
                {
                    success:true,
                    message:"User verified successfully"
                },
                {status:200}
            )
        }else if(!isCodeNotExpired){
            return Response.json(
                {
                    success:false,
                    message:`Verification code has expired,
                    Please sign up again to receive a new verification code`
                },
                {status:400}
            )
        }else{
            return Response.json(
                {
                    success:false,
                    message:"Invalid verification code"
                },
                {status:400}
            )
        }
       }catch(error){

        console.error("Error verifying code:", error);
        return Response.json(
            {
                success:false,
                message:"An error occurred while verifying the code"
            },
            {status:500}
        )
    }
}